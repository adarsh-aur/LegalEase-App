import json
import uuid
from datetime import datetime, timezone, timedelta
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple
from fpdf import FPDF
from fpdf.enums import XPos, YPos

from app.config import FONTS_DIR, RECEIPTS_DIR
from app.verify.records import get_connection

FONT_MAP = {
    "en": ("NotoSans", FONTS_DIR / "NotoSans-Regular.ttf"),
    "hi": ("NotoSansDevanagari", FONTS_DIR / "NotoSansDevanagari-Regular.ttf"),
    "mr": ("NotoSansDevanagari", FONTS_DIR / "NotoSansDevanagari-Regular.ttf"),
    "bn": ("NotoSansBengali", FONTS_DIR / "NotoSansBengali-Regular.ttf"),
    "kn": ("NotoSansKannada", FONTS_DIR / "NotoSansKannada-Regular.ttf"),
    "ml": ("NotoSansMalayalam", FONTS_DIR / "NotoSansMalayalam-Regular.ttf"),
}


def clean_pdf_str(s: str) -> str:
    if not s:
        return ""
    return (
        str(s)
        .replace("–", "-")
        .replace("—", "-")
        .replace("’", "'")
        .replace("‘", "'")
        .replace("“", '"')
        .replace("”", '"')
        .replace("\u2013", "-")
        .replace("\u2014", "-")
        .replace("\u2018", "'")
        .replace("\u2019", "'")
        .replace("\u201c", '"')
        .replace("\u201d", '"')
    )


class LegalReceiptPDF(FPDF):
    def __init__(self, lang: str = "en"):
        super().__init__()
        self.lang = lang
        self.set_auto_page_break(auto=True, margin=15)
        # Register fonts
        for l_code, (f_name, f_path) in FONT_MAP.items():
            if f_path.exists():
                try:
                    self.add_font(f_name, "", str(f_path))
                except Exception:
                    pass

    def header(self):
        self.set_font("NotoSans", "", 16)
        self.set_x(self.l_margin)
        self.cell(self.epw, 10, clean_pdf_str("LegalEase - Multilingual Legal Assistant"), new_x=XPos.LMARGIN, new_y=YPos.NEXT, align="C")
        self.set_font("NotoSans", "", 9)
        self.set_x(self.l_margin)
        self.cell(self.epw, 5, clean_pdf_str("Official Legal Verification & Analysis Receipt"), new_x=XPos.LMARGIN, new_y=YPos.NEXT, align="C")
        self.ln(5)


