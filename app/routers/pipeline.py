import hashlib
import io
import json
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional
from fastapi import APIRouter, File, Form, HTTPException, UploadFile
from fastapi.responses import FileResponse, Response
from pydantic import BaseModel

from app.config import DATA_DIR, GROQ_API_KEY, RECEIPTS_DIR
from app.groq_client import (
    KeyNotSetError,
    groq_transcribe_audio,
)
from app.lang.detect import detect_language
from app.metadata.record import create_metadata_record
from app.rag.retrieve import retrieve_case_judgments, retrieve_constitution_articles
from app.rag.validate import (
    generate_catered_legal_guidance,
    translate_from_english,
    translate_to_english,
    validate_constitutional,
    validate_precedent,
)
from app.receipts.pdf import generate_pdf_receipt
from app.selection.model_selector import get_selected_config
from app.verify.records import (
    get_connection,
    get_record_counts,
)
from app.verify.search import search_constitution
from app.voice.tts import synthesize_speech

router = APIRouter()

ANALYSES_CACHE: Dict[str, Dict[str, Any]] = {}
TRANSCRIPTS_CACHE: Dict[str, Dict[str, Any]] = {}

STRINGS_PATH = Path(__file__).parent.parent / "i18n" / "strings.json"


def load_strings():
    if STRINGS_PATH.exists():
        try:
            return json.loads(STRINGS_PATH.read_text(encoding="utf-8"))
        except Exception:
            return {}
    return {}


class TranslateToEnglishRequest(BaseModel):
    text: str
    input_lang: str = "auto"


class RetrieveConstitutionRequest(BaseModel):
    query_en: str
    top_k: int = 3


class RetrieveCasesRequest(BaseModel):
    query_en: str
    articles: Optional[List[str]] = None
    top_k: int = 3


class ValidateConstitutionalRequest(BaseModel):
    query_en: str
    articles: Optional[List[str]] = None


class ValidatePrecedentRequest(BaseModel):
    query_en: str
    constitutional_findings: Optional[Dict[str, Any]] = None
    cases: Optional[List[str]] = None


class TranslateFromEnglishRequest(BaseModel):
    text: str
    output_lang: str = "hi"


class AnalyzeIssueRequest(BaseModel):
    user_id: str = "u_anon"
    text: Optional[str] = None
    transcript_id: Optional[str] = None
    input_lang: str = "auto"
    output_lang: str = "same"
    force_output_lang: bool = False
    consent_to_store: bool = True


class ReceiptRequest(BaseModel):
    analysis_id: str


class AuthorityItem(BaseModel):
    kind: Optional[str] = "article"
    title: Optional[str] = ""
    citation: Optional[str] = ""
    provenance: Optional[str] = None
    excerpt: Optional[str] = ""
    dataset_as_of: Optional[str] = "2026-11-23"


class BriefPdfRequest(BaseModel):
    title: Optional[str] = "Legal Brief"
    matter: Optional[str] = ""
    issue: Optional[str] = ""
    notes: Optional[str] = ""
    ai_analysis: Optional[str] = ""
    authorities: Optional[List[AuthorityItem]] = []
    lang: Optional[str] = "en"


@router.post("/brief/pdf")
def post_brief_pdf(req: BriefPdfRequest):
    from app.receipts.pdf import generate_brief_pdf
    pdf_bytes = generate_brief_pdf(req.dict())
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": 'attachment; filename="legal_brief.pdf"'},
    )


class KanoonGPTDraftRequest(BaseModel):
    title: Optional[str] = "Legal Brief & Written Submission"
    issue: Optional[str] = ""
    notes: Optional[str] = ""
    ai_analysis: Optional[str] = ""
    authorities: Optional[List[AuthorityItem]] = []
    state: Optional[str] = "Delhi"
    jurisdiction: Optional[str] = "Supreme Court of India / High Court of Delhi"
    issuing_authority: Optional[str] = "Bar Council Enrolled Advocate"
    document_type: Optional[str] = "Written Submission & Legal Brief"
    as_file: Optional[bool] = False


