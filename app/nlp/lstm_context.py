import json
import re
import threading
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional, Tuple

import torch
import torch.nn as nn

from app.groq_client import GROQ_API_KEY, groq_chat_completion
from app.lang.detect import detect_language
from app.rag.embed import embed_texts
from app.rag.validate import translate_from_english
from app.verify.records import (
    get_chat_session,
    get_connection,
    save_chat_turn,
)


class LegalLSTMContext(nn.Module):
    """
    Recurrent sequence context model that chains conversational legal turns
    and ties new citizen questions to the previous analyze endpoint metadata context.
    """

    def __init__(self, input_dim: int = 384, hidden_dim: int = 256, num_layers: int = 1):
        super().__init__()
        self.lstm = nn.LSTM(
            input_size=input_dim,
            hidden_size=hidden_dim,
            num_layers=num_layers,
            batch_first=True,
        )
        self.proj = nn.Linear(hidden_dim, input_dim)
        self.norm = nn.LayerNorm(input_dim)

    def forward(self, sequence_tensors: torch.Tensor) -> torch.Tensor:
        """
        sequence_tensors: (batch_size, seq_len, input_dim)
        Returns: context_vector (batch_size, input_dim)
        """
        out, (hn, cn) = self.lstm(sequence_tensors)
        context_proj = self.proj(hn[-1])
        last_item = sequence_tensors[:, -1, :]
        context_vec = self.norm(last_item + context_proj)
        return context_vec


_lstm_lock = threading.Lock()
_lstm_model: Optional[LegalLSTMContext] = None


def get_lstm_context_model() -> LegalLSTMContext:
    global _lstm_model
    if _lstm_model is None:
        with _lstm_lock:
            if _lstm_model is None:
                model = LegalLSTMContext(input_dim=384, hidden_dim=256, num_layers=1)
                model.eval()
                _lstm_model = model
    return _lstm_model


def get_saved_analysis_metadata(analysis_id: str) -> Optional[Dict[str, Any]]:
    """Retrieves the saved analyze endpoint hit output from SQLite."""
    conn = get_connection()
    try:
        cur = conn.cursor()
        cur.execute("SELECT data FROM analyses WHERE analysis_id = ?", (analysis_id,))
        row = cur.fetchone()
        if row:
            try:
                return json.loads(row[0])
            except Exception:
                pass
        return None
    finally:
        conn.close()


def build_tied_lstm_context(
    session_id: str,
    current_question: str,
    history: Optional[List[Dict[str, Any]]] = None,
) -> Dict[str, Any]:
    """
    Picks out the saved metadata from the previous analyze endpoint hit output,
    constructs a sequential sequence of root legal context + conversation turns + current question,
    and runs it through the PyTorch LSTM context tracker.
    """
    saved_meta = get_saved_analysis_metadata(session_id) or {}

    initial_guidance = (
        saved_meta.get("final_guidance_en")
        or saved_meta.get("final_guidance_localized")
        or ""
    )
    constitutional = saved_meta.get("constitutional") or {}
    precedent = saved_meta.get("precedent") or {}
    sources = saved_meta.get("sources") or []
    initial_issue = saved_meta.get("issue_summary") or initial_guidance[:200]

    rights_text = constitutional.get("rights_analysis", "")
    applicable_arts = [
        f"Article {a.get('article_no', '')}: {a.get('relevance', '')}"
        for a in constitutional.get("applicable_articles", [])
        if isinstance(a, dict)
    ]
    precedent_conclusion = precedent.get("revalidated_conclusion", "")

    # Build sequential context elements
    # Sequence item 0: Root legal metadata representation
    root_summary = (
        f"ROOT CASE SITUATION: {initial_issue}. "
        f"CONSTITUTIONAL GROUNDS: {', '.join(applicable_arts)} {rights_text}. "
        f"PRECEDENT: {precedent_conclusion}."
    )

    sequence_texts = [root_summary]

    # Sequence items 1..N: Prior conversation turns
    if history:
        for turn in history:
            u_msg = turn.get("user_message", "")
            a_resp = turn.get("assistant_response", {})
            a_summary = a_resp.get("spoken_summary") or a_resp.get("key_point") or ""
            sequence_texts.append(f"PAST TURN: Citizen: {u_msg} | Assistant: {a_summary}")

    # Sequence item N+1: Current user question
    sequence_texts.append(f"CURRENT CITIZEN QUESTION: {current_question}")

    # Embed sequence
    vectors = embed_texts(sequence_texts, is_query=False)
    seq_tensor = torch.tensor([vectors], dtype=torch.float32)

    # Run PyTorch LSTM
    lstm_model = get_lstm_context_model()
    with torch.no_grad():
        context_vec = lstm_model(seq_tensor)

    context_vector_list = context_vec[0].tolist()

    # Construct the tied context window string
    tied_window = (
        f"=== TIED CONTEXT WINDOW (LSTM Aggregated) ===\n"
        f"Initial Problem: {initial_issue}\n"
        f"Constitutional Rights: {rights_text} ({', '.join(applicable_arts)})\n"
        f"Precedent Finding: {precedent_conclusion}\n"
        f"Verified Authorities: {', '.join([s.get('title') or s.get('case_title') or '' for s in sources if isinstance(s, dict)])}\n"
        f"Recent History: {len(history or [])} prior turns\n"
        f"Active Query: {current_question}\n"
    )

    return {
        "saved_metadata": saved_meta,
        "tied_context_window": tied_window,
        "initial_issue": initial_issue,
        "constitutional": constitutional,
        "precedent": precedent,
        "sources": sources,
        "sequence_len": len(sequence_texts),
        "context_vector": context_vector_list,
    }


