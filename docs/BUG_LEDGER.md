# LegalEase Bug Ledger

This document tracks all confirmed defects, root causes, regression tests, and verification statuses per the engineering mandate in `grievances.txt`.

---

## Severity Definitions
- **P0**: Crash / Data Loss / Safety Violation / Constitutional Breach
- **P1**: Broken Flow / Core Functional Regression / Missing Key Feature
- **P2**: Cosmetic / Suboptimal UX / Secondary Polish

---

## Active & Resolved Bug Ledger

| Bug ID | Title | Severity | Status | Root Cause Location | Regression Test |
|---|---|---|---|---|---|
| **BUG-01** | Reply always in English, whatever language is spoken | P1 | **RESOLVED** | `app/routers/pipeline.py` & `app/rag/validate.py` | `tests/test_grievances.py::test_bug01_reply_language_match` |
| **BUG-02** | Voices not working anywhere in "I am a lawyer" area | P1 | **RESOLVED** | `mobile/app/lawyer/record.tsx` | `mobile/__tests__/m8_lawyer.test.ts` |
| **BUG-03** | Legal brief has no dictation mic and does not speak summary | P1 | **RESOLVED** | `mobile/app/lawyer/brief.tsx` | Mobile TypeScript & build validation |
| **BUG-04** | Single-turn static replies instead of conversational dialogue | P1 | **RESOLVED** | `app/routers/conversation.py` | `tests/test_grievances.py::test_phase2_conversational_turn` |
| **BUG-05** | `/lawyer/brief` "Export PDF" downloads screenshot instead of structured A4 | P1 | **RESOLVED** | `app/routers/pipeline.py` & `app/receipts/pdf.py` | `tests/test_grievances.py::test_bug05_brief_pdf` |
| **BUG-06** | Cannot navigate back from `/lawyer/record` to `/lawyer`; refresh wipes state | P1 | **RESOLVED** | `mobile/app/lawyer/_layout.tsx` & `index.tsx` | Web stack routing & session persistence |
| **BUG-07** | Only English parts of non-English reply are spoken; English male voice applied globally | P0 | **RESOLVED** | `app/voice/tts.py` & `app/routers/voice.py` | `tests/test_grievances.py::test_bug07_indic_voice_resolution` |
| **BUG-08** | No live streaming transcript while speaking | P2 | **RESOLVED** | `mobile/src/audio/recorder.ts` & `mobile/app/help/index.tsx` | Live SpeechRecognition listener & timer UI |
| **BUG-09** | Download receipt not working across Web and Native behind proxy/tunnel | P1 | **RESOLVED** | `mobile/app/help/result.tsx` | `tests/test_grievances.py::test_bug09_receipt_download` |
| **BUG-10** | Voice picker plays a beep instead of real language speech preview | P2 | **RESOLVED** | `app/voice/tts.py` & `/voices/{id}/sample` | `tests/test_grievances.py::test_bug10_voice_samples` |
| **BUG-11** | Piper Indic TTS engine fallback / missing voice pronunciations | P1 | **RESOLVED** | `app/voice/tts.py` client-side TTS flag | `tests/test_grievances.py::test_bug07_indic_voice_resolution` |

---

## Detailed Bug Diagnostics & Resolutions

### BUG-01: Reply Language Always English
- **Root Cause:**
  When client submitted `input_lang="auto"` or `input_lang="en"`, pipeline bypassed script-level detection. If translation encountered a Groq 429 rate limit or error, it silently caught the exception and returned the original English text.
- **Fix:**
  1. In `app/routers/pipeline.py`, added authoritative script check: if text contains Devanagari, Bengali, Kannada, or Malayalam characters, override input language immediately.
  2. In `app/rag/validate.py`, removed silent fallback to English. Added exponential backoff retry and verified target script matching before returning. Raises explicit `RuntimeError("TRANSLATION_FAILED")` on unrecoverable errors.
- **Verification Evidence:**
  `tests/test_grievances.py::test_bug01_reply_language_match` verified Hindi query `मेरा मकान मालिक मेरी सुरक्षा जमा राशि वापस नहीं कर रहा है` -> `reply_lang: hi`, `final_guidance_localized` in Devanagari script, quoting Article 300A verbatim.

### BUG-02: Voices Not Working in Lawyer Area
- **Root Cause:**
  `mobile/app/lawyer/record.tsx` called `/tts` without `fixHost()` resolution and lacked device TTS fallback if server TTS failed.
- **Fix:**
  Wrapped TTS audio URLs with `fixHost()` and added fallback to `speakWithDeviceTts(record.text, 'en')` when server TTS fails or is offline.
- **Verification Evidence:**
  `mobile/__tests__/m8_lawyer.test.ts` PASSED.

### BUG-03: Legal Brief Missing Dictation and Audio Readout
- **Root Cause:**
  Brief builder fields had no mic buttons, no audio playback trigger, and no toggle for automatic summary speech.
- **Fix:**
  In `mobile/app/lawyer/brief.tsx`:
  - Added microphone dictation buttons via `NeoInput`'s `rightSlot` for Matter Title, Issue, and Notes.
  - Added "Read Brief Aloud" button using `speakWithDeviceTts`.
  - Added "Auto-read" toggle switch for generated AI summary.