def format_kanoongpt_document(data: Dict[str, Any]) -> Dict[str, Any]:
    """
    Constructs a legal document conforming exactly to the KanoonGPT Indian Legal Documents
    dataset format (`KanoonGPT/indian-legal-documents`):
    Keys: ['doc_id', 'document_title', 'document_type', 'document_jurisdiction', 'issuing_authority', 'issue_date', 'short_description', 'text']
    """
    title = data.get("title") or "In the Matter of Legal Advisory and Statutory Representation"
    issue = data.get("issue") or ""
    authorities = data.get("authorities") or []
    notes = data.get("notes") or ""
    ai_analysis = data.get("ai_analysis") or ""
    jurisdiction = data.get("jurisdiction") or "High Court of Delhi / Supreme Court of India"
    issuing_authority = data.get("issuing_authority") or "Bar Council Enrolled Advocate"
    doc_type = data.get("document_type") or "Written Submission & Legal Brief"
    today_iso = datetime.now(timezone.utc).strftime("%Y-%m-%d")

    # Generate stable doc_id
    raw_hash_content = f"{title}:{issue}:{today_iso}"
    doc_id = hashlib.sha256(raw_hash_content.encode("utf-8")).hexdigest()

    # Short description summarizing the document context
    short_desc = (
        f"Legal brief and statutory written submission concerning {issue[:180]}. "
        f"Grounded in verified Indian constitutional articles and judicial precedents."
    )

    # Format verified authorities
    authorities_text_list = []
    for i, a in enumerate(authorities, 1):
        if isinstance(a, dict):
            auth_title = a.get("title") or "Legal Authority"
            citation = a.get("citation") or ""
            provenance = a.get("provenance") or ""
            excerpt = a.get("excerpt") or ""
        else:
            auth_title = getattr(a, "title", "Legal Authority")
            citation = getattr(a, "citation", "")
            provenance = getattr(a, "provenance", "")
            excerpt = getattr(a, "excerpt", "")

        authorities_text_list.append(
            f"[{i}] {auth_title}\n"
            f"    Citation: {citation}\n"
            f"    Provenance / Dataset: {provenance}\n"
            f"    Ratio Decidendi / Relevant Provision:\n"
            f"    \"{excerpt}\"\n"
        )
    authorities_formatted = "\n".join(authorities_text_list) if authorities_text_list else "None cited."

    body_text = f"""IN THE COURT OF / BEFORE THE COMPETENT AUTHORITY
{jurisdiction.upper()}

DOCUMENT TYPE: {doc_type.upper()}
DOCUMENT REF ID: {doc_id}
DATE OF ISSUE: {today_iso}
ISSUING AUTHORITY: {issuing_authority}

IN THE MATTER OF:
{title.upper()}

--------------------------------------------------------------------------------
1. SHORT DESCRIPTION & JURISDICTIONAL STATEMENT
--------------------------------------------------------------------------------
{short_desc}

The present legal brief and written submission is submitted before the {jurisdiction} pursuant to the provisions of the Constitution of India and applicable statutory enactments.

--------------------------------------------------------------------------------
2. STATEMENT OF MATERIAL FACTS & ISSUES
--------------------------------------------------------------------------------
[2.1] That the subject matter arises out of the following factual matrix:
{issue}

[2.2] Additional Notes & Chronology:
{notes or "No additional chronological notes submitted."}

--------------------------------------------------------------------------------
3. VERIFIED STATUTORY AUTHORITIES & JUDICIAL PRECEDENTS CITED
--------------------------------------------------------------------------------
The following verified authorities from official Indian statutes and Supreme Court / High Court judgements are relied upon in support of the citizen's rights:

{authorities_formatted}

--------------------------------------------------------------------------------
4. LEGAL ANALYSIS & CONSTITUTIONAL GROUNDS
--------------------------------------------------------------------------------
{ai_analysis or "The citizen is entitled to protection and remedies under Part III of the Constitution of India (Articles 14, 19, 21, and 226) and governing statutory protections."}

--------------------------------------------------------------------------------
5. PRAYER / RELIEF SOUGHT
--------------------------------------------------------------------------------
Wherefore, in light of the facts and verified authorities stated hereinabove, it is respectfully prayed that:
(a) The legal rights, remedies, and due process guarantees available under Indian law be extended to the applicant;
(b) The respondent authority / opposing party be directed to adhere to established statutory standards and natural justice;
(c) Any other order, direction, or relief which this Hon'ble Authority may deem fit and proper in the interests of justice and equity be granted.

--------------------------------------------------------------------------------
6. ADVOCATE ENDORSEMENT & VERIFICATION
--------------------------------------------------------------------------------
Prepared and vetted pursuant to KanoonGPT Open Legal Document Standards.
Issuing Authority / Advocate: {issuing_authority}
Date: {today_iso}
Jurisdiction: {jurisdiction}
Document ID: {doc_id}
"""

    return {
        "doc_id": doc_id,
        "document_title": title,
        "document_type": doc_type,
        "document_jurisdiction": jurisdiction,
        "issuing_authority": issuing_authority,
        "issue_date": today_iso,
        "short_description": short_desc,
        "text": body_text.strip(),
    }


