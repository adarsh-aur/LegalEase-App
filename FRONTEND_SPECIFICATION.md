# LegalEase — Complete Frontend Technical Architecture & Backend Integration Specification

> **Document Version:** 1.0.0  
> **Target Audience:** Frontend Engineers, Backend Developers, QA Engineers, Solution Architects  
> **Project Scope:** Complete technical reference of every Screen, User Flow, UI Component, State Store, Audio/Speech engine, and Backend API Endpoint contract in the LegalEase Mobile & Web application.  
> **Storage Location:** `D:\LegalEase\FRONTEND_SPECIFICATION.md` (Excluded from GitHub repository via `.gitignore`).

---

## Table of Contents
1. [Executive Summary & Architectural Principles](#1-executive-summary--architectural-principles)
2. [Technology Stack & File Directory Structure](#2-technology-stack--file-directory-structure)
3. [Global State Management (Zustand & SecureStore)](#3-global-state-management-zustand--securestore)
4. [Design System, Theming & Dual-Theme Architecture](#4-design-system-theming--dual-theme-architecture)
5. [Audio, Live Speech & Haptic Engine](#5-audio-live-speech--haptic-engine)
6. [Internationalization (6-Language Vernacular Matrix)](#6-internationalization-6-language-vernacular-matrix)
7. [Screens & Functional User Flows](#7-screens--functional-user-flows)
   - 7.1. Landing & Permission Onboarding (`/onboarding`)
   - 7.2. Citizen Main Dashboard (`/` or `/index`)
   - 7.3. Voice & Text Legal Query Portal (`/help`)
   - 7.4. Transcript Confirmation (`/help/confirm`)
   - 7.5. Grounded Legal Result & Audio Playback (`/help/result`)
   - 7.6. Emergency Aid Modal Sheet (`/emergency`)
   - 7.7. Vernacular Language Selector (`/language`)
   - 7.8. Advocate / Lawyer Research Portal (`/lawyer`)
   - 7.9. Bar Council Advocate Enrollment (`/lawyer/register`)
   - 7.10. Case & Constitutional Citation Verification (`/lawyer/verify`)
   - 7.11. Court Brief Assembler & PDF Exporter (`/lawyer/brief`)
   - 7.12. Local Inquiry History & Privacy Ledger (`/history`)
   - 7.13. Settings Hub & Sub-Screens (`/settings/*`)
8. [Comprehensive Backend API Integration Matrix](#8-comprehensive-backend-api-integration-matrix)
   - 8.1. Server Health, Knowledge Base Setup & Ingestion
   - 8.2. Multilingual Speech-to-Text & Live Voice Analysis
   - 8.3. Issue Grounding, Verification & Analysis Retrieval
   - 8.4. Spoken Conversational Commands & Audio Player Endpoints
   - 8.5. Constitutional & Case Precedent Search
   - 8.6. Statutory Citation Verification Suite
   - 8.7. Digital Legal Receipt Generation
   - 8.8. User Preferences, Activity Metadata & Right to Erasure
   - 8.9. System Diagnostics & Audit Endpoints
9. [Error Handling, Fallback Hierarchy & Graceful Degradation](#9-error-handling-fallback-hierarchy--graceful-degradation)
10. [Docker & Containerized Web Production Deployment](#10-docker--containerized-web-production-deployment)

---

## 1. Executive Summary & Architectural Principles

LegalEase is a voice-first, multimodal legal assistance application built with **React Native (Expo SDK 58)**, tailored for citizens and legal advocates in India. The application bridges the digital and linguistic divide by allowing citizens to speak naturally in their mother tongue—**English, Hindi (हिन्दी), Bengali (বাংলা), Marathi (मराठी), Kannada (ಕನ್ನಡ), or Malayalam (മലയാളം)**—and receive statutory legal guidance grounded strictly in the **Constitution of India** and verified **Supreme Court precedents**.

### Core Engineering Tenets
1. **Zero Hallucination Grounding:** The frontend renders verified citations and legal rights strictly as provided by the backend response models. If an external AI provider generates ungrounded citations, the backend drops them, and the frontend displays a dedicated warning banner with verified citations only.
2. **Offline & Graceful Degradation:** The application functions even when the remote backend is unreachable. Emergency legal helplines (**112** for Police/Ambulance and **15100** for National Legal Services Authority - NALSA) are always accessible directly via native device dialers and official web portals.
3. **No Secret Keys in Frontend:** Zero API keys (`OPENAI_API_KEY`, `GROQ_API_KEY`, `HF_TOKEN`) exist in client source code or bundles. Client requests route through an authenticated or local REST proxy.
4. **Complete Dual-Theme Neomorphic UI:** The design blends modern, human-centered digital experiences with the seriousness of legal authority. It supports full runtime switching between **Pristine Slate Light Theme** (`#F8FAFC`) and **Midnight Dark Theme** (`#0B0F17`) with adaptive neomorphic drop-shadows and subtle watermarks (Scales of Justice & Dharma Chakra).
5. **Interactive Auditory & Haptic Feedback:** High-assurance actions (mic activation, speech confirmation, lawyer verification, PDF generation) are reinforced with gentle audio chimes and native haptics.

---

## 2. Technology Stack & File Directory Structure

### Technology Stack
* **Framework:** React Native `0.88.1` / Expo SDK `58.1.0` (New Architecture).
* **Router:** Expo Router `~58.0.33` (File-system based navigation).
* **State Management:** Zustand `5.1.0` with persistence via `expo-secure-store` / `localStorage`.
* **Icons:** `lucide-react-native` `^1.83.0`.
* **Audio & Speech:** `expo-audio` `~58.0.12`, `expo-speech` `~58.0.4`, Web Speech API & Web Audio API synthesis.
* **Documents & PDF:** `expo-print` `~58.0.9`, `expo-sharing` `~58.0.24`, `expo-file-system/legacy` `~58.0.15`.
* **Testing:** Jest `30.0.0` with `jest-expo` and React Native Testing Library.
* **Server Containerization:** Docker (Node 20 Alpine builder $\rightarrow$ Nginx Alpine runtime).

### File Structure Map
```text
D:\LegalEase\
├── docker-compose.yml              # Single-command hackathon runner (ports: 3000:80)
├── Dockerfile                      # Multi-stage Expo web export + Nginx server
├── nginx.conf                      # SPA routing, gzip compression, /health check
├── .env.example                    # Placeholders (PORT=3000, EXPO_PUBLIC_API_BASE_URL)
├── docs/                           # QA reports and architectural directions
│   └── QA_REPORT.md
└── mobile/
    ├── app/                        # Expo Router Pages
    │   ├── _layout.tsx             # Root layout, font loading, one-time landing redirect
    │   ├── onboarding.tsx          # Landing page (Logo, Motto, Lang Selector, Permissions)
    │   ├── index.tsx               # Citizen Dashboard (Role cards, Samples, Empower, Issues)
    │   ├── emergency.tsx           # Offline emergency modal & dialer (112, 15100)
    │   ├── language.tsx            # 6-language switcher modal
    │   ├── history.tsx             # Local session inquiry ledger & GDPR delete
    │   ├── help/
    │   │   ├── index.tsx           # Voice recorder, real-time speech, text input
    │   │   ├── confirm.tsx         # Transcript confirmation for low-confidence audio
    │   │   └── result.tsx          # Grounded guidance, audio player, receipts, voice commands
    │   ├── lawyer/
    │   │   ├── index.tsx           # Constitution & case precedent dual-search
    │   │   ├── register.tsx        # Bar Council advocate enrollment & state validation
    │   │   ├── verify.tsx          # Standalone Article & Case citation checker
    │   │   └── brief.tsx           # Case brief assembler with PDF export & sharing
    │   └── settings/
    │       ├── index.tsx           # Settings menu
    │       ├── server.tsx          # Server URL override, bootstrap status, health probe
    │       ├── voice.tsx           # Preferred language voice picker & speed slider
    │       ├── privacy.tsx         # Data retention opt-in toggle & account reset
    │       ├── activity.tsx        # Server-synced question metadata history
    │       ├── activity-detail.tsx # Single metadata question breakdown
    │       └── diagnostics.tsx     # Vector count, compliance allowlist & test suites
    ├── src/
    │   ├── api/
    │   │   ├── client.ts           # Fetch wrapper with fixHost, retry logic, timeouts
    │   │   ├── endpoints.ts        # 56 Typed backend API client functions
    │   │   └── types.ts            # Strict TypeScript interfaces matching backend models
    │   ├── audio/
    │   │   ├── recorder.ts         # Audio recording, Web Speech recognition, native audio
    │   │   ├── player.ts           # Remote audio streaming with playback events
    │   │   ├── clientTts.ts        # Client-side TTS fallback via expo-speech
    │   │   └── sounds.ts           # Web Audio API synthesizers & expo-haptics cues
    │   ├── i18n/
    │   │   ├── index.ts            # Dynamic localization resolver with fallback
    │   │   ├── en.json             # English catalog
    │   │   ├── hi.json             # Hindi (हिन्दी) catalog
    │   │   ├── bn.json             # Bengali (বাংলা) catalog
    │   │   ├── mr.json             # Marathi (मराठी) catalog
    │   │   ├── kn.json             # Kannada (ಕನ್ನಡ) catalog
    │   │   └── ml.json             # Malayalam (മലയാളം) catalog
    │   ├── state/
    │   │   ├── settings.ts         # User preferences, UI language, themeMode, lawyer profile
    │   │   └── session.ts          # Active analysis, brief items, server status, banners
    │   ├── theme/
    │   │   ├── tokens.ts           # Color palettes (Light & Dark), spacing, radius
    │   │   ├── neo.ts              # Neomorphic drop-shadow styles
    │   │   └── typography.ts       # Font family resolution & Indic optical bold parity
    │   └── ui/                     # Reusable Design System Components
    │       ├── LegalEaseLogo.tsx   # Custom SVG logo (Pillar, Scales, Voice wave)
    │       ├── LegalBackground.tsx # Ambient SVG watermark (Scales, Chakra, Pillars)
    │       ├── ScreenHeader.tsx    # Responsive header (Logo, 112·15100, Lang, Theme, Settings)
    │       ├── ThemeToggle.tsx     # Neomorphic sun/moon theme switch
    │       ├── NeoButton.tsx       # Primary, neutral, danger elevation buttons
    │       ├── NeoCard.tsx         # Raised, pressed, flat neomorphic surfaces
    │       ├── NeoChip.tsx         # Filter chips with audio click feedback
    │       ├── NeoPill.tsx         # Status & emergency action pills
    │       ├── NeoInput.tsx        # Styled form inputs
    │       ├── MicButton.tsx       # Pulsing voice recording action button
    │       ├── Banner.tsx          # Informational, warning, and error alert banners
    │       ├── VerifiedBadge.tsx   # Verified citation shield badge
    │       ├── SourceCard.tsx      # Expandable verified legal precedent card
    │       └── EmergencySheet.tsx  # Dual phone dialer / official website sheet
```

---

## 3. Global State Management (Zustand & SecureStore)

The frontend utilizes two centralized Zustand stores: `useSettingsStore` (persisted to device storage) and `useSessionStore` (transient in-memory state).

### 3.1. Settings Store (`src/state/settings.ts`)
| State Field | Type | Default | Description |
|---|---|---|---|
| `userId` | `string` | `u_<uuid>` | Anonymous 32-character client UUID generated via `expo-crypto`. Synced in all requests. |
| `uiLang` | `SupportedLang` | `'en'` | Active user interface language (`'en'`, `'hi'`, `'bn'`, `'mr'`, `'kn'`, `'ml'`). |
| `themeMode` | `'light' \| 'dark'` | `'light'` | Active visual appearance mode toggled via `ThemeToggle`. |
| `serverUrlOverride` | `string \| null` | `null` | Custom IP/URL override (e.g. `http://192.168.1.50:8000`) for development or local Docker networks. |
| `consentToStore` | `boolean` | `false` | Explicit opt-in flag allowing the backend to store non-PII question summaries. |
| `storeOriginalText` | `boolean` | `false` | Privacy flag controlling whether verbatim user text is stored. |
| `autoPlay` | `boolean` | `true` | When true, TTS audio automatically speaks the legal guidance upon result page load. |
| `voiceOutputEnabled` | `boolean` | `true` | Master toggle for client and server audio generation. |
| `speakingRate` | `number` | `1.0` | Speech rate multiplier (`0.5` to `2.0`). |
| `deviceVoiceByLang` | `Record<SupportedLang, string>` | `{}` | Selected TTS voice identifiers per vernacular language. |
| `onboardingDone` | `boolean` | `false` | Tracks whether the user has completed language & permission onboarding. |
| `lawyerProfile` | `LawyerProfile \| null` | `null` | Provisional or verified advocate enrollment details (Name, Bar No., Council). |

### 3.2. Session Store (`src/state/session.ts`)
| State Field | Type | Description |
|---|---|---|
| `currentAnalysis` | `Analysis \| null` | The most recent analysis response payload returned by `/analyze-issue` or `/voice/analyze`. |
| `serverStatus` | `SetupStatus \| null` | Health & bootstrap status returned by `/setup/status`. |
| `isServerReachable` | `boolean` | Live connectivity status determined on app launch and network changes. |
| `dismissedBanners` | `string[]` | Set of banner IDs dismissed by the user during the active session. |
| `briefItems` | `BriefItem[]` | Array of pinned Constitution Articles or Case Precedents assembled for PDF generation. |

---

## 4. Design System, Theming & Dual-Theme Architecture

The design system merges human-centered clarity with legal gravitas.

### 4.1. Token Specification (`src/theme/tokens.ts`)
| Token Name | Light Theme Value | Dark Theme Value | Purpose |
|---|---|---|---|
| `primary` | `#0D5C58` (Forest Teal) | `#2DD4BF` (Luminous Teal) | Primary actions, branding, key accents. |
| `primaryTint` | `#EDF7F6` (Soft Mint) | `#134E4A` (Deep Teal Fill) | Tile backgrounds, active state fills. |
| `bg` | `#F8FAFC` (Slate White) | `#0B0F17` (Midnight Slate) | Root app canvas background. |
| `cardSurface` | `#FFFFFF` (Pure White) | `#161F30` (Elevated Navy) | NeoCard surfaces, dialogs, drawers. |
| `ink` | `#0F172A` (Slate Navy) | `#F8FAFC` (Pure Light) | Main titles, high-contrast headings. |
| `inkMuted` | `#334155` (Mid Slate) | `#94A3B8` (Light Slate) | Secondary descriptions, body copy. |
| `outline` | `#E2E8F0` (Hairline) | `#26334D` (Dark Border) | 1px clean architectural boundaries. |
| `danger` / `dangerBg` | `#DC2626` / `#FEF2F2` | `#EF4444` / `#3B1215` | Emergency strip, destructive alerts. |
| `warn` / `warnBg` | `#B45309` / `#FFFBEB` | `#F59E0B` / `#382405` | Unverified citation notices, key missing banners. |

### 4.2. Neomorphism Engine (`src/theme/neo.ts`)
Neomorphic elevation is calculated dynamically based on `isDark`:
* **Light Mode:** Uses dual subtle ambient shadows: `{ offsetX: 0, offsetY: 6, blurRadius: 14, color: 'rgba(15,23,42,0.08)' }`.
* **Dark Mode:** Uses deep shadow occlusions: `{ offsetX: 0, offsetY: 6, blurRadius: 14, color: 'rgba(0,0,0,0.45)' }`.

---

## 5. Audio, Live Speech & Haptic Engine

Voice is the primary modality of LegalEase. The audio architecture accommodates both native Android/iOS hardware and Web browsers.

### 5.1. Audio Recording (`src/audio/recorder.ts`)
* **Web Implementation:** Employs the `MediaRecorder` API (`audio/webm`) coupled with the **Web Speech API** (`SpeechRecognition` / `webkitSpeechRecognition`). When the user speaks, words are streamed in real time to the text input via an `onLiveTranscript` callback.
* **Native Implementation:** Uses `expo-audio` (`AudioModule`) configured for high-clarity voice capture (`audio/m4a`, 16kHz mono).
* **Automatic Safeguards:** Enforces permission checks before recording. Minimum recording duration threshold (≥ 1.0s) prevents accidental zero-byte queries.

### 5.2. Audio Playback & Remote TTS (`src/audio/player.ts` & `src/audio/clientTts.ts`)
* **Server-Synthesized TTS:** When the backend provides `audio_url` from `/voice/analyze` or `/tts`, `LegalAudioPlayer` streams the audio via `expo-audio` with full playback controls (Play, Pause, Replay, Scrubbing).
* **Device Fallback TTS:** If the backend TTS key is missing or offline, the app seamlessly falls back to `expo-speech` (`clientTts.ts`), mapping languages to local engines (`hi-IN`, `bn-IN`, `mr-IN`, `kn-IN`, `ml-IN`, `en-IN`) sentence-by-sentence.

### 5.3. Sound Effects & Tactile Haptics (`src/audio/sounds.ts`)
Synthesized on the fly using the browser's Web Audio API and paired with `expo-haptics`:
* `click`: Soft 40ms descending sine pulse (800Hz $\rightarrow$ 300Hz) on card/button taps.
* `micStart`: Warm rising dual chime (C5 $\rightarrow$ E5) indicating mic listening has begun.
* `micEnd`: Soft descending chime (E5 $\rightarrow$ A4) indicating audio processing has started.
* `success`: Ascending 4-tone legal affirmation arpeggio (G4 $\rightarrow$ C5 $\rightarrow$ E5 $\rightarrow$ G5) on advocate enrollment and permission grants.
* `download`: Crisp two-tone slide (440Hz $\rightarrow$ 880Hz) on receipt/PDF generation.

---

## 6. Internationalization (6-Language Vernacular Matrix)

All citizen-facing copy is externalized in localized JSON catalogs in `src/i18n/`.

### 6.1. Supported Languages & Locales
| Code | Native Name | Script Type | Fallback Locale | Line-Height Multiplier |
|---|---|---|---|---|
| `en` | English | Latin | `en-IN` / `en-US` | $1.0\times$ (Base) |
| `hi` | हिन्दी | Devanagari | `hi-IN` | $1.20\times$ (Avoids matra clipping) |
| `bn` | বাংলা | Bengali | `bn-IN` | $1.20\times$ |
| `mr` | मराठी | Devanagari | `mr-IN` | $1.20\times$ |
| `kn` | ಕನ್ನಡ | Kannada | `kn-IN` | $1.20\times$ |
| `ml` | മലയാളം | Malayalam | `ml-IN` | $1.20\times$ |

### 6.2. Font Optical Parity Engine (`src/theme/typography.ts`)
To resolve visual weight discrepancies where English custom fonts (`PlusJakartaSans_700Bold`) appear heavier than native system Indic glyphs:
* The `getFontWeight(weight, lang)` helper dynamically assigns explicit optical weights (`700` / `bold`) to Indic scripts.
* Kerning is adjusted so Indic scripts maintain natural ligature spacing (`letterSpacing: 0`) while English headings use tight, modern spacing (`letterSpacing: -0.6`).

---

## 7. Screens & Functional User Flows

### 7.1. Landing & Onboarding Screen (`/onboarding`)
* **Access Point:** Always opens first upon application startup.
* **Visual Elements:**
  * Custom `LegalEaseLogo` (84px).
  * Brand Motto: *"Raising our voices to make India's justice system easier to understand and navigate."*
  * Dark mode / Light mode toggle in the top-right corner.
* **Interactive Features:**
  * **Language Grid:** 6 selectable cards with native scripts and national flags.
  * **Microphone Permission Card:** Interactive button triggering `requestMicPermissions()` with immediate audio and haptic confirmation.
  * **File & Document Access Card:** Interactive button enabling receipt downloads and brief exports.
  * **Action Button:** "Get Started with LegalEase" / "Continue to LegalEase" routes the user to the Main Dashboard (`/`).

### 7.2. Citizen Main Dashboard (`/` or `/index`)
* **Header:** `ScreenHeader` featuring the brand logo, emergency pill (`112 · 15100`), language selector, theme toggle, and settings gear.
* **Status Banners:** Conditionally displays if server API keys are unconfigured (`key_not_set`) or if the knowledge base is empty (`kb_empty`).
* **Role Selection Cards:**
  1. **"I need help":** Deep teal card with mic icon routing to `/help`.
  2. **"I am a Lawyer":** Navy card with scale icon routing to `/lawyer` (displays an "Enrolled" pill if an advocate profile exists).
* **Sample Voice Prompts:** One-tap chips (*Rental deposit*, *Traffic challan*, *Consumer refund*) that populate `/help` with pre-formulated vernacular legal queries.
* **Informational Sections:**
  * *"How LegalEase Empowers You"*: 3-step value proposition (Language, Zero-Hallucination, Free Legal Aid).
  * *"Frequent Legal Issues"*: 4 interactive scenario cards (Tenant, Consumer, Workplace, Cyber fraud).
  * *"Your Fundamental Safeguards"*: Direct citations of Article 21 (Life & Liberty) and Article 14 (Equality before Law).
* **Emergency Strip:** High-visibility banner connecting immediately to 112 / 15100.

### 7.3. Voice & Text Legal Query Portal (`/help`)
* **Speech Input:** Large central `MicButton` supporting press-to-speak. Plays Google Assistant-style audio cues on start and stop.
* **Live Transcription:** On Web, transcribes words into the text field in real-time. On mobile, populates the recognized inquiry upon completion.
* **Text Input:** Multi-line text field allowing manual edits or keyboard typing.
* **Submission Flow:**
  * When audio is submitted $\rightarrow$ triggers `POST /voice/analyze`.
  * When text is submitted $\rightarrow$ triggers `POST /analyze-issue`.

### 7.4. Transcript Confirmation Screen (`/help/confirm`)
* **Trigger:** Invoked when audio confidence falls below the backend threshold (`confidence < 0.70` or `status === 'NEEDS_CONFIRMATION'`).
* **Features:** Displays the transcribed text for review, allowing the user to either approve the transcript or re-record their question.

### 7.5. Grounded Legal Result & Audio Playback (`/help/result`)
* **Guidance Display:** Structured legal explanation with markdown parsing.
* **Audio Player Bar:** Full playback controls (Play, Pause, Replay, Progress bar) streaming verified server TTS or local device voice.
* **Verified Sources List:** Interactive `SourceCard` components displaying Article numbers, court case titles, citation years, and exact excerpts checked against source datasets.
* **Spoken Conversational Commands:**
  * Mic button for voice commands (*"Read again"*, *"Stop"*, *"Download receipt"*, *"New question"*).
  * Routes commands via `POST /voice/command`.
* **Receipt Action:** "Download receipt" button generates a cryptographically verifiable PDF legal notice receipt via `POST /receipt` and opens the native OS share sheet.

### 7.6. Emergency Aid Modal Sheet (`/emergency`)
* **Offline Guarantee:** Functions without backend connectivity.
* **Helpline 1: Police & Emergency (112):** Initiates `tel:112` or opens the National Cyber Crime portal (`cybercrime.gov.in`).
* **Helpline 2: Free Legal Aid (15100 - NALSA):** Initiates `tel:15100` or opens the NALSA legal aid portal (`nalsa.gov.in`).

### 7.7. Vernacular Language Selector (`/language`)
* Modal bottom sheet displaying all 6 languages. Selecting a language instantaneously re-renders all UI strings, re-maps speech recognition models, and updates user preferences.

### 7.8. Advocate / Lawyer Research Portal (`/lawyer`)
* **Dual Tab Interface:** Toggle between **Constitutional Articles** and **Supreme Court Case Law**.
* **Filter Controls:** Filter by Article number, keyword, and strict verification mode.
* **Provisional Enrollment Notice:** Displays advocate enrollment banner if unregistered, linking to `/lawyer/register`.

### 7.9. Bar Council Advocate Enrollment (`/lawyer/register`)
* **Registration Form:** Validates Advocate Legal Name, Bar Council Enrollment Number (e.g. `D/1420/2018`), State Bar Council selection, Practice Area, and Court.
* **Persistence:** Saves profile in secure storage and flags subsequent legal briefs with the attorney's official bar credentials.

### 7.10. Case & Constitutional Citation Verification (`/lawyer/verify`)
* Professional citation checker allowing lawyers to paste legal text and verify claims against backend statutory indices via `POST /verify/citations`.

### 7.11. Court Brief Assembler & PDF Exporter (`/lawyer/brief`)
* **Item Staging:** Advocates can add Constitution Articles and Case records directly from search results to their active brief.
* **Brief Synthesis:** Allows drafting matter titles, legal issues, advocate notes, and optional verified AI commentary.
* **PDF Engine:** Renders clean court-ready HTML templates via `expo-print` and exports via `expo-sharing`.

### 7.12. Local Inquiry History & Privacy Ledger (`/history`)
* Chronological record of legal queries stored exclusively in client-side secure storage.
* Includes one-tap "Clear All History" ensuring client-side privacy.

### 7.13. Settings Hub & Sub-Screens (`/settings/*`)
* `/settings/server`: Server URL configuration, connection testing, and Knowledge Base Bootstrap progress tracker.
* `/settings/voice`: Voice speed slider (`0.5x` to `2.0x`) and voice profile selector per language.
* `/settings/privacy`: Toggle for storing English summaries on the server, plus GDPR-style "Delete all my data" via `DELETE /users/{user_id}/data`.
* `/settings/activity`: Fetches server-stored metadata records via `GET /metadata`.
* `/settings/diagnostics`: Audit panel showing vector counts, compliance allowlists, and connectivity status.

---

## 8. Comprehensive Backend API Integration Matrix

The frontend integrates with 56 typed endpoints documented in `ANTIGRAVITY_DIRECTIONS.md`. Below is the exhaustive reference of how the frontend connects to each endpoint:

### 8.1. Server Health, Knowledge Base Setup & Ingestion
| Endpoint | Method | Frontend Client Function | Timeout | Frontend Trigger / Screen |
|---|---|---|---|---|
| `/health` | `GET` | `getHealth()` | 5000ms | App launch bootstrap in `_layout.tsx`, `/settings/server`. |
| `/setup/status` | `GET` | `getSetupStatus()` | 8000ms | Root layout check, displays `kb_empty` banner if uninitialized. |
| `/setup/bootstrap` | `POST` | `startBootstrap(params)` | 15000ms | Triggered from `/settings/server` to build knowledge vectors. |
| `/setup/jobs/{job_id}` | `GET` | `getBootstrapJob(jobId)` | 8000ms | Polling hook in `/settings/server` to track vectorization. |
| `/datasets/manual-manifest`| `GET` | `getManualManifest()` | 8000ms | Checks required CSV/JSON datasets for manual ingest. |
| `/ingest/upload` | `POST` | `uploadDataset(formData)`| 60000ms | Manual upload of legal datasets from diagnostics. |
| `/ingest/status` | `GET` | `getIngestStatus()` | 5000ms | Shows total constitution rows and case chunks in diagnostics. |

### 8.2. Multilingual Speech-to-Text & Live Voice Analysis
| Endpoint | Method | Frontend Client Function | Timeout | Frontend Trigger / Screen |
|---|---|---|---|---|
| `/languages` | `GET` | `getLanguages()` | 8000ms | Populates language matrix and STT/TTS availability. |
| `/transcribe` | `POST` | `transcribeAudio(formData)`| 30000ms | Audio transcription in `/help` and `/lawyer`. |
| `/voice/analyze` | `POST` | `voiceAnalyze(formData)` | 90000ms | Full voice query loop in `/help`. Returns transcript, legal guidance, and audio URL. |

### 8.3. Issue Grounding, Verification & Analysis Retrieval
| Endpoint | Method | Frontend Client Function | Timeout | Frontend Trigger / Screen |
|---|---|---|---|---|
| `/analyze-issue` | `POST` | `analyzeIssue(payload)` | 90000ms | Typed query submission from `/help` or sample chips on Home. |
| `/analyses/{analysis_id}` | `GET` | `getAnalysis(analysisId)` | 15000ms | Loads previously saved analysis by ID in `/settings/activity-detail`. |

### 8.4. Spoken Conversational Commands & Audio Player Endpoints
| Endpoint | Method | Frontend Client Function | Timeout | Frontend Trigger / Screen |
|---|---|---|---|---|
| `/voice/command` | `POST` | `sendVoiceCommand(formData)`| 25000ms | Spoken commands on `/help/result` (*"Read again"*, *"Download receipt"*). |
| `/tts` | `POST` | `requestTts(payload)` | 30000ms | On-demand speech synthesis for legal explanations. |
| `/audio/{audio_id}` | `GET` | `getAudioUrl(audioId)` | Stream | Audio streaming URL consumed by `LegalAudioPlayer`. |
| `/voices` | `GET` | `getVoices(lang)` | 8000ms | Fetches available TTS voice models in `/settings/voice`. |
| `/voices/{voice_id}/sample`| `GET` | `getVoiceSampleUrl(voiceId)`| Stream | Auditions sample voice audio in settings. |
| `/tts/selected` | `GET` | `getSelectedTts()` | 5000ms | Diagnostics audit for server TTS model selection. |

### 8.5. Constitutional & Case Precedent Search
| Endpoint | Method | Frontend Client Function | Timeout | Frontend Trigger / Screen |
|---|---|---|---|---|
| `/search/constitution` | `POST` | `searchConstitution(payload)`| 20000ms | Search tab in `/lawyer` (hybrid BM25 + dense vectors). |
| `/search/cases` | `POST` | `searchCases(payload)` | 20000ms | Case law search in `/lawyer` with Article filtering. |
| `/constitution/articles/{article_no}` | `GET` | `getConstitutionArticle(no)`| 8000ms | Direct article fetch when tapping Article badges. |
| `/cases/{record_id}` | `GET` | `getCaseRecord(recordId)` | 8000ms | Full case details modal in `/lawyer`. |

### 8.6. Statutory Citation Verification Suite
| Endpoint | Method | Frontend Client Function | Timeout | Frontend Trigger / Screen |
|---|---|---|---|---|
| `/verify/article` | `POST` | `verifyArticle(payload)` | 15000ms | Verifies existence and verbatim accuracy of Article text. |
| `/verify/case` | `POST` | `verifyCase(payload)` | 15000ms | Matches case name against official Supreme Court law records. |
| `/verify/citations` | `POST` | `verifyCitations(text)` | 20000ms | Bulk text scanner in `/lawyer/verify` flagging unverified citations. |

### 8.7. Digital Legal Receipt Generation
| Endpoint | Method | Frontend Client Function | Timeout | Frontend Trigger / Screen |
|---|---|---|---|---|
| `/receipt` | `POST` | `createReceipt(analysisId)` | 30000ms | Generates official PDF receipt from `/help/result`. |
| `/receipt/{receipt_id}/download` | `GET` | `getReceiptDownloadUrl(id)` | Stream | Downloads binary PDF to device filesystem cache. |

### 8.8. User Preferences, Activity Metadata & Right to Erasure
| Endpoint | Method | Frontend Client Function | Timeout | Frontend Trigger / Screen |
|---|---|---|---|---|
| `/users/{user_id}/preferences` | `GET` | `getUserPreferences(uid)` | 8000ms | Fetches remote sync preferences during bootstrap. |
| `/users/{user_id}/preferences` | `PUT` | `updateUserPreferences(uid, prefs)`| 10000ms | Saves consent, language, and theme changes. |
| `/metadata` | `GET` | `getUserMetadata(uid, limit)`| 10000ms | Lists user's legal question history in `/settings/activity`. |
| `/metadata/{metadata_id}` | `GET` | `getMetadataDetail(metaId)` | 8000ms | View detailed single question metadata. |
| `/users/{user_id}/data` | `DELETE`| `deleteUserData(uid)` | 15000ms | Right to Erasure (deletes metadata, audio, and analyses). |

### 8.9. System Diagnostics & Audit Endpoints
| Endpoint | Method | Frontend Client Function | Timeout | Frontend Trigger / Screen |
|---|---|---|---|---|
| `/compliance/allowlist` | `GET` | `getComplianceAllowlist()` | 5000ms | Displays allowed outbound network domains in Diagnostics. |
| `/compliance/report` | `GET` | `getComplianceReport()` | 5000ms | Displays audit compliance log and unauthorized call attempts. |

---

## 9. Error Handling, Fallback Hierarchy & Graceful Degradation

The frontend is architected so network or AI service failures never result in a blank screen or unhandled exception.

```
                    [User Query (Voice or Text)]
                                 │
                     Can Reach Backend Server?
                                ╱ ╲
                             Yes   No ──────────┐
                              │                 │
                  Backend STT / AI Key Configured?     │
                             ╱ ╲                │
                          Yes   No ──────┐      │
                           │             │      │
                           ▼             ▼      ▼
                [Zero-Hallucination] [Client Device TTS]  [Local Emergency Portal]
                • Verified Sources    • expo-speech voice  • Native dialer (112, 15100)
                • Citation Checks     • Offline advice     • Offline fundamental rights
                • PDF Notice Export   • Help lines banner  • Local history persistence
```

1. **Host Rewriting (`fixHost` in `src/api/client.ts`):**  
   Mobile emulators cannot connect to `localhost`. `fixHost` dynamically rewrites `localhost` or `127.0.0.1` to the active LAN IP or `10.0.2.2` (for Android emulators).
2. **Automatic Request Retries:**  
   Idempotent `GET` requests retry automatically up to 2 times with a 1000ms exponential backoff.
3. **Missing AI Secret Keys:**  
   If the backend returns `KEY_NOT_SET` or status code `403/503`, the frontend displays an informational warning banner (`banner.key_not_set`), keeps the user's inquiry text intact, and allows searching local verified sources.
4. **Speech Recognition Fallbacks:**  
   If native STT fails or the microphone is muted, the input field retains typed text and prompts the user to verify or type manually.

---

## 10. Docker & Containerized Web Production Deployment

To satisfy hackathon evaluation requirements, LegalEase builds and runs in a self-contained container using **Docker Compose**:

### 10.1. One-Command Launch
```bash
docker compose up --build
```

### 10.2. Container Architecture
1. **Stage 1 (Builder - Node 20 Alpine):**
   * Copies `mobile/package.json` and runs `npm ci --legacy-peer-deps`.
   * Executes `npx expo export -p web --output-dir dist` with `CI=1` and zero external secret keys.
2. **Stage 2 (Runner - Nginx 1.25 Alpine):**
   * Ingests the exported static bundle into `/usr/share/nginx/html`.
   * Applies custom `nginx.conf` supporting client-side single-page routing (`try_files $uri $uri/ /index.html`).
   * Binds port 80 internally, mapped to host port **3000** (`http://localhost:3000`).
   * Provides a `/health` endpoint returning `200 "healthy\n"`.

---

*This document serves as the single source of truth for the frontend implementation of LegalEase. It provides full technical parity against `ANTIGRAVITY_DIRECTIONS.md`.*
