<div align="center">

<img src="./banner.png" alt="LegalEase - WisprFlow x Scaler Banner" width="100%" />

# ⚖️ LegalEase
### *Voice-First Multilingual Indian Legal Assistant & RAG Platform*
**WisprFlow × Scaler National AI Hackathon**

[![FastAPI Backend](https://img.shields.io/badge/Backend-FastAPI%20v1.4.0%20(Port%208000)-009688?style=for-the-badge&logo=fastapi&logoColor=white)](http://localhost:8000)
[![React Native Expo](https://img.shields.io/badge/Frontend-Expo%20Web%20%7C%20Mobile-000000?style=for-the-badge&logo=expo&logoColor=white)](http://localhost:8000)
[![Zero Hallucination](https://img.shields.io/badge/Grounding-Constitution%20%26%20Supreme%20Court-blue?style=for-the-badge&logo=book&logoColor=white)](#-zero-hallucination-architecture)
[![DPDP Act Compliant](https://img.shields.io/badge/Privacy-DPDP%20Act%202023%20Compliant-2e7d32?style=for-the-badge&logo=shield&logoColor=white)](#-privacy--dpdp-act-2023-compliance)
[![Multilingual Parity](https://img.shields.io/badge/Languages-6%20Indian%20Languages-ff6f00?style=for-the-badge&logo=translate&logoColor=white)](#-6-language-multilingual-parity)

</div>

---

## 📖 Executive Summary

**LegalEase** is an autonomous, voice-first, multilingual legal assistance platform designed specifically for Bharat. Built to bridge the vast justice gap in India, LegalEase enables citizens and legal advocates to speak or write queries in **6 Indian languages** and receive legally verified, zero-hallucination legal analysis strictly grounded in the **Constitution of India** and **Supreme Court Precedents**.

Every legal provision is corroborated with **verbatim text quotes**, **SHA-256 cryptographic provenance seals**, and **official PDF receipts**. If the knowledge base does not contain verified source evidence for a query, the platform refuses to guess (`NO_VERIFIED_CONTEXT`) rather than hallucinating false law.

---

## 🏛️ Quick Start for Hackathon Judges (Run in 4 Simple Steps)

Judges can launch and test the complete stack (**Frontend + Backend + SQLite FTS5 Database + Precedents Vector Store**) effortlessly.

### Step 1: Clone the Repository
```bash
git clone https://github.com/adarsh-aur/LegalEase-App.git
cd LegalEase-App
```

### Step 2: Run the Application

#### Option A: Docker Compose (Single Command)
```bash
docker compose up --build
```
> *Docker automatically compiles the FastAPI backend container (`:8000`) and the Expo Nginx web container (`:3000`), wiring them together.*

#### Option B: Direct Python Local Launch (No Docker Required)
If you prefer running directly in your Python environment:
```bash
# 1. Install dependencies
pip install -r requirements.txt

# 2. Start the FastAPI server (serves both API + Web App directly on port 8000)
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000
```

### Step 3: Open in Browser
Open your browser and navigate to:
👉 **[http://localhost:8000](http://localhost:8000)** *(or [http://localhost:3000](http://localhost:3000) if running Docker Compose)*

### Step 4: Test Any Feature

| Feature Flow | What To Test in Browser | Expected Behavior |
| :--- | :--- | :--- |
| **1. Zero-Key Legal Analysis** | Type: *"I was detained by police without being given grounds of arrest"* and tap **Analyze Issue**. | Returns verified **Article 22** & **Article 21** with verbatim legal excerpts, source provenance, and currency notice. |
| **2. Multi-Turn Discussion** | In the deep dive section below the guidance, ask: *"What should I do first?"* | Generates step-by-step actionable legal advice, procedural remedies, and the **NALSA Toll-Free Helpline (15100)**. |
| **3. Official PDF Receipt** | Click **Download Official PDF Receipt**. | Generates and downloads a cryptographically sealed PDF document containing metadata, case law, and verification hashes. |
| **4. Speech Input (Voice-Led)** | Click the 🎤 **Speak** button and speak your legal question. | Audio waveform pulses, transcribes user voice, detects language, and reads out the legal guidance aloud. |
| **5. Search & Verify Tool** | Navigate to the **Search & Verify** tab, search `freedom of speech`, or test Article `21` vs `9999`. | Verified article returns green badge with verbatim quote matches; non-existent Article 9999 is flagged `exists: false`. |
| **6. Knowledge Base Setup** | Navigate to **Setup & Knowledge Base** $\rightarrow$ Click **Set up knowledge base**. | Bootstraps 22 constitutional articles and 100 Supreme Court case chunks with live progress animation. |

---

## 🌟 Key Technical Innovations

```
                     ┌────────────────────────────────────────────────────────┐
                     │            User Device (Web App / Mobile)              │
                     │  - Voice Input (Audio Recording & Waveform Feedback)   │
                     │  - Multi-Turn Discussion Thread                        │
                     │  - 6-Language Dynamic UI Switcher                      │
                     └───────────────────────────┬────────────────────────────┘
                                                 │
                                                 ▼
                     ┌────────────────────────────────────────────────────────┐
                     │          FastAPI Application Core (Port 8000)          │
                     │  - REST API Engine (68 Canonical Endpoints)            │
                     │  - Single-Page Web App Static Hosting Engine           │
                     └───────┬───────────────────┬────────────────────┬───────┘
                             │                   │                    │
              ┌──────────────┴─────┐      ┌──────┴────────┐    ┌──────┴────────┐
              ▼                    ▼      ▼               ▼    ▼               ▼
      ┌──────────────┐     ┌──────────────┐       ┌──────────────┐     ┌──────────────┐
      │  SQLite FTS5 │     │   Sentence   │       │ Groq Whisper │     │ Cryptographic│
      │ Lexical Store│     │ Transformers │       │   STT & TTS  │     │  PDF Receipt │
      │ (Fast BM25)  │     │ Vector Store │       │ (Multilingual│     │  Generator   │
      └──────────────┘     └──────────────┘       └──────────────┘     └──────────────┘
```

### 1. Zero-Hallucination Anti-Fabrication Guarantee
- Traditional LLMs frequently fabricate Indian case citations and section numbers.
- LegalEase uses a **Two-Tier Verification Guardrail**:
  1. **Lexical & Vector Retrieval**: Candidate sections and precedents are queried from SQLite FTS5 (BM25) and Sentence-Transformers local embeddings.
  2. **Deterministic Quote Matcher**: Every cited quote in the AI output is cross-referenced with character-level accuracy against the authoritative source dataset (`nisaar/Constitution_Of_India_Instruction_Set`). Any unverified mention is pruned before display.

### 2. Multi-Turn Legal Deep Dive & Context Memory
- Beyond one-shot Q&A, users can converse with LegalEase in deep dive threads.
- Remembers legal context, documents user-provided facts, and synthesizes practical legal actions:
  - Immediate police or FIR procedures.
  - Right to free legal aid under the Legal Services Authorities Act 1987.
  - NALSA National Legal Helpline: **15100**.

### 3. Native Multilingual Support (6 Languages)
- Fully localized interface, prompts, and outputs across:
  - **English (en)**
  - **हिन्दी / Hindi (hi)**
  - **বাংলা / Bengali (bn)**
  - **मराठी / Marathi (mr)**
  - **ಕನ್ನಡ / Kannada (kn)**
  - **മലയാളം / Malayalam (ml)**
- Includes bundled Google Noto Sans font families (`Devanagari`, `Bengali`, `Kannada`, `Malayalam`) to eliminate square missing glyphs ("tofu") across all devices and PDF exports.

### 4. Official PDF Receipt & Court Brief Builder
- Produces verifiable, downloadable PDF receipts for citizens containing:
  - Unique Analysis ID and Timestamp.
  - Complete transcript of user query.
  - Cited Constitutional Articles and Court Holdings.
  - SHA-256 cryptographic provenance hash for court and legal aid submission.

---

## 🔒 Privacy & DPDP Act 2023 Compliance

LegalEase is strictly aligned with the **Digital Personal Data Protection (DPDP) Act 2023**:
- **Automatic PII Redaction**: All Aadhaar numbers (`XXXX-XXXX-XXXX`), 10-digit phone numbers, PAN IDs, and email addresses are masked prior to metadata storage.
- **Explicit User Consent**: Storage of anonymized query metadata requires user consent (`consent_to_store: true`).
- **One-Tap Right to Erasure**: Users can permanently wipe their query logs and reset session state with one click (`DELETE /users/{user_id}/data`).
- **Zero Secret Leakage**: No hardcoded API keys exist in source code or client bundles.

---

## 🛠️ Complete Local Development Guide

### Prerequisites
- Python 3.11+ (Python 3.12 / 3.13 fully supported)
- Node.js $\ge 20$ (for mobile development)
- Git

### Running the Python Backend & Web App
```bash
# 1. Clone repository
git clone https://github.com/adarsh-aur/LegalEase-App.git
cd LegalEase-App

# 2. Setup virtual environment (recommended)
python -m venv .venv
source .venv/bin/activate  # On Windows: .venv\Scripts\activate

# 3. Install requirements
pip install -r requirements.txt

# 4. Optional: Copy .env.example and set your Groq API key for live LLM synthesis
# cp .env.example .env
# echo GROQ_API_KEY=gsk_your_key_here >> .env

# 5. Launch server
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

### Running Mobile Frontend via Expo Go
```bash
cd mobile
npm install --legacy-peer-deps
npx expo start
```
Scan the terminal QR code with **Expo Go** on Android or iOS.

### Running Tests
```bash
pytest
```
You can also run the smoke test scripts against a running server:
```bash
bash tests/no_key_smoke.sh
bash tests/smoke.sh
```

---

## 📡 API Directory (Selected Highlights of 68 Endpoints)

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/health` | System liveness, SQLite record counts, font readiness, and TTS status |
| `GET` | `/setup/status` | System readiness, active API keys, and feature availability |
| `POST` | `/setup/bootstrap` | One-click dataset ingestion and vector index construction |
| `POST` | `/analyze-issue` | Core legal RAG pipeline: language detection, retrieval & verified guidance |
| `POST` | `/chat/turn` | Multi-turn deep dive conversation thread with contextual legal memory |
| `POST` | `/search/constitution` | Hybrid FTS5 + vector search across Constitutional provisions |
| `POST` | `/verify/article` | Deterministic verification of Constitutional article numbers and quotes |
| `POST` | `/verify/case` | Case law citation verification against Supreme Court judgements |
| `POST` | `/receipt` | Generates official PDF legal receipt with SHA-256 seal |
| `GET` | `/receipt/{id}/download` | Downloads generated PDF receipt |
| `POST` | `/tts` | Speech synthesis for legal guidance readout |
| `DELETE` | `/users/{id}/data` | DPDP Act compliant permanent user data deletion |

Explore the complete interactive API documentation at **[http://localhost:8000/docs](http://localhost:8000/docs)**.

---

## 👥 Contributors & Acknowledgements

- **Developed for:** WisprFlow × Scaler National AI Hackathon
- **Datasets & Grounding:**
  - *Constitution of India Instruction Set* (nisaar / Apache-2.0)
  - *Chunked Indian Supreme Court Judgements* (vihaannnn / MIT)
  - *KanoonGPT Indian Case Laws*
- **Speech & Embedding Models:**
  - Groq Whisper-large-v3
  - BAAI/bge-small-en-v1.5 / Sentence-Transformers
  - Piper Indic Voices

---

<div align="center">
  <sub>Built with ❤️ for Indian Citizens and Legal Practitioners. Zero Hallucination. Verifiable Justice.</sub>
</div>