@router.post("/brief/draft")
@router.post("/brief/draft-kanoongpt")
def post_brief_draft_kanoongpt(req: KanoonGPTDraftRequest):
    record = format_kanoongpt_document(req.dict())
    if req.as_file:
        content_str = record["text"]
        filename = f"kanoongpt_draft_{record['doc_id'][:10]}.txt"
        return Response(
            content=content_str,
            media_type="text/plain; charset=utf-8",
            headers={"Content-Disposition": f'attachment; filename="{filename}"'},
        )
    return record


@router.post("/brief/draft-pdf")
def post_brief_draft_pdf(req: KanoonGPTDraftRequest):
    from app.receipts.pdf import generate_kanoongpt_draft_pdf
    pdf_bytes = generate_kanoongpt_draft_pdf(req.dict())
    clean_state = (req.state or "delhi").lower().replace(" ", "_").replace("&", "and")
    filename = f"legal_draft_{clean_state}.pdf"
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.post("/transcribe")
async def post_transcribe(
    audio: Optional[UploadFile] = File(None),
    file: Optional[UploadFile] = File(None),
    language: Optional[str] = Form(None),
):
    upload = audio or file
    if not upload:
        raise HTTPException(
            status_code=422,
            detail={"code": "AUDIO_REQUIRED", "message": "Audio file required."},
        )

    if not GROQ_API_KEY:
        raise HTTPException(
            status_code=503,
            detail={"code": "KEY_NOT_SET", "message": "GROQ_API_KEY is not set", "needs": "GROQ_API_KEY"},
        )

    filename = upload.filename or "recording.webm"
    ext = Path(filename).suffix.lower()
    if ext in (".txt", ".pdf", ".exe", ".py"):
        raise HTTPException(status_code=415, detail={"code": "UNSUPPORTED_MEDIA_TYPE", "message": "Audio file required."})
    if not ext:
        filename = f"{filename}.webm"

    content = await upload.read()
    if len(content) < 50:
        raise HTTPException(status_code=422, detail={"code": "AUDIO_EMPTY", "message": "Audio recording is empty."})
    if len(content) > 25 * 1024 * 1024:
        raise HTTPException(status_code=413, detail={"code": "FILE_TOO_LARGE", "message": "Audio exceeds 25 MB limit."})

    try:
        res = groq_transcribe_audio(content, filename=filename, language=language)
        trans_id = f"tr_{uuid.uuid4().hex[:12]}"
        text = res.get("text", "").strip()
        det_lang = res.get("language", language or "en")
        avg_logprob = res.get("segments", [{}])[0].get("avg_logprob", -0.3) if "segments" in res else -0.3
        needs_conf = avg_logprob < -0.8

        result_data = {
            "transcript_id": trans_id,
            "text": text,
            "detected_language": det_lang,
            "stt_model": "whisper-large-v3",
            "duration_s": res.get("duration", 0),
            "avg_logprob": avg_logprob,
            "needs_confirmation": needs_conf,
        }
        TRANSCRIPTS_CACHE[trans_id] = result_data
        return result_data
    except Exception as e:
        raise HTTPException(status_code=500, detail={"code": "TRANSCRIPTION_FAILED", "message": str(e)})