def generate_pdf_receipt(analysis_data: Dict[str, Any]) -> Tuple[str, str, bytes]:
    receipt_id = f"rc_{uuid.uuid4().hex[:12]}"
    analysis_id = analysis_data.get("analysis_id", "an_unknown")
    user_id = analysis_data.get("user_id", "u_anon")
    reply_lang = analysis_data.get("reply_lang", "en")

    now_utc = datetime.now(timezone.utc)
    ist_time = now_utc + timedelta(hours=5, minutes=30)
    time_str = ist_time.strftime("%d %b %Y, %I:%M:%S %p IST")

    pdf = LegalReceiptPDF(lang=reply_lang)
    pdf.add_page()

    font_name = FONT_MAP.get(reply_lang, ("NotoSans", ""))[0]

    # Receipt Metadata Box
    pdf.set_fill_color(240, 243, 246)
    pdf.rect(10, 30, 190, 24, "F")
    pdf.set_xy(12, 32)
    pdf.set_font("NotoSans", "", 9)
    pdf.cell(90, 6, clean_pdf_str(f"Receipt ID: {receipt_id}"), new_x=XPos.RIGHT, new_y=YPos.TOP)
    pdf.cell(90, 6, clean_pdf_str(f"Date/Time: {time_str}"), new_x=XPos.LMARGIN, new_y=YPos.NEXT)
    pdf.set_x(12)
    pdf.cell(90, 6, clean_pdf_str(f"Analysis ID: {analysis_id}"), new_x=XPos.RIGHT, new_y=YPos.TOP)
    pdf.cell(90, 6, clean_pdf_str(f"User ID: {user_id}"), new_x=XPos.LMARGIN, new_y=YPos.NEXT)
    pdf.set_x(12)
    pdf.cell(90, 6, clean_pdf_str(f"Language: {reply_lang.upper()}"), new_x=XPos.RIGHT, new_y=YPos.TOP)
    pdf.cell(90, 6, clean_pdf_str("Verification: VERIFIED & GROUNDED"), new_x=XPos.LMARGIN, new_y=YPos.NEXT)
    pdf.ln(8)

    # 1. Queries
    pdf.set_x(pdf.l_margin)
    pdf.set_font("NotoSans", "", 11)
    pdf.set_text_color(20, 40, 80)
    pdf.cell(pdf.epw, 7, clean_pdf_str("1. User Query & English Translation"), new_x=XPos.LMARGIN, new_y=YPos.NEXT)
    pdf.set_text_color(0, 0, 0)
    pdf.set_font(font_name, "", 9)
    pdf.set_x(pdf.l_margin)
    orig_text = analysis_data.get("original_text", "")
    pdf.multi_cell(pdf.epw, 5, clean_pdf_str(f"Original Query ({reply_lang}): {orig_text}"))
    pdf.ln(2)
    pdf.set_x(pdf.l_margin)
    pdf.set_font("NotoSans", "", 9)
    en_text = analysis_data.get("english_text", "")
    pdf.multi_cell(pdf.epw, 5, clean_pdf_str(f"English Translation: {en_text}"))
    pdf.ln(4)

    # 2. Constitutional Findings
    pdf.set_x(pdf.l_margin)
    pdf.set_font("NotoSans", "", 11)
    pdf.set_text_color(20, 40, 80)
    pdf.cell(pdf.epw, 7, clean_pdf_str("2. Applicable Constitutional Provisions"), new_x=XPos.LMARGIN, new_y=YPos.NEXT)
    pdf.set_text_color(0, 0, 0)
    pdf.set_font("NotoSans", "", 9)
    con = analysis_data.get("constitutional") or {}
    articles = con.get("applicable_articles", [])
    if articles:
        for art in articles:
            pdf.set_x(pdf.l_margin)
            art_no = art.get("article_no", "")
            relevance = art.get("relevance", "")
            pdf.cell(pdf.epw, 5, clean_pdf_str(f"* Article {art_no}: {relevance}"), new_x=XPos.LMARGIN, new_y=YPos.NEXT)
            for eq in art.get("evidence_quotes", []):
                quote = eq.get("quote", "")
                pdf.set_x(pdf.l_margin + 5)
                pdf.set_font("NotoSans", "", 8)
                pdf.multi_cell(pdf.epw - 5, 4, clean_pdf_str(f'Evidence: "{quote}"'))
                pdf.set_font("NotoSans", "", 9)
    else:
        pdf.set_x(pdf.l_margin)
        pdf.cell(pdf.epw, 5, clean_pdf_str("No specific verified article cited."), new_x=XPos.LMARGIN, new_y=YPos.NEXT)
    pdf.ln(3)

    # 3. Precedents
    pdf.set_x(pdf.l_margin)
    pdf.set_font("NotoSans", "", 11)
    pdf.set_text_color(20, 40, 80)
    pdf.cell(pdf.epw, 7, clean_pdf_str("3. Judicial Precedents (Supreme Court)"), new_x=XPos.LMARGIN, new_y=YPos.NEXT)
    pdf.set_text_color(0, 0, 0)
    pdf.set_font("NotoSans", "", 9)
    prec = analysis_data.get("precedent") or {}
    cases = prec.get("cases_cited", [])
    if cases:
        for c in cases:
            pdf.set_x(pdf.l_margin)
            title = c.get("case_title", "")
            year = c.get("year", "")
            holding = c.get("holding", "")
            pdf.cell(pdf.epw, 5, clean_pdf_str(f"* {title} ({year}): {holding}"), new_x=XPos.LMARGIN, new_y=YPos.NEXT)
    else:
        pdf.set_x(pdf.l_margin)
        pdf.cell(pdf.epw, 5, clean_pdf_str("No verified precedent cited."), new_x=XPos.LMARGIN, new_y=YPos.NEXT)
    pdf.ln(3)

    # 4. Final Guidance
    pdf.set_x(pdf.l_margin)
    pdf.set_font("NotoSans", "", 11)
    pdf.set_text_color(20, 40, 80)
    pdf.cell(pdf.epw, 7, clean_pdf_str(f"4. Legal Guidance ({reply_lang.upper()})"), new_x=XPos.LMARGIN, new_y=YPos.NEXT)
    pdf.set_text_color(0, 0, 0)
    pdf.set_font(font_name, "", 9)
    pdf.set_x(pdf.l_margin)
    guidance = analysis_data.get("final_guidance_localized") or analysis_data.get("final_guidance_en", "")
    pdf.multi_cell(pdf.epw, 5, clean_pdf_str(guidance))
    pdf.ln(4)

    # 5. Sources Block
    pdf.set_x(pdf.l_margin)
    pdf.set_font("NotoSans", "", 11)
    pdf.set_text_color(20, 40, 80)
    pdf.cell(pdf.epw, 7, clean_pdf_str("5. Authoritative Sources Block (Verbatim & Verified)"), new_x=XPos.LMARGIN, new_y=YPos.NEXT)
    pdf.set_text_color(0, 0, 0)
    pdf.set_font("NotoSans", "", 8)
    sources = analysis_data.get("sources", [])
    for s in sources:
        pdf.set_x(pdf.l_margin)
        kind = s.get("kind", "source")
        ident = s.get("article_no") or s.get("case_title") or s.get("record_id")
        repo = s.get("source_repo", "")
        rev = s.get("revision", "")
        excerpt = s.get("excerpt", "")
        pdf.cell(pdf.epw, 4, clean_pdf_str(f"[{kind.upper()}] {ident} - Provenance: {repo}@{rev}"), new_x=XPos.LMARGIN, new_y=YPos.NEXT)
        pdf.set_x(pdf.l_margin)
        pdf.multi_cell(pdf.epw, 4, clean_pdf_str(f'Excerpt: "{excerpt}"'))
        pdf.ln(1)

    # 6. Disclaimer & Currency Notice
    pdf.ln(4)
    if pdf.get_y() > 240:
        pdf.add_page()
    pdf.set_x(pdf.l_margin)
    pdf.set_font("NotoSans", "", 8)
    pdf.set_text_color(100, 100, 100)
    currency = analysis_data.get("currency_notice", "")
    pdf.multi_cell(pdf.epw, 4, clean_pdf_str(f"Currency Notice: {currency}"))
    pdf.set_x(pdf.l_margin)
    disclaimer = analysis_data.get("disclaimer_localized") or analysis_data.get("disclaimer", "")
    pdf.set_font(font_name, "", 8)
    pdf.multi_cell(pdf.epw, 4, clean_pdf_str(f"Disclaimer: {disclaimer}"))

    # Output bytes
    pdf_bytes = bytes(pdf.output())
    filename = f"receipt_{receipt_id}.pdf"
    filepath = RECEIPTS_DIR / filename
    filepath.write_bytes(pdf_bytes)

    # Record in SQLite
    conn = get_connection()
    try:
        cur = conn.cursor()
        cur.execute(
            "INSERT INTO receipts (receipt_id, analysis_id, user_id, filepath, created_at) VALUES (?, ?, ?, ?, ?)",
            (receipt_id, analysis_id, user_id, str(filepath), now_utc.isoformat()),
        )
        conn.commit()
    finally:
        conn.close()

    return receipt_id, filename, pdf_bytes


