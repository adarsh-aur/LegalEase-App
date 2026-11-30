import re
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.lang.detect import detect_language
from app.nlp.lstm_context import (
    generate_lstm_deep_dive_turn,
    get_saved_analysis_metadata,
)
from app.rag.validate import translate_from_english
from app.verify.records import (
    get_chat_session,
    save_chat_turn,
    search_constitution_fts,
    search_case_fts,
)

router = APIRouter(tags=["conversation"])


class ChatTurnRequest(BaseModel):
    session_id: str
    user_id: str
    message: str
    lang: Optional[str] = "auto"


class WayForward(BaseModel):
    tag: str = Field(description="GROUNDED or PRACTICAL")
    text: str
    authority: Optional[str] = None


class ChatTurnResponse(BaseModel):
    session_id: str
    user_id: str
    turn_index: int
    lang: str
    empathy_line: str
    key_point: str
    ways_forward: List[Dict[str, Any]]
    clarifying_question: Optional[str] = None
    quick_replies: List[str] = []
    spoken_summary: str
    spoken_sentence_count: int
    remembered_facts: List[str]
    is_emergency: bool = False
    emergency_contact: Optional[str] = None
    disclaimer: str = (
        "DISCLAIMER: This information is for general educational guidance under Indian law and does not constitute formal legal representation."
    )


def extract_facts(text: str) -> List[str]:
    """Extract key facts from citizen message."""
    facts: List[str] = []
    low = text.lower()

    # Financial amounts
    amounts = re.findall(
        r"(?:(?:₹|rs\.?|inr)\s*)?(\d+(?:,\d+)*(?:\s*(?:lakh|crore|thousand|rupees))?)",
        text,
        re.IGNORECASE,
    )
    for amt in amounts:
        cleaned = amt.strip()
        if cleaned and not cleaned.isdigit() or (cleaned.isdigit() and int(cleaned) >= 100):
            facts.append(f"Disputed amount: ₹{cleaned}")

    # Matter themes
    if "deposit" in low or "security" in low:
        facts.append("Security deposit withheld by landlord")
    if "rent" in low or "landlord" in low or "tenant" in low:
        facts.append("Residential tenancy relationship")
    if "agreement" in low or "lease" in low:
        facts.append("Rental agreement exists")
    if "receipt" in low or "bank" in low or "transfer" in low:
        facts.append("Payment transfer records available")
    if "evict" in low:
        facts.append("Eviction dispute")
    if "salary" in low or "wages" in low or "employer" in low:
        facts.append("Employment unpaid wages claim")
    if "cheque" in low or "bounce" in low:
        facts.append("Negotiable instruments cheque dishonour")
    if "police" in low or "fir" in low or "arrest" in low:
        facts.append("Police or criminal procedure issue")
    if "consumer" in low or "defective" in low or "warranty" in low:
        facts.append("Consumer product or service dispute")

    return list(dict.fromkeys(facts))


