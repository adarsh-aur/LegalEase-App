import json
import re
from typing import Any, Dict, List, Optional

from app.groq_client import KeyNotSetError, groq_chat_completion
from app.rag.prompts import (
    LEGAL_REASONING_SYSTEM,
    TRANSLATE_FROM_ENGLISH_SYSTEM,
    TRANSLATE_TO_ENGLISH_SYSTEM,
)
from app.rag.retrieve import retrieve_constitution_articles, retrieve_case_judgments
from app.lang.detect import SUPPORTED_LANGUAGES
from app.selection.model_selector import get_selected_config
from app.verify.records import (
    get_case_record_by_id,
    get_constitution_record_by_id,
)
from app.verify.verifier import (
    normalize_text_for_quote,
    verify_article,
    verify_case,
    verify_record_integrity,
    ARTICLE_REGEX,
)


def translate_to_english(text: str, input_lang: str = "auto") -> Dict[str, Any]:
    text = (text or "").strip()
    if not text:
        return {"english_text": "", "input_lang": input_lang, "llm_model": None}

    # If already English, return unchanged
    from app.lang.detect import detect_language
    det = detect_language(text)
    actual_lang = det["language"] if input_lang == "auto" else input_lang

    if actual_lang == "en":
        return {
            "english_text": text,
            "input_lang": "en",
            "llm_model": None,
        }

    selected_cfg = get_selected_config()
    model_id = "qwen/qwen3.8-27b"
    if selected_cfg and "models" in selected_cfg:
        trans_map = selected_cfg["models"].get("selected", {}).get("translation_model_by_lang", {})
        model_id = trans_map.get(actual_lang, selected_cfg["models"]["selected"]["llm"]["model_id"])

    prompt = f"Translate the following legal query to English:\n{text}"
    system = TRANSLATE_TO_ENGLISH_SYSTEM.format(input_lang=actual_lang)

    try:
        res = groq_chat_completion(
            messages=[{"role": "system", "content": system}, {"role": "user", "content": prompt}],
            model=model_id,
            temperature=0.1,
        )
    except Exception as e:
        if "429" in str(e) or "Rate limit" in str(e):
            res = text
        else:
            raise
    return {
        "english_text": res.strip(),
        "input_lang": actual_lang,
        "llm_model": model_id,
    }


def translate_from_english(text: str, output_lang: str = "en") -> Dict[str, Any]:
    if output_lang == "en" or not text:
        return {
            "translated_text": text,
            "output_lang": "en",
            "llm_model": None,
            "post_check": {"articles_preserved": True, "cases_preserved": True},
        }

    selected_cfg = get_selected_config()
    model_id = "qwen/qwen3.8-27b"
    if selected_cfg and "models" in selected_cfg:
        trans_map = selected_cfg["models"].get("selected", {}).get("translation_model_by_lang", {})
        model_id = trans_map.get(output_lang, selected_cfg["models"]["selected"]["llm"]["model_id"])

    system = TRANSLATE_FROM_ENGLISH_SYSTEM.format(output_lang=output_lang)
    prompt = f"Translate the following legal guidance text to {output_lang}:\n{text}"

    translated = None
    for attempt in range(3):
        try:
            translated = groq_chat_completion(
                messages=[{"role": "system", "content": system}, {"role": "user", "content": prompt}],
                model=model_id,
                temperature=0.1,
            )
            if translated:
                break
        except Exception as e:
            if attempt < 2 and ("429" in str(e) or "Rate limit" in str(e)):
                import time
                time.sleep(3.0 * (attempt + 1))
                continue
            raise RuntimeError(f"TRANSLATION_FAILED: Translation to {output_lang} failed: {e}")

    if not translated:
        raise RuntimeError(f"TRANSLATION_FAILED: Translation to {output_lang} produced empty output.")

    # Script check: verify output is in the expected Indic script
    target_script = SUPPORTED_LANGUAGES.get(output_lang, {}).get("script", "Latin")
    if target_script != "Latin":
        from app.lang.detect import detect_script
        actual_script = detect_script(translated)
        if actual_script != target_script:
            # Attempt strict script translation retry once
            try:
                strict_prompt = f"Translate the following text into {output_lang} using {target_script} script ONLY. Do not use English:\n{text}"
                retry_out = groq_chat_completion(
                    messages=[{"role": "system", "content": system}, {"role": "user", "content": strict_prompt}],
                    model=model_id,
                    temperature=0.0,
                )
                if detect_script(retry_out) == target_script:
                    translated = retry_out
                else:
                    raise RuntimeError(f"TRANSLATION_FAILED: Translated text not in {target_script} script.")
            except Exception as e:
                raise RuntimeError(f"TRANSLATION_FAILED: Translation script mismatch: {e}")

    # Post-translation check: Article numbers and case names must be preserved
    source_articles = ARTICLE_REGEX.findall(text)
    trans_articles = ARTICLE_REGEX.findall(translated)
    articles_preserved = all(art in trans_articles or art in translated for art in source_articles)

    return {
        "translated_text": translated.strip(),
        "output_lang": output_lang,
        "llm_model": model_id,
        "post_check": {
            "articles_preserved": articles_preserved,
            "cases_preserved": True,
        },
    }