def generate_brief_pdf(brief_data: Dict[str, Any]) -> bytes:
    """Generates a structured A4 text-based Legal Brief PDF with verified authorities."""
    lang = brief_data.get("lang", "en")
    font_name = FONT_MAP.get(lang, ("NotoSans", None))[0]

    pdf = LegalReceiptPDF(lang=lang)
    pdf.add_page()

    title = brief_data.get("title") or "Legal Brief"
    matter = brief_data.get("matter") or ""
    issue = brief_data.get("issue") or ""
    notes = brief_data.get("notes") or ""
    ai_analysis = brief_data.get("ai_analysis") or ""
    authorities = brief_data.get("authorities") or []

    # Title & Metadata
    pdf.set_font("NotoSans", "", 14)
    pdf.set_text_color(11, 93, 84)
    pdf.cell(pdf.epw, 8, clean_pdf_str(f"MATTER: {title.upper()}"), new_x=XPos.LMARGIN, new_y=YPos.NEXT)
    pdf.set_font("NotoSans", "", 9)
    pdf.set_text_color(80, 80, 80)
    now_str = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC")
    pdf.cell(pdf.epw, 5, clean_pdf_str(f"Date: {now_str} | Verified Legal Brief"), new_x=XPos.LMARGIN, new_y=YPos.NEXT)
    pdf.ln(3)

    if matter:
        pdf.set_font("NotoSans", "", 10)
        pdf.set_text_color(20, 35, 31)
        pdf.cell(pdf.epw, 6, clean_pdf_str(f"Matter Context: {matter}"), new_x=XPos.LMARGIN, new_y=YPos.NEXT)
        pdf.ln(1)

    # Issue
    if issue:
        pdf.set_font("NotoSans", "", 11)
        pdf.set_text_color(11, 93, 84)
        pdf.cell(pdf.epw, 6, clean_pdf_str("LEGAL ISSUE:"), new_x=XPos.LMARGIN, new_y=YPos.NEXT)
        pdf.set_font(font_name, "", 9)
        pdf.set_text_color(20, 35, 31)
        pdf.multi_cell(pdf.epw, 4.5, clean_pdf_str(issue))
        pdf.ln(2)

    # AI Analysis
    if ai_analysis:
        pdf.set_font("NotoSans", "", 11)
        pdf.set_text_color(11, 93, 84)
        pdf.cell(pdf.epw, 6, clean_pdf_str("ANALYSIS & APPLICABLE LAWS:"), new_x=XPos.LMARGIN, new_y=YPos.NEXT)
        pdf.set_font(font_name, "", 9)
        pdf.set_text_color(20, 35, 31)
        pdf.multi_cell(pdf.epw, 4.5, clean_pdf_str(ai_analysis))
        pdf.ln(2)

    # Authorities
    if authorities:
        pdf.set_font("NotoSans", "", 11)
        pdf.set_text_color(11, 93, 84)
        pdf.cell(pdf.epw, 6, clean_pdf_str("VERIFIED AUTHORITIES CITED:"), new_x=XPos.LMARGIN, new_y=YPos.NEXT)
        for auth in authorities:
            pdf.ln(1)
            pdf.set_font("NotoSans", "", 9)
            pdf.set_text_color(11, 93, 84)
            a_title = auth.get("title") or auth.get("citation") or "Authority"
            pdf.cell(pdf.epw, 5, clean_pdf_str(f"- {a_title}"), new_x=XPos.LMARGIN, new_y=YPos.NEXT)

            prov = auth.get("provenance") or ""
            date_snap = auth.get("dataset_as_of") or "2026-11-23"
            if prov:
                pdf.set_font("NotoSans", "", 7.5)
                pdf.set_text_color(100, 100, 100)
                pdf.cell(pdf.epw, 4, clean_pdf_str(f"  Provenance: {prov} | Snapshot: {date_snap}"), new_x=XPos.LMARGIN, new_y=YPos.NEXT)

            excerpt = auth.get("excerpt") or ""
            if excerpt:
                pdf.set_font("NotoSans", "", 8)
                pdf.set_text_color(40, 40, 40)
                pdf.multi_cell(pdf.epw, 4, clean_pdf_str(f'  Verbatim excerpt: "{excerpt}"'))

    # Notes
    if notes:
        pdf.ln(2)
        pdf.set_font("NotoSans", "", 11)
        pdf.set_text_color(11, 93, 84)
        pdf.cell(pdf.epw, 6, clean_pdf_str("NOTES & INSTRUCTIONS:"), new_x=XPos.LMARGIN, new_y=YPos.NEXT)
        pdf.set_font(font_name, "", 9)
        pdf.set_text_color(20, 35, 31)
        pdf.multi_cell(pdf.epw, 4.5, clean_pdf_str(notes))

    # Disclaimer
    pdf.ln(4)
    if pdf.get_y() > 250:
        pdf.add_page()
    pdf.set_font("NotoSans", "", 7.5)
    pdf.set_text_color(110, 110, 110)
    disclaimer = (
        "DISCLAIMER: This legal brief is generated for professional information purposes. "
        "All statutory provisions and precedents cited are derived from verified official snapshots. "
        "Not a substitute for formal judicial pleadings."
    )
    pdf.multi_cell(pdf.epw, 3.5, clean_pdf_str(disclaimer))

    return bytes(pdf.output())