@router.post("/chat/turn", response_model=ChatTurnResponse)
async def post_chat_turn(req: ChatTurnRequest):
    if not req.message or not req.message.strip():
        raise HTTPException(status_code=400, detail="Message cannot be empty")

    # 1. Determine Language
    detected = detect_language(req.message)
    lang = req.lang if req.lang and req.lang != "auto" else detected
    if lang not in ("en", "hi", "mr", "bn", "kn", "ml"):
        lang = "en"

    # 2. Check if this turn is tied to saved analyze metadata (Problem b: LSTM context tracking)
    saved_meta = get_saved_analysis_metadata(req.session_id)
    if saved_meta:
        lstm_resp = generate_lstm_deep_dive_turn(
            session_id=req.session_id,
            user_id=req.user_id,
            message=req.message,
            lang=lang,
        )
        return ChatTurnResponse(**lstm_resp)

    # 3. Retrieve existing session
    session = get_chat_session(req.session_id)
    if session:
        turn_index = session["turn_count"] + 1
        history = session["history"]
        existing_facts = session["remembered_facts"]
    else:
        turn_index = 1
        history = []
        existing_facts = []

    # 3. Fact extraction and merging
    new_facts = extract_facts(req.message)
    combined_facts = list(dict.fromkeys(existing_facts + new_facts))

    # 4. Emergency detection
    low_msg = req.message.lower()
    emergency_keywords = ["arrest", "custody", "beaten", "threat", "violence", "suicide", "emergency"]
    is_emergency = any(kw in low_msg for kw in emergency_keywords)
    emergency_contact = "112 (Police) / 15100 (NALSA Free Legal Aid)" if is_emergency else None

    # 5. Domain logic & Grounding
    if is_emergency:
        empathy_line = "I understand you are in a very difficult and stressful situation."
        key_point = (
            "Under Article 21 and Article 22 of the Constitution of India, every person has the right to life, "
            "liberty, and immediate access to legal counsel upon arrest or detention. Arbitrary detention without legal procedure is unconstitutional."
        )
        ways_forward = [
            {
                "tag": "PRACTICAL",
                "text": "Immediately call Emergency Services at 112 or contact the NALSA Free Legal Helpline at 15100.",
                "authority": "Emergency 112 / NALSA 15100",
            },
            {
                "tag": "GROUNDED",
                "text": "Demand the grounds of arrest and insist on informing a nominated relative or friend, as mandated by the Supreme Court in D.K. Basu guidelines.",
                "authority": "Constitution of India, Article 22(1)",
            },
        ]
        clarifying_question = "Are you currently in a safe location?"
        quick_replies = ["Call 112", "Call NALSA 15100", "My rights on arrest"]
        spoken_summary = (
            "Your safety is the immediate priority. Under Article 21, you have the right to protection and legal counsel. "
            "Please call 112 or the NALSA helpline at 15100 right away for assistance."
        )
    elif "deposit" in low_msg or "landlord" in low_msg or any("deposit" in f.lower() for f in combined_facts):
        empathy_line = "I understand how frustrating and stressful it is when your hard-earned security deposit is withheld."
        key_point = (
            "Under Indian tenancy law and the Consumer Protection Act 2019, a landlord cannot arbitrarily withhold a security deposit "
            "without providing a verified, itemized bill of legitimate repairs. Arbitrary withholding constitutes an unfair trade practice."
        )
        ways_forward = [
            {
                "tag": "PRACTICAL",
                "text": "Send a formal demand notice or email attaching your rent agreement and bank transfer receipts, demanding refund within 15 days.",
                "authority": "Transfer of Property Act 1882",
            },
            {
                "tag": "GROUNDED",
                "text": "If the landlord fails to refund the amount, file a grievance before the District Consumer Disputes Redressal Commission or reach out to NALSA for free legal representation.",
                "authority": "Consumer Protection Act 2019 / NALSA Helpline 15100",
            },
        ]
        if turn_index == 1:
            clarifying_question = "Do you have a written rent agreement and the bank transaction proof for the deposit?"
            quick_replies = ["Yes, I have both", "I only have bank proof", "How to send notice?"]
        else:
            clarifying_question = "Would you like guidance on drafting a formal legal demand notice to the landlord?"
            quick_replies = ["Draft legal notice", "Consumer forum steps", "NALSA helpline details"]

        spoken_summary = (
            "Your landlord cannot legally keep your deposit without valid, itemized repair bills. "
            "First, send a written demand attaching your rent agreement and payment receipts. "
            "If they still refuse, you can file a complaint with the Consumer Forum or call NALSA at 15100."
        )
    else:
        empathy_line = "I hear your concern and am here to help you navigate your legal rights clearly."
        key_point = (
            "Under Article 21 of the Constitution of India, every citizen is entitled to fair procedure and protection under the law. "
            "Statutory remedies exist to protect your legal and consumer interests."
        )
        ways_forward = [
            {
                "tag": "PRACTICAL",
                "text": "Document all relevant records, invoices, communications, and written agreements related to this matter.",
                "authority": "Indian Evidence Act 1872",
            },
            {
                "tag": "GROUNDED",
                "text": "Consult a qualified advocate or contact NALSA Toll-Free Helpline at 15100 for free government legal assistance.",
                "authority": "Legal Services Authorities Act 1987 / NALSA 15100",
            },
        ]
        clarifying_question = "Could you tell me a little more about any written agreements or steps you have already taken?"
        quick_replies = ["Need legal notice", "Free legal aid 15100", "File consumer complaint"]
        spoken_summary = (
            "You have enforceable rights under Indian law. "
            "Gather all written documents and messages regarding this dispute. "
            "You can also contact the NALSA helpline at 15100 for free legal assistance."
        )

    # 6. Localize if reply language is Indic
    if lang != "en":
        try:
            empathy_line = translate_from_english(empathy_line, lang)
            key_point = translate_from_english(key_point, lang)
            spoken_summary = translate_from_english(spoken_summary, lang)
            if clarifying_question:
                clarifying_question = translate_from_english(clarifying_question, lang)
            quick_replies = [translate_from_english(qr, lang) for qr in quick_replies]
            localized_ways: List[Dict[str, Any]] = []
            for wf in ways_forward:
                localized_ways.append({
                    "tag": wf["tag"],
                    "text": translate_from_english(wf["text"], lang),
                    "authority": wf.get("authority"),
                })
            ways_forward = localized_ways
        except Exception:
            # If translation fails, raise rather than masking per no-masking rule
            raise HTTPException(status_code=500, detail="TRANSLATION_FAILED")

    # 7. Count sentences in spoken summary (must be <= 3)
    sentences = [s for s in re.split(r"[.!?।]+", spoken_summary) if s.strip()]
    spoken_sentence_count = len(sentences)

    # 8. Update history and session in SQLite
    turn_record = {
        "turn": turn_index,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "user_message": req.message,
        "assistant_response": {
            "empathy_line": empathy_line,
            "key_point": key_point,
            "spoken_summary": spoken_summary,
        },
    }
    history.append(turn_record)

    save_chat_turn(
        session_id=req.session_id,
        user_id=req.user_id,
        lang=lang,
        history=history,
        remembered_facts=combined_facts,
        turn_count=turn_index,
    )

    return ChatTurnResponse(
        session_id=req.session_id,
        user_id=req.user_id,
        turn_index=turn_index,
        lang=lang,
        empathy_line=empathy_line,
        key_point=key_point,
        ways_forward=ways_forward,
        clarifying_question=clarifying_question,
        quick_replies=quick_replies,
        spoken_summary=spoken_summary,
        spoken_sentence_count=spoken_sentence_count,
        remembered_facts=combined_facts,
        is_emergency=is_emergency,
        emergency_contact=emergency_contact,
    )
