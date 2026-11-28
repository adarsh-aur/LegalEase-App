# LegalEase

> **Voice-first, 6-language Indian legal-information mobile app built with React Native + Expo + Neomorphic UI.**  
> Talks to the Legal Assistant backend API (ANTIGRAVITY_DIRECTIONS.md v1.4, 56 endpoints).

---

## Highlights

- **Zero-Hallucination UI:** Legal answers and citations are rendered **strictly** from verified backend response fields (`final_guidance_localized`, `sources[]`, Constitution and Case records). The app never invents, predicts, or fabricates legal text.
- **No AI Keys in App:** Complete security boundary. `GROQ_API_KEY` and `HF_TOKEN` are never stored, handled, or referenced anywhere in the client app or repository.
- **Voice-First & Multilingual:** Full speech and text support in 6 Indian languages:
  - English (`en`)
  - Hindi (`hi` - हिन्दी)
  - Bengali (`bn` - বাংলা)
  - Marathi (`mr` - मराठी)
  - Kannada (`kn` - ಕನ್ನಡ)
  - Malayalam (`ml` - മലയാളം)
- **Same-Language Guarantee:** Always requests `input_lang: "auto"` and `output_lang: "same"`. The user receives guidance in the exact language they spoke or typed.
- **Neomorphic Soft-UI Theme:** Custom soft-UI design system with contrast-corrected tokens (`#0F766E`, `#002C22`, `#3A6F62`, `#F1F6F2`) matching WCAG 4.5:1 accessibility guidelines.
- **Offline Emergency Access:** Immediate one-tap access to National Emergency (`112`) and NALSA Free Legal Aid (`15100`) via system dialer, fully functioning without network or server connectivity.
- **Lawyer Research & Brief Assembly:** Search Constitution and Case precedents, inspect verbatim excerpts with provenance, verify citations against datasets, and export client-assembled PDF briefs.

---

## Project Structure

```
LegalEase/
├── ANTIGRAVITY_DIRECTIONS.md         # Backend API Contract (v1.4, 56 endpoints)
├── ANTIGRAVITY_MOBILE_APP_DIRECTIONS.md  # Mobile App Specification
├── UI.png                            # Home Screen Reference Screenshot
├── docs/
│   ├── CONTRACT_MISMATCHES.md        # Spec & environmental notes
│   └── QA_REPORT.md                  # Complete QA audit and A1–A17 acceptance report
└── mobile/                           # React Native + Expo Mobile Application
    ├── app/                          # File-based routing (expo-router)
    │   ├── _layout.tsx               # Root layout & F0 bootstrap
    │   ├── index.tsx                 # Home screen matching reference screenshot
    │   ├── onboarding.tsx            # Language selection & privacy opt-in
    │   ├── emergency.tsx             # Emergency modal (112, 15100)
    │   ├── language.tsx              # Language picker modal
    │   ├── history.tsx               # Local question history (re-fetched by ID)
    │   ├── help/                     # Citizen help flows (F1)
    │   │   ├── index.tsx             # Voice/text query screen with Hero mic
    │   │   ├── confirm.tsx           # Low-confidence transcript confirmation
    │   │   └── result.tsx            # Result view (OK, NO_SOURCES, LLM_KEY_NOT_SET)
    │   ├── lawyer/                   # Lawyer research flows (F2)
    │   │   ├── index.tsx             # Hybrid/exact Constitution & Case search
    │   │   ├── record.tsx            # Verbatim text view with provenance & TTS
    │   │   ├── verify.tsx            # Article, case, and citation verification
    │   │   └── brief.tsx             # Client-assembled brief with PDF export
    │   └── settings/                 # Settings flows (F3, F8, F9)
    │       ├── index.tsx             # Settings navigation hub
    │       ├── server.tsx            # Server URL & F9 bootstrap job tracker
    │       ├── voice.tsx             # Voice selection by language & speaking rate
    │       ├── privacy.tsx           # Data consent & Delete My Data
    │       ├── activity.tsx          # Server metadata activity log
    │       ├── activity-detail.tsx   # Detailed metadata view
    │       └── diagnostics.tsx       # Compliance allowlist & ingest status
    ├── src/
    │   ├── api/                      # API client, types, endpoints & fixHost
    │   ├── audio/                    # Voice recorder, LegalAudioPlayer, device TTS
    │   ├── i18n/                     # 6 language catalogs (en, hi, bn, mr, kn, ml)
    │   ├── state/                    # Zustand stores (settings with SecureStore)
    │   ├── theme/                    # Neomorphic tokens, recipes, typography
    │   └── ui/                       # Reusable UI primitives (NeoCard, NeoButton, MicButton...)
    └── __tests__/                    # 10 Jest test suites (27 tests)
```

---

## Quick Start (Mobile App)

### Prerequisites

- Node.js 20+ (tested on Node 22.19.0)
- npm 10+
- Expo CLI

### Setup and Running

```bash
# Navigate to the mobile project directory
cd mobile

# Install dependencies (strictly managed via Expo CLI)
npm install

# Start development server
npx expo start
```

- Press `a` for Android Emulator
- Press `i` for iOS Simulator
- Press `w` for Web preview

### Running Quality Checks & Tests

```bash
cd mobile

# Typecheck with TypeScript strict mode
npx tsc --noEmit

# Run ESLint
npx eslint .

# Run Jest unit & acceptance test suites
npx jest

# Verify Expo project configuration
npx expo-doctor

# Run contract endpoint check against backend spec
npx ts-node scripts/check-endpoints.ts
```

---

## Connecting to Backend

1. In the app, navigate to **Settings › Server & Setup**.
2. Enter your backend host URL (e.g., `http://10.0.2.2:8000` for Android emulator, or `http://<LAN-IP>:8000` for physical devices).
3. The app includes automatic loopback resolution (`fixHost`) to rewrite `127.0.0.1` and `localhost` to the reachable host IP.

---

## Known Limitations & Honest Boundaries

1. **Lawyer Briefs Assembled Client-Side:** The backend contract provides lookup and verification endpoints but does not have a dedicated brief compilation endpoint. Briefs are assembled client-side strictly from verified records.
2. **Sample Questions vs. Datasets:** Standard sample chips (*Rental deposit*, *Traffic challan*, *Consumer refund*) often lack direct Constitutional articles in the core dataset, appropriately yielding `NO_VERIFIED_CONTEXT` with legal aid guidance.
3. **Voice Engine Availability:** Groq server-side TTS covers English. Indian-language voice output relies on backend Piper/MMS models when available; otherwise, the device speech engine (`expo-speech`) is utilized.
4. **Anonymous User Identification:** The app uses randomly generated cryptographically secure anonymous user IDs (`u_<hex>`) without personal identification (names, emails, or phone numbers are never collected).

---

## License

MIT License.