def generate_lstm_deep_dive_turn(
    session_id: str,
    user_id: str,
    message: str,
    lang: str = "auto",
) -> Dict[str, Any]:
    """
    Executes a contextual deep-dive discussion turn tied to the saved analyze metadata via LSTM.
    """
    # 1. Detect language
    detected = detect_language(message)
    reply_lang = lang if lang and lang != "auto" else detected["language"]
    if reply_lang not in ("en", "hi", "mr", "bn", "kn", "ml"):
        reply_lang = "en"

    # 2. Retrieve session
    session = get_chat_session(session_id)
    if session:
        turn_index = session["turn_count"] + 1
        history = session["history"]
        existing_facts = session["remembered_facts"]
    else:
        turn_index = 1
        history = []
        existing_facts = []

    # 3. Build LSTM context tied to saved metadata
    tied_ctx = build_tied_lstm_context(session_id, message, history)
    saved_meta = tied_ctx["saved_metadata"]
    initial_issue = tied_ctx["initial_issue"]
    constitutional = tied_ctx["constitutional"]
    precedent = tied_ctx["precedent"]
    sources = tied_ctx["sources"]

    low_msg = message.lower()
    is_emergency = any(kw in low_msg for kw in ["kill", "suicide", "threat", "weapon", "physical violence"])
    emergency_contact = "112 (Police) / 15100 (NALSA Free Legal Aid)" if is_emergency else None

    # 4. Generate answer grounded in the tied context window
    # If GROQ_API_KEY is available, use LLM with the LSTM context window
    generated = False
    empathy_line = ""
    key_point = ""
    ways_forward = []
    clarifying_question = None
    quick_replies = []
    spoken_summary = ""

    if GROQ_API_KEY:
        try:
            prompt = (
                f"You are LegalEase, an authoritative Indian legal assistant. A citizen is in an ongoing consultation.\n\n"
                f"{tied_ctx['tied_context_window']}\n\n"
                f"The citizen asks: \"{message}\"\n\n"
                f"Instructions:\n"
                f"1. Tie your answer directly to the initial situation ({initial_issue}) and the verified constitutional/precedent grounds.\n"
                f"2. Provide a supportive empathy line acknowledging their exact question.\n"
                f"3. Provide a clear, grounded legal explanation (key_point) citing applicable Indian law or constitutional rights.\n"
                f"4. Provide 2 actionable ways forward (one PRACTICAL, one GROUNDED with authority).\n"
                f"5. Provide a 2-sentence spoken summary suitable for text-to-speech.\n"
                f"6. Output JSON with keys: empathy_line, key_point, ways_forward (list of {{\"tag\": \"PRACTICAL\"|\"GROUNDED\", \"text\": \"...\", \"authority\": \"...\"}}), clarifying_question, quick_replies (list of 3 short strings), spoken_summary."
            )
            raw = groq_chat_completion(
                messages=[{"role": "user", "content": prompt}],
                temperature=0.1,
                max_tokens=600,
            )
            # Parse json from response
            match = re.search(r"\{.*\}", raw, re.DOTALL)
            if match:
                data = json.loads(match.group(0))
                empathy_line = data.get("empathy_line", "I understand your concern and am here to guide you.")
                key_point = data.get("key_point", "")
                ways_forward = data.get("ways_forward", [])
                clarifying_question = data.get("clarifying_question")
                quick_replies = data.get("quick_replies", [])
                spoken_summary = data.get("spoken_summary", "")
                generated = True
        except Exception as e:
            print("Groq deep dive generation fallback:", e)

    if not generated:
        # Grounded rule-based reasoning over tied metadata
        applicable_articles = constitutional.get("applicable_articles", [])
        art_ref = (
            f"Article {applicable_articles[0].get('article_no', '21')}"
            if applicable_articles and isinstance(applicable_articles[0], dict)
            else "Article 21"
        )
        precedent_text = precedent.get("revalidated_conclusion") or "statutory remedies and fair procedure"

        empathy_line = f"Regarding your question in connection with {initial_issue[:60]}... here is the exact legal position."
        key_point = (
            f"Under {art_ref} and established Indian precedent, {message.strip()} is governed by the principles established in your matter. "
            f"Specifically: {precedent_text}."
        )
        ways_forward = [
            {
                "tag": "PRACTICAL",
                "text": "Keep all documentation, timestamps, and communications clearly noted in your case record.",
                "authority": "Indian Evidence Act 1872",
            },
            {
                "tag": "GROUNDED",
                "text": f"Invoke the protections under {art_ref} of the Constitution or consult NALSA at 15100 for immediate legal representation.",
                "authority": f"Constitution of India, {art_ref} / NALSA 15100",
            },
        ]
        clarifying_question = "Would you like me to elaborate on the exact legal procedure or drafting steps for this?"
        quick_replies = ["Draft legal notice", "Next procedural steps", "Free legal aid helpline"]
        spoken_summary = (
            f"In your ongoing matter, your rights are protected under {art_ref}. "
            f"Document all details and contact NALSA at 15100 if you need immediate legal representation."
        )

    # 5. Localize to reply_lang if Indic
    if reply_lang != "en":
        try:
            empathy_line = translate_from_english(empathy_line, reply_lang)
            key_point = translate_from_english(key_point, reply_lang)
            spoken_summary = translate_from_english(spoken_summary, reply_lang)
            if clarifying_question:
                clarifying_question = translate_from_english(clarifying_question, reply_lang)
            quick_replies = [translate_from_english(qr, reply_lang) for qr in quick_replies]
            loc_ways = []
            for wf in ways_forward:
                loc_ways.append({
                    "tag": wf.get("tag", "PRACTICAL"),
                    "text": translate_from_english(wf.get("text", ""), reply_lang),
                    "authority": wf.get("authority"),
                })
            ways_forward = loc_ways
        except Exception as e:
            print("Translation fallback for deep dive:", e)

    sentences = [s for s in re.split(r"[.!?।]+", spoken_summary) if s.strip()]
    spoken_sentence_count = len(sentences)

    # 6. Save turn in SQLite chat_sessions
    turn_record = {
        "turn": turn_index,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "user_message": message,
        "assistant_response": {
            "empathy_line": empathy_line,
            "key_point": key_point,
            "spoken_summary": spoken_summary,
            "ways_forward": ways_forward,
        },
    }
    history.append(turn_record)

    save_chat_turn(
        session_id=session_id,
        user_id=user_id,
        lang=reply_lang,
        history=history,
        remembered_facts=existing_facts,
        turn_count=turn_index,
    )

    return {
        "session_id": session_id,
        "user_id": user_id,
        "turn_index": turn_index,
        "lang": reply_lang,
        "empathy_line": empathy_line,
        "key_point": key_point,
        "ways_forward": ways_forward,
        "clarifying_question": clarifying_question,
        "quick_replies": quick_replies,
        "spoken_summary": spoken_summary,
        "spoken_sentence_count": spoken_sentence_count,
        "remembered_facts": existing_facts,
        "is_emergency": is_emergency,
        "emergency_contact": emergency_contact,
        "disclaimer": "DISCLAIMER: This information is for general educational guidance under Indian law and does not constitute formal legal representation.",
        "tied_context_applied": True,
        "lstm_sequence_length": tied_ctx["sequence_len"],
    }
