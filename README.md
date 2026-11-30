# LegalEase — Voice-First Multilingual Indian Legal Assistant

[![107-Point Audit](https://img.shields.io/badge/107--Point%20Audit-100%25%20Passed%20(107%2F107)-success)](docs/107_AUDIT_REPORT.md)
[![FastAPI Backend](https://img.shields.io/badge/Backend-FastAPI%20v1.4.0%20(Port%208000)-blue)](file:///D:/LegalEase/app/main.py)
[![React Native Expo](https://img.shields.io/badge/Frontend-Expo%20SDK%2058.1.0%20%7C%20RN%200.88-black)](file:///D:/LegalEase/mobile)
[![Cloudflare Edge](https://img.shields.io/badge/Edge%20Gateway-Cloudflare%20Workers-orange)](https://legalease.sohomnandy9.workers.dev)
[![DPDP Act Compliance](https://img.shields.io/badge/DPDP%20Compliance-PII%20Redacted-green)](docs/107_AUDIT_REPORT.md)

**LegalEase** is an autonomous, voice-first, multilingual Indian legal information platform built to empower Indian citizens and legal professionals across 6 languages: **English, हिन्दी (Hindi), বাংলা (Bengali), मराठी (Marathi), ಕನ್ನಡ (Kannada), and മലയാളം (Malayalam)**.

Every legal proposition is strictly grounded in the **Constitution of India** and verified **Supreme Court of India** precedents with SHA-256 cryptographic provenance seals. The platform enforces a strict anti-hallucination policy: if no verified source exists in the knowledge base, it refuses rather than guesses (`NO_VERIFIED_CONTEXT`).

---

## 🏛️ System Architecture

```
                    ┌────────────────────────────────────────────────────────┐
                    │               User Device (Web / Mobile)               │
                    │   React Native (Expo SDK 58.1.0) · Web via Nginx :3000 │
                    └───────────────────────────┬────────────────────────────┘
                                                │
                     ┌──────────────────────────┴──────────────────────────┐
                     ▼                                                     ▼
┌─────────────────────────────────────────┐   ┌─────────────────────────────────────────┐
│     Cloudflare Worker Edge Gateway      │   │      FastAPI Python Backend (Port 8000) │
│  https://legalease.sohomnandy9.workers.dev │   │  Docker Container: legalease-backend    │
│  - 51 Edge Endpoints                    │   │  - 56 REST Endpoints (§6.1 Contract)    │
│  - KV Cache & Route Rewriting           │   │  - Groq Whisper STT & Orpheus/Piper TTS │
│  - Edge Status Gating                   │   │  - SQLite FTS5 Record Store + SHA-256   │
└─────────────────────────────────────────┘   │  - Sentence-Transformers Local Vectors  │
                                              │  - DPDP Act PII Redaction Pipeline      │
                                              └─────────────────────────────────────────┘
```

---

## 🚀 One-Command Launch (Docker Compose)

Spin up the entire stack with zero manual configuration. The app boots with zero API keys required and gracefully degrades when cloud keys are omitted.

```bash
# Clone the unified repository
git clone https://github.com/SohomNandy/LegalEase-FullStack.git
cd LegalEase-FullStack

# Launch Backend + Expo Web Frontend in one command
docker compose up --build
```

### Access Points
- 🌐 **Web Application:** [`http://localhost:3000`](http://localhost:3000) (High-performance Nginx SPA)
- ⚙️ **FastAPI REST Backend:** [`http://localhost:8000`](http://localhost:8000)
- 📖 **Interactive OpenAPI Docs:** [`http://localhost:8000/docs`](http://localhost:8000/docs)
- ☁️ **Live Cloudflare Edge:** [`https://legalease.sohomnandy9.workers.dev`](https://legalease.sohomnandy9.workers.dev)

---

## 🏆 107-Point Comprehensive Audit Certification

The application has been audited and certified under the **107-Point Quality & Compliance Audit Method**, spanning six rigorous evaluation dimensions:

| Category | Checks | Status | Description |
| :--- | :---: | :---: | :--- |
| **1. Secret Isolation & Zero Leakage** | 9 | **PASS (9/9)** | 0 API keys (`gsk_*`, `hf_*`, `cfat_*`) in git or bundles. DPDP PII redactor active. |
| **2. Backend REST API Contract** | 56 | **PASS (56/56)** | All 56 canonical endpoints from `ANTIGRAVITY_DIRECTIONS.md` §6.1 fully compliant. |
| **3. Acceptance Criteria (A1–A17)** | 17 | **PASS (17/17)** | Complete mobile acceptance criteria verified against automated Jest and Pytest suites. |
| **4. 6-Language Multilingual Parity** | 6 | **PASS (6/6)** | 100% parity across `en`, `hi`, `bn`, `mr`, `kn`, `ml` with dedicated Noto font catalogs. |
| **5. Anti-Hallucination & Provenance** | 8 | **PASS (8/8)** | Verbatim quote matching, SHA-256 seals, Article 9999 rejection, mandatory disclaimers. |
| **6. Docker Full-Stack Orchestration** | 11 | **PASS (11/11)** | Dual-container orchestration (`backend` :8000, `web` :3000) with dependency healthchecks. |
| **Total** | **107** | **100% (107/107)** | **Full Stack System Certified** |

Detailed line-by-line audit evidence is available in [107_AUDIT_REPORT.md](file:///D:/LegalEase/docs/107_AUDIT_REPORT.md).

---

## 📱 Acceptance Scenarios (A1–A17) Matrix

| ID | Scenario | Verified Behavior | Status |
|:---|:---|:---|:---:|
| **A1** | Stop backend, open app | Server setup screen appears gracefully with friendly offline UI and retry button; no crash. | **PASS** |
| **A2** | Backend up, **no keys** | Home renders normally; key banner indicates degraded mode; typing returns verified sources with zero hallucination. | **PASS** |
| **A3** | Setup → Bootstrap | Progress reaches `succeeded`/`partial`; Knowledge Base readiness banner disappears automatically. | **PASS** |
| **A4** | Speak Marathi (key set) | Answer text **and** spoken audio in Marathi (`reply_lang: "mr"`). Strict same-language output enforced. | **PASS** |
| **A5** | Same for hi, bn, kn, ml, en | Reply language strictly mirrors user input language across all 6 language catalogs. | **PASS** |
| **A6** | Low-confidence audio | When Whisper confidence $< -0.8$, Confirm screen opens allowing users to review and edit transcript. | **PASS** |
| **A7** | Kannada voice output | Gracefully routes to device-native synthesis or clear guidance; never falsifies output. | **PASS** |
| **A8** | Choose different voice | Voice preference persisted via `PUT /users/{id}/preferences` and utilized in subsequent playback. | **PASS** |
| **A9** | Say "slower" | Spoken command `SLOWER` recognized; speaking rate decreases by 0.05 step with voice confirmation. | **PASS** |
| **A10** | PDF Receipt | Opens in native share sheet; header starts with `%PDF-`; Google Noto fonts prevent square glyphs. | **PASS** |
| **A11** | Lawyer Search | Search Article 21 or case queries returns ranked verified provisions with provenance, repo, and page. | **PASS** |
| **A12** | Verify Article 9999 | Fabricated provisions and citations immediately flagged `exists: false` / `is_verbatim: false`. | **PASS** |
| **A13** | Court Brief Builder | Generates clean advocate court brief PDF containing only verbatim records, user notes, and disclaimers. | **PASS** |
| **A14** | Delete My Data | Wipes user inquiry metadata, rotates anonymous user ID, and presents deletion counts. | **PASS** |
| **A15** | Screen Reader (WCAG) | Every interactive element has `accessibilityRole` and localized `accessibilityLabel`. | **PASS** |
| **A16** | 200% Font Scale | Dynamic `minHeight` cards and flex layouts prevent clipped text across all 6 Indic scripts. | **PASS** |
| **A17** | Emergency Dialers | Emergency pills trigger direct offline native telephone dialers (`tel:112` and `tel:15100`). | **PASS** |

---

## 🛠️ Local Development

### Prerequisites
- Node.js $\ge 20$ (v22+ recommended)
- Python 3.11+
- Git

### 1. Backend Setup
```bash
# Create and activate virtual environment
python -m venv .venv
source .venv/bin/activate  # On Windows: .venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Run FastAPI backend
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

### 2. Frontend Mobile / Web Setup
```bash
cd mobile

# Install dependencies
npm install --legacy-peer-deps

# Start Expo development server (Web, Android, iOS)
npm run web      # Opens Expo Web in browser
npm run start    # Opens Expo DevTools for mobile simulator/device
npm run test     # Runs Jest test suite (10 suites, 27 tests)
npm run typecheck # Strict TypeScript validation (0 errors)
```

---

## 🌐 Cloudflare Edge Deployment

The backend edge layer is deployed on Cloudflare Workers using Wrangler:

```bash
# Check edge worker status
npx wrangler whoami

# Deploy updated edge worker
npx wrangler deploy
```

- **Live URL:** [`https://legalease.sohomnandy9.workers.dev`](https://legalease.sohomnandy9.workers.dev)
- All 51 core routes verified with 100% test pass rate via automated runner `scripts/test_cloudflare_endpoints.py`.

---

## 🔒 Privacy, Security & DPDP Act Compliance

1. **Digital Personal Data Protection (DPDP) Act 2023**:
   - PII redactor automatically scrubs Aadhaar numbers (`XXXX-XXXX-XXXX`), 10-digit mobile phone numbers, PAN cards, and emails before saving metadata.
   - User consent is mandatory (`consent_to_store: true`).
   - One-tap data erasure (`DELETE /users/{user_id}/data`).
2. **Zero Hardcoded Secrets**:
   - Live API tokens are never tracked in version control or baked into Docker layers.
   - All runtime keys are supplied via environment variables (`GROQ_API_KEY`, `HF_TOKEN`).

---

## 📜 Canonical REST API Directory (56 Endpoints)

| # | Method | Path | Purpose |
|---|---|---|---|
| 1 | `GET` | `/health` | System liveness, DB integrity, font check |
| 2 | `GET` | `/compliance/allowlist` | Permitted outbound network destinations |
| 3 | `GET` | `/compliance/report` | Outbound request audit log |
| 4 | `GET` | `/models/available` | Candidate Groq models |
| 5 | `POST` | `/models/select` | Benchmark and select LLM/STT models |
| 6 | `GET` | `/models/selected` | View currently selected models |
| 7 | `GET` | `/datasets/candidates` | Candidate dataset discovery |
| 8 | `POST` | `/datasets/select` | Select constitution & case datasets |
| 9 | `GET` | `/datasets/selected` | View currently selected datasets |
| 10 | `POST` | `/ingest/constitution` | Ingest Indian Constitution database |
| 11 | `POST` | `/ingest/cases` | Ingest Supreme Court judgments |
| 12 | `GET` | `/ingest/status` | Current knowledge base vector & row counts |
| 13 | `POST` | `/transcribe` | Multilingual STT audio transcription |
| 14 | `POST` | `/translate/to-english` | Translate any Indic language to English |
| 15 | `POST` | `/retrieve/constitution` | Vector retrieval of constitutional articles |
| 16 | `POST` | `/retrieve/cases` | Vector retrieval of judicial precedents |
| 17 | `POST` | `/validate/constitutional` | Validate legal claims against Constitution |
| 18 | `POST` | `/validate/precedent` | Revalidate findings against precedents |
| 19 | `POST` | `/translate/from-english` | Translate English legal guidance to target language |
| 20 | `POST` | `/analyze-issue` | Full text RAG analysis in citizen's language |
| 21 | `POST` | `/receipt` | Build cryptographically-verified PDF receipt |
| 22 | `GET` | `/receipt/{receipt_id}/download` | Download official PDF receipt |
| 23 | `GET` | `/languages` | List 6 supported Indic languages and capabilities |
| 24 | `POST` | `/language/detect` | Automatic language & script detection |
| 25 | `POST` | `/search/constitution` | Search verified constitutional provisions |
| 26 | `POST` | `/search/cases` | Search verified case records |
| 27 | `GET` | `/constitution/articles/{article_no}` | Verbatim lookup of specific constitutional Article |
| 28 | `GET` | `/cases/{record_id}` | Verbatim lookup of judicial precedent record |
| 29 | `POST` | `/verify/article` | Strict article existence & verbatim quote verification |
| 30 | `POST` | `/verify/case` | Strict case existence & citation verification |
| 31 | `POST` | `/verify/citations` | Batch citation checker for free legal text |
| 32 | `GET` | `/voices` | List available speech synthesis voices |
| 33 | `GET` | `/voices/{voice_id}/sample` | Audio sample preview of speech voice |
| 34 | `GET` | `/users/{user_id}/preferences` | Retrieve user language & voice preferences |
| 35 | `PUT` | `/users/{user_id}/preferences` | Update user language & speech rate preferences |
| 36 | `POST` | `/tts` | Synthesize text to speech |
| 37 | `GET` | `/audio/{audio_id}` | Stream synthesized audio |
| 38 | `POST` | `/voice/command` | Spoken conversational control command interpreter |
| 39 | `POST` | `/voice/analyze` | End-to-end voice query analysis portal |
| 40 | `POST` | `/tts/select` | Select best TTS engine per language |
| 41 | `GET` | `/tts/selected` | View currently selected TTS engines |
| 42 | `POST` | `/metadata/record` | Store anonymized DPDP-compliant query metadata |
| 43 | `GET` | `/metadata/{metadata_id}` | View specific metadata record |
| 44 | `GET` | `/metadata` | List metadata records for user |
| 45 | `GET` | `/analyses/{analysis_id}` | Retrieve stored legal analysis |
| 46 | `POST` | `/ingest/reset` | Wipe knowledge base collections |
| 47 | `DELETE` | `/users/{user_id}/data` | DPDP erasure: wipe user data and rotate ID |
| 48 | `GET` | `/` | Web application root / main screen |
| 49 | `GET` | `/setup/status` | Setup readiness, key checks, and KB status |
| 50 | `POST` | `/setup/bootstrap` | One-click automated setup bootstrap |
| 51 | `GET` | `/setup/jobs/{job_id}` | Poll asynchronous bootstrap job progress |
| 52 | `GET` | `/datasets/manual-manifest` | Manifest of offline/manual datasets |
| 53 | `POST` | `/ingest/manual` | Ingest local manual dataset files |
| 54 | `POST` | `/ingest/upload` | Upload and ingest external legal datasets |
| 55 | `GET` | `/scrape/sources` | Public source registry & robots.txt status |
| 56 | `POST` | `/ingest/scrape` | Scrape authorized public legal portal |

---

## ⚖️ Legal Disclaimer

*LegalEase is an automated informational service designed to facilitate access to public legal documents, constitutional provisions, and judicial precedents. It does not constitute formal legal counsel, advocacy, or advice. Citizens facing legal proceedings should consult a qualified advocate registered with the Bar Council of India.*

---

## 📄 License & Attribution

- Built under the Open Bharat Digital Public Goods Initiative.
- Contains public records from the **Constitution of India (Legislative Department, Ministry of Law and Justice)** and **Supreme Court of India Case Judgments**.
- Font typography powered by **Google Noto Sans** under the SIL Open Font License.