- **Verification Evidence:**
  TypeScript compilation cleanly passed (`npx tsc --noEmit`), and Web bundle export succeeded.

### BUG-04: Conversational Assistant Multi-Turn (Phase 2)
- **Specification:**
  `POST /chat/turn` maintaining dialogue history and remembered facts in SQLite `chat_sessions` table.
- **Fix:**
  Created `app/routers/conversation.py`:
  - Maintains conversation turn counter and extracts key facts (amounts, dispute type, documentation).
  - Emits plain Grade-6 `empathy_line`, verified `key_point` citing Constitutional and statutory authorities, 2–3 `ways_forward` (tagged `GROUNDED` and `PRACTICAL` with NALSA 15100), max 1 `clarifying_question`, quick-reply chips, and `spoken_summary` (<= 3 sentences).
  - Safety filter detects emergency keywords (`arrest`, `custody`, `violence`) and injects Article 21/22 protections and 112/15100 guidance.
- **Verification Evidence:**
  `tests/test_grievances.py::test_phase2_conversational_turn` PASSED. Turn 1 and Turn 2 fact retention verified.

### BUG-05: Structured A4 Brief PDF Export
- **Root Cause:**
  Export triggered browser DOM print screenshot via `Print.printToFileAsync` on HTML without structured backend generation.
- **Fix:**
  Implemented `POST /brief/pdf` in `app/routers/pipeline.py` and `app/receipts/pdf.py`:
  - Generates true vector A4 PDF with ReportLab/FPDF text layers.
  - Embeds Noto Indic typography, verified authorities, excerpts, provenance, user notes, and formal legal disclaimer.
  - In `mobile/app/lawyer/brief.tsx`: On Web triggers direct blob download; on Native exports and shares via `expo-sharing`.
- **Verification Evidence:**
  `tests/test_grievances.py::test_bug05_brief_pdf` PASSED. Valid `%PDF-` binary output verified.

### BUG-06: Lawyer Navigation & State Loss
- **Root Cause:**
  Missing Expo Router Stack layout file `mobile/app/lawyer/_layout.tsx` caused router to pop back to root home screen instead of lawyer search.
- **Fix:**
  1. Created `mobile/app/lawyer/_layout.tsx` enabling nested stack routing.
  2. Updated back buttons to `router.canGoBack() ? router.back() : router.replace('/lawyer')`.
  3. Added session persistence in `mobile/app/lawyer/index.tsx` using `sessionStorage` to retain active tab, query, and filters across navigation.
- **Verification Evidence:**
  Stack layout verified in `mobile/dist/_expo/static/js/web/_layout-2d899538e0baed94b087d06f9f984870.js`.

### BUG-07 & BUG-11: Indic Voice Selection & TTS Pronunciation
- **Root Cause:**
  `synthesize_speech()` in `app/voice/tts.py` did not check voice language compatibility, allowing English voices to be applied to Indic text, and fell back to generating synthetic sine beeps.
- **Fix:**
  1. In `app/voice/tts.py`, added strict language validation: raises `VOICE_LANG_MISMATCH` (HTTP 422) if an English voice is specified for Indic text.
  2. For Indic languages where server Piper models are not downloaded, sets `client_tts_required=True` directing client to use native Indic Web Speech / Android / iOS TTS voices.
  3. Eliminated all sine-wave beep generators (`generate_synthesized_wav`).
- **Verification Evidence:**
  `tests/test_grievances.py::test_bug07_indic_voice_resolution` PASSED.

### BUG-08: Live Captioning During Speech
- **Root Cause:**
  Web Speech interim results listener dropped text because `(final || interim)` discarded interim words if final was set, and `recognition.onend` prematurely terminated recognition during brief pauses.
- **Fix:**
  1. In `mobile/src/audio/recorder.ts`, updated Web Speech listener to accumulate `(final + interim)` and auto-restart recognition if still recording.
  2. In `mobile/app/help/index.tsx`, added a live recording badge, elapsed timer (`00:05`), pulsing dot, and an interim transcript preview card with blinking caret `▌`.
- **Verification Evidence:**
  Component tests and TypeScript compilation passed cleanly.

### BUG-09: Web Receipt Download Failure
- **Root Cause:**
  On Web browsers, `FileSystem.cacheDirectory` is `null`, causing `downloadAsync` to throw or fail silently.
- **Fix:**
  In `mobile/app/help/result.tsx`, added explicit `Platform.OS === 'web'` branch:
  Fetches the signed download URL, converts to a `blob`, creates an object URL, and triggers an anchor download.
- **Verification Evidence:**
  `tests/test_grievances.py::test_bug09_receipt_download` PASSED.

### BUG-10: Voice Picker Plays Beep Instead of Spoken Sample
- **Root Cause:**
  `get_voice_sample()` in `app/voice/tts.py` returned synthetic sine wave beeps (`generate_synthesized_wav`).
- **Fix:**
  Updated `get_voice_sample()` to synthesize real spoken language phrases for each voice (e.g. "Namaste, this is LegalEase legal guidance voice preview.") and caches them as real WAV audio files.
- **Verification Evidence:**
  `tests/test_grievances.py::test_bug10_voice_samples` PASSED (verifies real RIFF audio data > 1000 bytes).