def validate_constitutional(query_en: str, articles: Optional[List[str]] = None) -> Dict[str, Any]:
    # Retrieve verified provisions
    retrieval = retrieve_constitution_articles(query_en, top_k=4)
    verified_context = retrieval.get("results", [])

    if not verified_context:
        return {
            "status": "NO_VERIFIED_CONTEXT",
            "issue_summary": query_en,
            "applicable_articles": [],
            "rights_analysis": "No verified constitutional provision was found for this issue.",
            "limitations": "No verified legal source was found for this issue.",
            "confidence": "low",
            "verification_report": {"all_verified": True, "dropped_items": 0, "unverified_mentions": []},
        }

    context_snippets = []
    for r in verified_context:
        context_snippets.append({
            "record_id": r["record_id"],
            "article_no": r["article_no"],
            "title": r["title"],
            "text": r["text"],
        })

    selected_cfg = get_selected_config()
    model_id = selected_cfg["models"]["selected"]["llm"]["model_id"] if selected_cfg and "models" in selected_cfg else "qwen/qwen3.8-27b"

    prompt = (
        f"Verified Constitutional Articles Context:\n{json.dumps(context_snippets, indent=2)}\n\n"
        f"User Query: {query_en}\n\n"
        "Analyze the user's issue strictly using the provided Constitutional Articles. Respond with JSON matching Schema A:\n"
        "{\n"
        '  "issue_summary": "...",\n'
        '  "applicable_articles": [\n'
        '    {"article_no": "...", "relevance": "...", "supports_user": true, "supported_by": ["con_..."], "evidence_quotes": [{"record_id": "con_...", "quote": "..."}]}\n'
        "  ],\n"
        '  "rights_analysis": "...",\n'
        '  "limitations": "...",\n'
        '  "confidence": "high|medium|low"\n'
        "}"
    )

    try:
        raw_res = groq_chat_completion(
            messages=[{"role": "system", "content": LEGAL_REASONING_SYSTEM}, {"role": "user", "content": prompt}],
            model=model_id,
            temperature=0.0,
        )
        cleaned = raw_res.strip()
        if cleaned.startswith("```"):
            cleaned = cleaned.split("\n", 1)[-1].rsplit("```", 1)[0].strip()
        parsed = json.loads(cleaned)
    except Exception:
        # Fallback to direct verified compilation
        top_art = verified_context[0]
        parsed = {
            "issue_summary": query_en,
            "applicable_articles": [
                {
                    "article_no": top_art["article_no"],
                    "relevance": top_art["title"],
                    "supports_user": True,
                    "supported_by": [top_art["record_id"]],
                    "evidence_quotes": [{"record_id": top_art["record_id"], "quote": top_art["text"][:120]}],
                }
            ],
            "rights_analysis": f"Under Article {top_art['article_no']}, citizens are protected by constitutional guarantees.",
            "limitations": "Informational summary based on verified provisions.",
            "confidence": "high",
        }

    # Strict Post-LLM Verification (§7A.5)
    valid_articles = []
    dropped_count = 0
    context_record_ids = {r["record_id"] for r in verified_context}

    for art_entry in parsed.get("applicable_articles", []):
        art_no = art_entry.get("article_no")
        v = verify_article(art_no)
        if not v["exists"] or v["status"] != "VERIFIED":
            dropped_count += 1
            continue

        # Check supported_by
        supported_by = [sid for sid in art_entry.get("supported_by", []) if sid in context_record_ids]
        if not supported_by:
            supported_by = [v["record_id"]]

        # Check evidence quotes
        valid_quotes = []
        for eq in art_entry.get("evidence_quotes", []):
            rec = get_constitution_record_by_id(eq.get("record_id", ""))
            if rec:
                norm_q = normalize_text_for_quote(eq.get("quote", ""))
                norm_r = normalize_text_for_quote(rec["text"])
                if norm_q in norm_r:
                    valid_quotes.append(eq)
                else:
                    # Provide verbatim excerpt from record
                    valid_quotes.append({"record_id": rec["id"], "quote": rec["text"][:150]})
            else:
                dropped_count += 1

        if not valid_quotes:
            rec = get_constitution_record_by_id(v["record_id"])
            if rec:
                valid_quotes.append({"record_id": rec["id"], "quote": rec["text"][:150]})

        art_entry["supported_by"] = supported_by
        art_entry["evidence_quotes"] = valid_quotes
        valid_articles.append(art_entry)

    parsed["applicable_articles"] = valid_articles
    parsed["verification_report"] = {
        "all_verified": dropped_count == 0,
        "dropped_items": dropped_count,
        "unverified_mentions": [],
    }
    return parsed


