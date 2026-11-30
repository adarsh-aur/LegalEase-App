import json
import pytest
from fastapi.testclient import TestClient
from unittest.mock import patch

from app.main import app
from app.lang.detect import detect_script
from app.verify.records import (
    init_db,
    insert_constitution_record,
    insert_case_record,
)

client = TestClient(app)


@pytest.fixture(autouse=True)
def setup_db():
    init_db()
    insert_constitution_record(
        record_id="con_art_21_g",
        article_no="21",
        title="Protection of life and personal liberty",
        part="III",
        text="No person shall be deprived of his life or personal liberty except according to procedure established by law.",
        source_repo="nisaar/Constitution_Of_India_Instruction_Set",
        revision="90ee0e0ab7ed6190d671d2279ab26301e4755bab",
        row_ref="core_21_g",
        citable=True,
    )


# 1. Bug 1: Reply language must match input language in text and voice
def test_bug01_reply_language_match():
    test_cases = [
        ("मेरा मकान मालिक मेरी सुरक्षा जमा राशि वापस नहीं कर रहा है", "hi", "Devanagari"),
        ("माझा घरमालक माझी डिपॉझिट परत करत नाही", "mr", "Devanagari"),
        ("আমার বাড়িওয়ালা আমার নিরাপত্তা আমানত ফেরত দিচ্ছে না", "bn", "Bengali"),
        ("ನನ್ನ ಭೂಮಾಲೀಕರು ನನ್ನ ಭದ್ರತಾ ಠೇವಣಿಯನ್ನು ಹಿಂತಿರುಗಿಸುತ್ತಿಲ್ಲ", "kn", "Kannada"),
        ("എന്റെ ഭൂവുടമ എന്റെ സെക്യൂരിറ്റി ഡെപ്പോസിറ്റ് തിരികെ നൽകുന്നില്ല", "ml", "Malayalam"),
        ("My landlord is refusing to return my security deposit", "en", "Latin"),
    ]

    for user_text, expected_lang, expected_script in test_cases:
        res = client.post("/analyze-issue", json={
            "text": user_text,
            "input_lang": "auto",
            "output_lang": "same",
            "user_id": "test_user_bug1",
        })
        assert res.status_code == 200, f"Failed for {expected_lang}: {res.text}"
        data = res.json()
        assert data["reply_lang"] == expected_lang, f"Expected {expected_lang}, got {data['reply_lang']}"
        localized = data.get("final_guidance_localized") or ""
        assert len(localized) > 0, f"Empty localized guidance for {expected_lang}"

        # Unicode script check: localized text must be in native script (unless en)
        if expected_script != "Latin":
            script = detect_script(localized)
            assert script == expected_script, f"Expected script {expected_script} for {expected_lang}, got {script}. Text: {localized[:80]}"


# 2. Bug 7 & 11: Voice resolution by reply language
def test_bug07_indic_voice_resolution():
    # Calling TTS with Hindi text and an English voice must raise VOICE_LANG_MISMATCH
    res_mismatch = client.post("/tts", json={
        "text": "नमस्ते यह कानूनी जानकारी है",
        "lang": "hi",
        "voice_id": "groq-troy",
    })
    assert res_mismatch.status_code == 422
    assert "VOICE_LANG_MISMATCH" in res_mismatch.text

    # TTS for English works with English voice
    res_en = client.post("/tts", json={
        "text": "This is verified legal information.",
        "lang": "en",
        "voice_id": "groq-troy",
    })
    assert res_en.status_code == 200
    assert res_en.json()["lang"] == "en"


# 3. Bug 10: Voice picker preview audio
def test_bug10_voice_samples():
    res = client.get("/voices/groq-troy/sample")
    assert res.status_code == 200
    assert res.headers["content-type"] == "audio/wav"
    assert len(res.content) > 1000
    # Must start with RIFF WAV header
    assert res.content[:4] == b"RIFF"


# 4. Bug 5: Structured A4 Brief PDF generation
def test_bug05_brief_pdf():
    payload = {
        "title": "Tenancy Deposit Recovery Brief",
        "matter": "Residential Tenancy Dispute",
        "issue": "Landlord arbitrarily withholding 50,000 INR security deposit without itemized repair bill.",
        "notes": "Client has original lease agreement, bank transfer receipts, and move-out inspection video.",
        "ai_analysis": "Under Transfer of Property Act 1882 and Consumer Protection Act 2019, arbitrary withholding of security deposit is an unfair trade practice. Citizen has the right to issue a formal legal notice.",
        "authorities": [
            {
                "kind": "article",
                "title": "Article 21 — Protection of life and personal liberty",
                "citation": "Constitution of India, Article 21",
                "provenance": "nisaar/Constitution_Of_India_Instruction_Set@90ee0e0",
                "excerpt": "No person shall be deprived of his life or personal liberty except according to procedure established by law.",
            }
        ],
        "lang": "en",
    }
    res = client.post("/brief/pdf", json=payload)
    assert res.status_code == 200
    assert res.headers["content-type"] == "application/pdf"
    assert res.content.startswith(b"%PDF-")


# 5. Bug 9: Receipt download
def test_bug09_receipt_download():
    # Create analysis first
    an_res = client.post("/analyze-issue", json={
        "text": "My landlord took my deposit",
        "user_id": "u_receipt_test",
    })
    assert an_res.status_code == 200
    an_id = an_res.json()["analysis_id"]

    # Generate receipt
    rc_res = client.post("/receipt", json={"analysis_id": an_id})
    assert rc_res.status_code == 201
    rc_id = rc_res.json()["receipt_id"]

    # Download receipt
    dl_res = client.get(f"/receipt/{rc_id}/download")
    assert dl_res.status_code == 200
    assert dl_res.headers["content-type"] == "application/pdf"
    assert dl_res.content.startswith(b"%PDF-")


# 6. Phase 2: Multi-turn Conversational Assistant
def test_phase2_conversational_turn():
    # Turn 1: Citizen states initial problem
    turn1 = client.post("/chat/turn", json={
        "session_id": "sess_test_123",
        "user_id": "u_chat_user",
        "message": "My landlord is not returning my deposit of 50000 rupees",
        "lang": "en",
    })
    assert turn1.status_code == 200
    t1_data = turn1.json()
    assert "empathy_line" in t1_data
    assert "key_point" in t1_data
    assert "ways_forward" in t1_data
    assert len(t1_data["ways_forward"]) >= 2
    assert "quick_replies" in t1_data
    assert "spoken_summary" in t1_data
    assert t1_data["spoken_sentence_count"] <= 3

    # Turn 2: Citizen answers clarifying question / follow-up
    turn2 = client.post("/chat/turn", json={
        "session_id": "sess_test_123",
        "user_id": "u_chat_user",
        "message": "Yes I have the rent agreement and bank transfer receipts",
        "lang": "en",
    })
    assert turn2.status_code == 200
    t2_data = turn2.json()
    assert t2_data["session_id"] == "sess_test_123"
    # Session must remember facts from Turn 1 (e.g. deposit, 50000)
    assert any("50000" in str(f) or "deposit" in str(f).lower() for f in t2_data.get("remembered_facts", []))