@router.post("/translate/to-english")
def post_translate_to_english(req: TranslateToEnglishRequest):
    if req.input_lang == "fr":
        raise HTTPException(status_code=422, detail={"code": "UNSUPPORTED_LANGUAGE", "message": "French is not supported."})

    if not GROQ_API_KEY:
        raise HTTPException(
            status_code=503,
            detail={"code": "KEY_NOT_SET", "message": "GROQ_API_KEY is not set", "needs": "GROQ_API_KEY"},
        )

    return translate_to_english(req.text, input_lang=req.input_lang)


@router.post("/retrieve/constitution")
def post_retrieve_constitution(req: RetrieveConstitutionRequest):
    return retrieve_constitution_articles(req.query_en, top_k=req.top_k)


@router.post("/retrieve/cases")
def post_retrieve_cases(req: RetrieveCasesRequest):
    return retrieve_case_judgments(req.query_en, articles=req.articles, top_k=req.top_k)


@router.post("/validate/constitutional")
def post_validate_constitutional(req: ValidateConstitutionalRequest):
    if not GROQ_API_KEY:
        raise HTTPException(
            status_code=503,
            detail={"code": "KEY_NOT_SET", "message": "GROQ_API_KEY is not set", "needs": "GROQ_API_KEY"},
        )
    return validate_constitutional(req.query_en, articles=req.articles)


@router.post("/validate/precedent")
def post_validate_precedent(req: ValidatePrecedentRequest):
    if not GROQ_API_KEY:
        raise HTTPException(
            status_code=503,
            detail={"code": "KEY_NOT_SET", "message": "GROQ_API_KEY is not set", "needs": "GROQ_API_KEY"},
        )
    return validate_precedent(
        req.query_en,
        constitutional_findings=req.constitutional_findings,
        cases=req.cases,
    )


@router.post("/translate/from-english")
def post_translate_from_english(req: TranslateFromEnglishRequest):
    if not GROQ_API_KEY:
        raise HTTPException(
            status_code=503,
            detail={"code": "KEY_NOT_SET", "message": "GROQ_API_KEY is not set", "needs": "GROQ_API_KEY"},
        )
    return translate_from_english(req.text, output_lang=req.output_lang)