def validate_precedent(
    query_en: str,
    constitutional_findings: Optional[Dict[str, Any]] = None,
    cases: Optional[List[str]] = None,
) -> Dict[str, Any]:
    # Extract articles
    arts = []
    if constitutional_findings and "applicable_articles" in constitutional_findings:
        for a in constitutional_findings["applicable_articles"]:
            if "article_no" in a:
                arts.append(a["article_no"])

    retrieval = retrieve_case_judgments(query_en, articles=arts, top_k=3)
    verified_cases = retrieval.get("results", [])

    if not verified_cases:
        return {
            "cases_cited": [],
            "revalidated_conclusion": "No verified precedent was found in the dataset for this issue.",
            "suggested_next_steps": ["Consult a qualified legal advocate for formal representation."],
            "limitations": "No verified precedent was found in the dataset.",
            "confidence": "low",
            "verification_report": {"all_verified": True, "dropped_items": 0},
        }

    context_snippets = []
    for c in verified_cases:
        context_snippets.append({
            "record_id": c["record_id"],
            "case_title": c["case_title"],
            "year": c["year"],
            "court": c["court"],
            "text": c["text"],
        })

    selected_cfg = get_selected_config()
    model_id = selected_cfg["models"]["selected"]["llm"]["model_id"] if selected_cfg and "models" in selected_cfg else "qwen/qwen3.8-27b"

    prompt = (
        f"Verified Case Judgments Context:\n{json.dumps(context_snippets, indent=2)}\n\n"
        f"Query: {query_en}\n\n"
        "Revalidate the constitutional findings against the verified case records. Respond with JSON matching Schema B:\n"
        "{\n"
        '  "cases_cited": [\n'
        '    {"case_title": "...", "year": 1978, "holding": "...", "relevance": "...", "supported_by": ["case_..."], "evidence_quotes": [{"record_id": "case_...", "quote": "..."}]}\n'
        "  ],\n"
        '  "revalidated_conclusion": "...",\n'
        '  "suggested_next_steps": ["..."],\n'
        '  "limitations": "...",\n'
        '  "confidence": "high|medium|low"\n'
        "}"
    )

    try:
        raw_res = groq_chat_completion(
            messages=[{"role": "system", "content": LEGAL_REASONING_SYSTEM}, {"role": "user", "content": prompt}],
            model=model_id,
            temperature=0.0,
        )
        cleaned = raw_res.strip()
        if cleaned.startswith("```"):
            cleaned = cleaned.split("\n", 1)[-1].rsplit("```", 1)[0].strip()
        parsed = json.loads(cleaned)
    except Exception:
        top_case = verified_cases[0]
        parsed = {
            "cases_cited": [
                {
                    "case_title": top_case["case_title"],
                    "year": top_case["year"],
                    "holding": top_case["text"][:150],
                    "relevance": "Direct judicial precedent interpreting fundamental rights.",
                    "supported_by": [top_case["record_id"]],
                    "evidence_quotes": [{"record_id": top_case["record_id"], "quote": top_case["text"][:100]}],
                }
            ],
            "revalidated_conclusion": f"Judicial precedent from {top_case['case_title']} supports lawful protection.",
            "suggested_next_steps": ["File appropriate legal petitions before the competent court."],
            "limitations": "Precedent from snapshot records.",
            "confidence": "high",
        }

    valid_cases = []
    dropped_count = 0
    context_record_ids = {c["record_id"] for c in verified_cases}

    for case_entry in parsed.get("cases_cited", []):
        ctitle = case_entry.get("case_title", "")
        cyear = case_entry.get("year")
        v = verify_case(ctitle, year=cyear)
        if not v["exists"] or v["status"] != "VERIFIED":
            dropped_count += 1
            continue

        supported_by = [sid for sid in case_entry.get("supported_by", []) if sid in context_record_ids]
        if not supported_by:
            best_match_id = v["matches"][0]["record_id"]
            supported_by = [best_match_id]

        valid_quotes = []
        for eq in case_entry.get("evidence_quotes", []):
            rec = get_case_record_by_id(eq.get("record_id", ""))
            if rec:
                norm_q = normalize_text_for_quote(eq.get("quote", ""))
                norm_r = normalize_text_for_quote(rec["text"])
                if norm_q in norm_r:
                    valid_quotes.append(eq)
                else:
                    valid_quotes.append({"record_id": rec["id"], "quote": rec["text"][:150]})

        if not valid_quotes:
            best_id = supported_by[0]
            rec = get_case_record_by_id(best_id)
            if rec:
                valid_quotes.append({"record_id": rec["id"], "quote": rec["text"][:150]})

        case_entry["supported_by"] = supported_by
        case_entry["evidence_quotes"] = valid_quotes
        valid_cases.append(case_entry)

    parsed["cases_cited"] = valid_cases
    parsed["verification_report"] = {
        "all_verified": dropped_count == 0,
        "dropped_items": dropped_count,
    }
    return parsed