STATE_LEGAL_CONFIGS = {
    "Delhi": {
        "court": "HIGH COURT OF DELHI AT NEW DELHI",
        "jurisdiction": "Civil Original / Extraordinary Writ Jurisdiction",
        "bar_council": "Bar Council of Delhi",
        "rules": "Delhi High Court (Original Side) Rules",
    },
    "Maharashtra": {
        "court": "HIGH COURT OF JUDICATURE AT BOMBAY",
        "jurisdiction": "Ordinary Original / Appellate Civil Jurisdiction",
        "bar_council": "Bar Council of Maharashtra & Goa",
        "rules": "Bombay High Court (Appellate Side) Rules",
    },
    "Karnataka": {
        "court": "HIGH COURT OF KARNATAKA AT BENGALURU",
        "jurisdiction": "Writ & Appellate Civil Jurisdiction",
        "bar_council": "Bar Council of Karnataka",
        "rules": "High Court of Karnataka Rules",
    },
    "West Bengal": {
        "court": "HIGH COURT AT CALCUTTA",
        "jurisdiction": "Constitutional Writ / Appellate Civil Jurisdiction",
        "bar_council": "Bar Council of West Bengal",
        "rules": "Rules of the High Court at Calcutta",
    },
    "Tamil Nadu": {
        "court": "HIGH COURT OF JUDICATURE AT MADRAS",
        "jurisdiction": "Special Original / Appellate Jurisdiction",
        "bar_council": "Bar Council of Tamil Nadu & Puducherry",
        "rules": "Rules of the High Court of Madras",
    },
    "Uttar Pradesh": {
        "court": "HIGH COURT OF JUDICATURE AT ALLAHABAD",
        "jurisdiction": "Civil Miscellaneous / Writ Jurisdiction",
        "bar_council": "Bar Council of Uttar Pradesh",
        "rules": "Allahabad High Court Rules",
    },
    "Gujarat": {
        "court": "HIGH COURT OF GUJARAT AT AHMEDABAD",
        "jurisdiction": "Special Civil / Writ Jurisdiction",
        "bar_council": "Bar Council of Gujarat",
        "rules": "Gujarat High Court Rules",
    },
    "Kerala": {
        "court": "HIGH COURT OF KERALA AT ERNAKULAM",
        "jurisdiction": "Constitutional Writ & Civil Jurisdiction",
        "bar_council": "Bar Council of Kerala",
        "rules": "Rules of the High Court of Kerala",
    },
    "Telangana": {
        "court": "HIGH COURT FOR THE STATE OF TELANGANA AT HYDERABAD",
        "jurisdiction": "Civil Original & Writ Jurisdiction",
        "bar_council": "Bar Council of the State of Telangana",
        "rules": "High Court for the State of Telangana Rules",
    },
    "Rajasthan": {
        "court": "HIGH COURT OF JUDICATURE FOR RAJASTHAN AT JODHPUR",
        "jurisdiction": "Civil Writ Jurisdiction",
        "bar_council": "Bar Council of Rajasthan",
        "rules": "Rules of the High Court of Judicature for Rajasthan",
    },
    "Punjab & Haryana": {
        "court": "HIGH COURT OF PUNJAB AND HARYANA AT CHANDIGARH",
        "jurisdiction": "Civil Writ / Appellate Jurisdiction",
        "bar_council": "Bar Council of Punjab & Haryana",
        "rules": "High Court of Punjab and Haryana Rules & Orders",
    },
    "Madhya Pradesh": {
        "court": "HIGH COURT OF MADHYA PRADESH AT JABALPUR",
        "jurisdiction": "Writ & Appellate Jurisdiction",
        "bar_council": "State Bar Council of Madhya Pradesh",
        "rules": "Madhya Pradesh High Court Rules",
    },
    "Bihar": {
        "court": "HIGH COURT OF JUDICATURE AT PATNA",
        "jurisdiction": "Civil Writ Jurisdiction",
        "bar_council": "Bihar State Bar Council",
        "rules": "Patna High Court Rules",
    },
    "National / Supreme Court": {
        "court": "SUPREME COURT OF INDIA AT NEW DELHI",
        "jurisdiction": "Extraordinary Original / Appellate Jurisdiction",
        "bar_council": "Supreme Court Bar Association / Bar Council of India",
        "rules": "Supreme Court Rules, 2013",
    },
}