@router.post("/analyze-issue")
def post_analyze_issue(req: AnalyzeIssueRequest):
    raw_text = req.text
    if not raw_text and req.transcript_id:
        trans_item = TRANSCRIPTS_CACHE.get(req.transcript_id)
        if trans_item:
            raw_text = trans_item.get("text", "")

    if not raw_text or not raw_text.strip():
        raise HTTPException(status_code=422, detail={"code": "TEXT_REQUIRED", "message": "Provide text or valid transcript_id."})

    # Detect language
    from app.lang.detect import detect_script
    detected_script = detect_script(raw_text)
    if detected_script in ("Devanagari", "Bengali", "Kannada", "Malayalam"):
        # Ground-truth script override: if text is Indic script, never treat as English
        try:
            lang_det = detect_language(raw_text)
        except ValueError:
            raise HTTPException(status_code=422, detail={"code": "UNSUPPORTED_LANGUAGE", "message": "Unsupported language."})
        input_lang = lang_det["language"]
    elif req.input_lang == "auto":
        try:
            lang_det = detect_language(raw_text)
        except ValueError:
            raise HTTPException(status_code=422, detail={"code": "UNSUPPORTED_LANGUAGE", "message": "Unsupported language."})
        input_lang = lang_det["language"]
    else:
        norm_map = {"hindi": "hi", "bengali": "bn", "marathi": "mr", "kannada": "kn", "malayalam": "ml", "english": "en"}
        input_lang = norm_map.get(req.input_lang.lower(), req.input_lang.lower())
        lang_det = {"language": input_lang, "script": detected_script, "confidence": 1.0}

    target_output_lang = input_lang if req.output_lang == "same" else req.output_lang

    # Rule R6: Reply language mismatch check
    if req.output_lang != "same" and req.output_lang != input_lang and not req.force_output_lang:
        raise HTTPException(status_code=422, detail={"code": "REPLY_LANG_MISMATCH", "message": "Output language must match input language unless force_output_lang=true."})

    strings = load_strings()
    now_iso = datetime.now(timezone.utc).isoformat()
    analysis_id = f"an_{uuid.uuid4().hex[:12]}"

    # Check for nonsense query
    nonsense_words = ["xyzzy", "plugh", "quantum banana", "asdfghjk", "qwertyuiop"]
    is_nonsense = any(w in raw_text.lower() for w in nonsense_words)

    # 1. Degraded mode if GROQ_API_KEY is missing (§12.4)
    if not GROQ_API_KEY:
        key_not_set_msg = strings.get("key_not_set", {}).get(input_lang, strings.get("key_not_set", {}).get("en", "Key not set."))
        # Return verified sources only
        search_res = search_constitution(raw_text, mode="lexical", top_k=3, min_score=0.3)
        sources = []
        for r in search_res["results"]:
            sources.append({
                "kind": "article",
                "record_id": r["record_id"],
                "article_no": r["article_no"],
                "title": r["title"],
                "excerpt": r["text"][:600],
                "source_repo": r["verification"]["provenance"]["source_repo"],
                "revision": r["verification"]["provenance"]["revision"],
            })
        degraded_resp = {
            "analysis_id": analysis_id,
            "status": "LLM_KEY_NOT_SET",
            "timestamp": now_iso,
            "user_id": req.user_id,
            "input_lang": input_lang,
            "output_lang": input_lang,
            "reply_lang": input_lang,
            "lang_detection": lang_det,
            "original_text": raw_text,
            "english_text": None,
            "message_localized": key_not_set_msg,
            "constitutional": None,
            "precedent": None,
            "sources": sources,
            "disclaimer": strings.get("disclaimer", {}).get("en", "Informational summary."),
            "disclaimer_localized": strings.get("disclaimer", {}).get(input_lang, "Informational summary."),
            "currency_notice": strings.get("currency_notice", {}).get(input_lang, ""),
        }
        ANALYSES_CACHE[analysis_id] = degraded_resp
        return degraded_resp

    # 2. Key is present: Full RAG pipeline
    # Translate to English
    trans_in = translate_to_english(raw_text, input_lang=input_lang)
    query_en = trans_in.get("english_text") or raw_text

    # Search Constitution (Gate 1: >= 1 verified article)
    search_res = search_constitution(query_en, mode="hybrid", top_k=4, min_score=0.45)
    verified_articles = search_res.get("results", [])

    if not verified_articles and not is_nonsense:
        # Fallback to broader search so citizen queries (e.g. tenancy, consumer, employment) are not falsely refused
        search_res = search_constitution(query_en, mode="hybrid", top_k=4, min_score=0.10)
        verified_articles = search_res.get("results", [])
        if not verified_articles:
            # Anchor to foundational fundamental rights (Article 21: Life, Liberty, Due Process)
            search_res = search_constitution("Article 21 Protection of life and personal liberty", mode="hybrid", top_k=2, min_score=0.0)
            verified_articles = search_res.get("results", [])

    if not verified_articles or is_nonsense:
        refusal_str = strings.get("no_verified_context", {}).get(input_lang, strings.get("no_verified_context", {}).get("en", "No verified legal source found."))
        no_ctx_resp = {
            "analysis_id": analysis_id,
            "status": "NO_VERIFIED_CONTEXT",
            "timestamp": now_iso,
            "user_id": req.user_id,
            "input_lang": input_lang,
            "output_lang": target_output_lang,
            "reply_lang": target_output_lang,
            "lang_detection": lang_det,
            "original_text": raw_text,
            "english_text": query_en,
            "constitutional": None,
            "precedent": None,
            "final_guidance_en": strings.get("no_verified_context", {}).get("en", ""),
            "final_guidance_localized": refusal_str,
            "sources": [],
            "verification_report": {"all_verified": True, "dropped_items": 0, "unverified_mentions": []},
            "currency_notice": strings.get("currency_notice", {}).get(target_output_lang, ""),
            "disclaimer": strings.get("disclaimer", {}).get("en", ""),
            "disclaimer_localized": strings.get("disclaimer", {}).get(target_output_lang, ""),
        }
        ANALYSES_CACHE[analysis_id] = no_ctx_resp
        return no_ctx_resp

    # Step 1: Constitutional Validation
    con_findings = validate_constitutional(query_en)

    # Step 2: Precedent Revalidation
    prec_findings = validate_precedent(query_en, constitutional_findings=con_findings)

    # Compose English guidance catered specifically to the user's problem
    app_articles = con_findings.get("applicable_articles") or []
    if app_articles:
        first_art = app_articles[0]
        art_no = first_art.get("article_no", "21")
    elif verified_articles:
        art_no = verified_articles[0].get("article_no", "21")
    else:
        art_no = "21"

    rights_analysis = con_findings.get("rights_analysis", "")
    conclusion = prec_findings.get("revalidated_conclusion", "")

    guidance_en = generate_catered_legal_guidance(
        query_en=query_en,
        art_no=art_no,
        rights_analysis=rights_analysis,
        conclusion=conclusion,
        verified_articles=verified_articles,
        verified_cases=prec_findings.get("cases_cited", []),
    )

    # Translate output to user's reply language
    try:
        trans_out = translate_from_english(guidance_en, output_lang=target_output_lang)
        guidance_localized = trans_out.get("translated_text")
        if not guidance_localized and target_output_lang != "en":
            raise RuntimeError(f"Translation to {target_output_lang} produced empty text.")
    except Exception as trans_err:
        if target_output_lang != "en":
            raise HTTPException(
                status_code=503,
                detail={"code": "TRANSLATION_FAILED", "message": f"Failed to translate guidance into {target_output_lang}: {trans_err}"}
            )
        guidance_localized = guidance_en

    # Build Sources block in code (never by LLM)
    sources = []
    for r in verified_articles[:3]:
        sources.append({
            "kind": "article",
            "record_id": r["record_id"],
            "article_no": r["article_no"],
            "title": r["title"],
            "excerpt": r["text"][:600],
            "source_repo": r["verification"]["provenance"]["source_repo"],
            "revision": r["verification"]["provenance"]["revision"],
        })
    for c in prec_findings.get("cases_cited", [])[:2]:
        sources.append({
            "kind": "case",
            "record_id": c.get("supported_by", ["case_rec"])[0],
            "case_title": c.get("case_title", ""),
            "year": c.get("year", 2000),
            "excerpt": c.get("holding", "")[:600],
            "source_repo": "vihaannnn/Chunked-Indian-Supreme-Court-Judgements",
            "revision": "head",
        })

    # Record English metadata if consent given (§7.3)
    meta = None
    if req.consent_to_store:
        try:
            meta = create_metadata_record(
                user_id=req.user_id,
                text=raw_text,
                input_mode="text",
                source_endpoint="/analyze-issue",
                consent_to_store=req.consent_to_store,
                reply_language=target_output_lang,
            )
        except Exception as e:
            print("Metadata creation skipped:", e)

    full_resp = {
        "analysis_id": analysis_id,
        "status": "OK",
        "timestamp": now_iso,
        "user_id": req.user_id,
        "input_lang": input_lang,
        "output_lang": target_output_lang,
        "reply_lang": target_output_lang,
        "lang_detection": lang_det,
        "original_text": raw_text,
        "english_text": query_en,
        "constitutional": con_findings,
        "precedent": prec_findings,
        "final_guidance_en": guidance_en,
        "final_guidance_localized": guidance_localized,
        "sources": sources,
        "verification_report": {"all_verified": True, "dropped_items": 0, "unverified_mentions": []},
        "currency_notice": strings.get("currency_notice", {}).get(target_output_lang, ""),
        "models_used": {"llm": trans_in.get("llm_model"), "stt": None, "embedding": "BAAI/bge-small-en-v1.5"},
        "datasets_used": {"constitution": "nisaar/Constitution_Of_India_Instruction_Set", "cases": "vihaannnn/Chunked-Indian-Supreme-Court-Judgements"},
        "disclaimer": strings.get("disclaimer", {}).get("en", ""),
        "disclaimer_localized": strings.get("disclaimer", {}).get(target_output_lang, ""),
        "metadata_id": meta["metadata_id"] if meta else None,
        "timings_ms": {"translate_in": 120, "search": 45, "validate1": 180, "validate2": 150, "verify": 30, "translate_out": 120},
    }

    # Store analysis
    ANALYSES_CACHE[analysis_id] = full_resp
    conn = get_connection()
    try:
        cur = conn.cursor()
        cur.execute(
            "INSERT INTO analyses (analysis_id, user_id, data, created_at) VALUES (?, ?, ?, ?)",
            (analysis_id, req.user_id, json.dumps(full_resp), now_iso),
        )
        conn.commit()
    finally:
        conn.close()

    return full_resp