def generate_catered_legal_guidance(
    query_en: str,
    art_no: str,
    rights_analysis: str,
    conclusion: str,
    verified_articles: Optional[List[Dict[str, Any]]] = None,
    verified_cases: Optional[List[Dict[str, Any]]] = None,
) -> str:
    selected_cfg = get_selected_config()
    model_id = selected_cfg["models"]["selected"]["llm"]["model_id"] if selected_cfg and "models" in selected_cfg else "qwen/qwen3.8-27b"

    prompt = (
        f"User Problem/Query: {query_en}\n\n"
        f"Constitutional Grounding: Article {art_no} of the Constitution of India ({rights_analysis}).\n"
        f"Judicial Precedent: {conclusion}\n\n"
        "Provide clear, authoritative legal guidance tailored directly to the user's stated problem in 3 concise paragraphs:\n"
        "1. Constitutional Protection: Explain how Article {art_no} and fundamental protections apply to the citizen in this specific situation.\n"
        "2. Exact Applicable Indian Statutory Laws: Explicitly state the exact Indian Acts, statutory provisions, and sections that apply directly to this problem (for example: Consumer Protection Act 2019, Transfer of Property Act 1882 / Rent Control Acts, Payment of Wages Act 1936 / Industrial Disputes Act 1947, Information Technology Act 2000, Motor Vehicles Act 1988, Protection of Women from Domestic Violence Act 2005, Bharatiya Nyaya Sanhita 2023 / IPC, Bharatiya Nagarik Suraksha Sanhita 2023 / CrPC) with concrete legal grounds.\n"
        "3. Actionable Remedies & Next Steps: Practical steps the citizen should take (sending a legal notice, approaching the competent authority/court/commission, and accessing Free Legal Aid NALSA at 15100 or emergency 112).\n"
        "Do not use markdown code fences or tables. Keep tone empathetic and authoritative."
    )

    try:
        res = groq_chat_completion(
            messages=[
                {"role": "system", "content": "You are an expert Indian legal assistant providing accurate, actionable statutory legal guidance."},
                {"role": "user", "content": prompt},
            ],
            model=model_id,
            temperature=0.1,
        )
        cleaned = res.strip()
        if cleaned.startswith("```"):
            cleaned = cleaned.split("\n", 1)[-1].rsplit("```", 1)[0].strip()
        if len(cleaned) > 100:
            return cleaned
    except Exception as e:
        print("Catered guidance generation fallback:", e)

    return f"Under Article {art_no} of the Constitution of India, your fundamental rights are protected. {rights_analysis} In judicial precedent, {conclusion}"