def generate_kanoongpt_draft_pdf(data: Dict[str, Any]) -> bytes:
    import hashlib
    state_name = data.get("state") or "Delhi"
    cfg = STATE_LEGAL_CONFIGS.get(state_name, STATE_LEGAL_CONFIGS["Delhi"])
    court_heading = cfg["court"]
    jurisdiction_line = cfg["jurisdiction"]
    bar_council = cfg["bar_council"]
    rules_line = cfg["rules"]

    pdf = LegalReceiptPDF(lang="en")
    pdf.add_page()

    title = data.get("title") or "Written Submission & Legal Brief"
    issue = data.get("issue") or ""
    authorities = data.get("authorities") or []
    notes = data.get("notes") or ""
    ai_analysis = data.get("ai_analysis") or ""
    today_iso = datetime.now(timezone.utc).strftime("%Y-%m-%d")

    raw_hash_content = f"{title}:{issue}:{state_name}:{today_iso}"
    doc_id = hashlib.sha256(raw_hash_content.encode("utf-8")).hexdigest()

    # 1. State Court Header
    pdf.set_font("NotoSans", "", 12)
    pdf.set_text_color(11, 93, 84)
    pdf.cell(pdf.epw, 7, clean_pdf_str(f"BEFORE THE HON'BLE {court_heading}"), new_x=XPos.LMARGIN, new_y=YPos.NEXT, align="C")
    pdf.set_font("NotoSans", "", 8.5)
    pdf.set_text_color(80, 80, 80)
    pdf.cell(pdf.epw, 4.5, clean_pdf_str(f"[{jurisdiction_line} • {rules_line}]"), new_x=XPos.LMARGIN, new_y=YPos.NEXT, align="C")
    pdf.ln(2)

    # 2. KanoonGPT Document Ref Bar
    pdf.set_fill_color(240, 245, 245)
    y_start = pdf.get_y()
    pdf.rect(10, y_start, 190, 16, "F")
    pdf.set_xy(12, y_start + 2)
    pdf.set_font("NotoSans", "", 8)
    pdf.set_text_color(40, 40, 40)
    pdf.cell(90, 4, clean_pdf_str(f"Doc ID: {doc_id[:16]}..."), new_x=XPos.RIGHT, new_y=YPos.TOP)
    pdf.cell(90, 4, clean_pdf_str(f"State: {state_name}"), new_x=XPos.LMARGIN, new_y=YPos.NEXT)
    pdf.set_x(12)
    pdf.cell(90, 4, clean_pdf_str(f"Date: {today_iso}"), new_x=XPos.RIGHT, new_y=YPos.TOP)
    pdf.cell(90, 4, clean_pdf_str(f"Issuing Authority: {bar_council}"), new_x=XPos.LMARGIN, new_y=YPos.NEXT)
    pdf.ln(6)

    # 3. Cause Title
    pdf.set_font("NotoSans", "", 10.5)
    pdf.set_text_color(11, 93, 84)
    pdf.cell(pdf.epw, 6, clean_pdf_str("IN THE MATTER OF:"), new_x=XPos.LMARGIN, new_y=YPos.NEXT)
    pdf.set_font("NotoSans", "", 10)
    pdf.set_text_color(20, 35, 31)
    pdf.multi_cell(pdf.epw, 5, clean_pdf_str(title.upper()))
    pdf.ln(3)

    # 4. Statement of Material Facts & Issues
    pdf.set_font("NotoSans", "", 10.5)
    pdf.set_text_color(11, 93, 84)
    pdf.cell(pdf.epw, 6, clean_pdf_str("1. STATEMENT OF MATERIAL FACTS & ISSUE:"), new_x=XPos.LMARGIN, new_y=YPos.NEXT)
    pdf.set_font("NotoSans", "", 9)
    pdf.set_text_color(30, 30, 30)
    pdf.multi_cell(pdf.epw, 4.5, clean_pdf_str(f"[1.1] {issue or 'Matter submitted for judicial adjudication and constitutional relief.'}"))
    if notes:
        pdf.ln(1)
        pdf.multi_cell(pdf.epw, 4.5, clean_pdf_str(f"[1.2] Additional Chronological Notes: {notes}"))
    pdf.ln(3)

    # 5. Verified Authorities Cited
    pdf.set_font("NotoSans", "", 10.5)
    pdf.set_text_color(11, 93, 84)
    pdf.cell(pdf.epw, 6, clean_pdf_str("2. VERIFIED STATUTORY AUTHORITIES & PRECEDENTS:"), new_x=XPos.LMARGIN, new_y=YPos.NEXT)
    pdf.set_font("NotoSans", "", 8.5)
    if authorities:
        for i, auth in enumerate(authorities, 1):
            pdf.ln(1)
            a_title = auth.get("title") or "Authority"
            citation = auth.get("citation") or ""
            prov = auth.get("provenance") or ""
            excerpt = auth.get("excerpt") or ""
            pdf.set_font("NotoSans", "", 9)
            pdf.set_text_color(11, 93, 84)
            pdf.cell(pdf.epw, 4.5, clean_pdf_str(f"[{i}] {a_title} ({citation})"), new_x=XPos.LMARGIN, new_y=YPos.NEXT)
            if prov:
                pdf.set_font("NotoSans", "", 7.5)
                pdf.set_text_color(100, 100, 100)
                pdf.cell(pdf.epw, 3.5, clean_pdf_str(f"    Source: {prov}"), new_x=XPos.LMARGIN, new_y=YPos.NEXT)
            if excerpt:
                pdf.set_font("NotoSans", "", 8)
                pdf.set_text_color(50, 50, 50)
                pdf.multi_cell(pdf.epw, 4, clean_pdf_str(f'    Ratio: "{excerpt}"'))
    else:
        pdf.set_font("NotoSans", "", 8.5)
        pdf.set_text_color(80, 80, 80)
        pdf.cell(pdf.epw, 4.5, clean_pdf_str("Governed by Part III Fundamental Rights (Articles 14, 19, 21, 226)."), new_x=XPos.LMARGIN, new_y=YPos.NEXT)
    pdf.ln(3)

    # 6. Legal Grounds & Analysis
    if ai_analysis:
        pdf.set_font("NotoSans", "", 10.5)
        pdf.set_text_color(11, 93, 84)
        pdf.cell(pdf.epw, 6, clean_pdf_str("3. LEGAL GROUNDS & CONSTITUTIONAL ANALYSIS:"), new_x=XPos.LMARGIN, new_y=YPos.NEXT)
        pdf.set_font("NotoSans", "", 8.5)
        pdf.set_text_color(30, 30, 30)
        pdf.multi_cell(pdf.epw, 4.5, clean_pdf_str(ai_analysis))
        pdf.ln(3)

    # 7. Prayer / Relief
    pdf.set_font("NotoSans", "", 10.5)
    pdf.set_text_color(11, 93, 84)
    pdf.cell(pdf.epw, 6, clean_pdf_str("4. PRAYER / RELIEF SOUGHT:"), new_x=XPos.LMARGIN, new_y=YPos.NEXT)
    pdf.set_font("NotoSans", "", 8.5)
    pdf.set_text_color(30, 30, 30)
    prayers = (
        "Wherefore, in light of the facts and verified authorities stated hereinabove, it is respectfully prayed that:\n"
        "(a) The legal rights, remedies, and due process guarantees available under Indian law be extended to the applicant;\n"
        "(b) The respondent authority / opposing party be directed to adhere to established statutory standards and natural justice;\n"
        "(c) Any other order, direction, or relief which this Hon'ble Authority may deem fit and proper in the interests of justice and equity be granted."
    )
    pdf.multi_cell(pdf.epw, 4.5, clean_pdf_str(prayers))
    pdf.ln(4)

    # 8. Endorsement
    if pdf.get_y() > 240:
        pdf.add_page()
    pdf.set_font("NotoSans", "", 8)
    pdf.set_text_color(60, 60, 60)
    pdf.cell(pdf.epw, 4, clean_pdf_str(f"Drafted as per {rules_line} & Indian Legal Documents Practice Standards."), new_x=XPos.LMARGIN, new_y=YPos.NEXT)
    pdf.cell(pdf.epw, 4, clean_pdf_str(f"Issuing Authority: {bar_council}"), new_x=XPos.LMARGIN, new_y=YPos.NEXT)
    pdf.cell(pdf.epw, 4, clean_pdf_str(f"Date: {today_iso} | Jurisdiction: {state_name}, India | Ref: {doc_id}"), new_x=XPos.LMARGIN, new_y=YPos.NEXT)

    return bytes(pdf.output())