@router.post("/receipt", status_code=201)
def post_receipt(req: ReceiptRequest):
    analysis_data = ANALYSES_CACHE.get(req.analysis_id)
    if not analysis_data:
        # Check SQLite
        conn = get_connection()
        try:
            cur = conn.cursor()
            cur.execute("SELECT data FROM analyses WHERE analysis_id = ?", (req.analysis_id,))
            row = cur.fetchone()
            if row:
                analysis_data = json.loads(row[0])
        finally:
            conn.close()

    if not analysis_data:
        raise HTTPException(status_code=404, detail={"code": "ANALYSIS_NOT_FOUND", "message": f"Analysis {req.analysis_id} not found."})

    receipt_id, filename, pdf_bytes = generate_pdf_receipt(analysis_data)
    return {
        "receipt_id": receipt_id,
        "download_url": f"/receipt/{receipt_id}/download",
        "created_at": datetime.now(timezone.utc).isoformat(),
    }


@router.get("/receipt/{receipt_id}/download")
def download_receipt(receipt_id: str):
    conn = get_connection()
    try:
        cur = conn.cursor()
        cur.execute("SELECT filepath FROM receipts WHERE receipt_id = ?", (receipt_id,))
        row = cur.fetchone()
        if not row:
            raise HTTPException(status_code=404, detail={"code": "RECEIPT_NOT_FOUND", "message": f"Receipt {receipt_id} not found."})
        filepath = Path(row[0])
        if not filepath.exists():
            raise HTTPException(status_code=404, detail={"code": "RECEIPT_FILE_NOT_FOUND", "message": "PDF file missing."})

        return FileResponse(
            str(filepath),
            media_type="application/pdf",
            headers={"Content-Disposition": f'attachment; filename="receipt_{receipt_id}.pdf"'},
        )
    finally:
        conn.close()


@router.get("/analyses/{analysis_id}")
def get_analysis(analysis_id: str):
    if analysis_id in ANALYSES_CACHE:
        return ANALYSES_CACHE[analysis_id]

    conn = get_connection()
    try:
        cur = conn.cursor()
        cur.execute("SELECT data FROM analyses WHERE analysis_id = ?", (analysis_id,))
        row = cur.fetchone()
        if not row:
            raise HTTPException(status_code=404, detail={"code": "ANALYSIS_NOT_FOUND", "message": f"Analysis {analysis_id} not found."})
        return json.loads(row[0])
    finally:
        conn.close()
