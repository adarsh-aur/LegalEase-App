# ANTIGRAVITY CLI DIRECTIONS — LegalEase Mobile App
### React Native + Expo + Neomorphism UI · talks to the Legal Assistant backend (ANTIGRAVITY_DIRECTIONS.md **v1.4**) · v1.0

> **Audience:** Antigravity CLI (autonomous coding agent). **Goal:** build a working, voice-first, 6-language mobile app named **LegalEase** that implements the end-to-end flows in §5 against the **existing backend endpoints**, in the visual theme of the supplied screenshot, rendered with a **neomorphic (soft-UI)** style.
> **Written:** 28 Nov 2026. Third-party version facts in §1.3 were checked on this date; **re-verify at build time** — never trust a pinned version from this file.
> **Companion file:** `ANTIGRAVITY_DIRECTIONS.md` (backend, v1.4). That file is the **contract**. Do **not** change the backend from this task. If the contract and reality disagree, log it in `docs/CONTRACT_MISMATCHES.md`, code defensively, and keep going.

---

## 0. Mission and non-negotiables

Build **LegalEase**: a user opens the app, chooses **"I need help"** (citizen) or **"I am a Lawyer"**, **speaks or types in Hindi, Bengali, Marathi, Kannada, Malayalam or English**, and gets an answer **in the same language**, **spoken back** in a voice they chose, with every legal citation **verified against the backend's datasets** and shown verbatim with its source.

| # | Rule (violating any = task failure) |
|---|---|
| N1 | **No AI keys in the app. Ever.** The app never asks for, stores or sends `GROQ_API_KEY`/`HF_TOKEN`. All AI goes through the backend. |
| N2 | **Zero-hallucination UI.** The app may display legal content **only** from backend response fields (`final_guidance_localized`, `sources[]`, search `results[]`, article/case lookups). The app **must not** contain, generate, summarise or "fill in" law text. The only hard-coded legal-ish content allowed: the emergency numbers in the screenshot and the fixed disclaimer. |
| N3 | **Same-language reply.** Always send `output_lang:"same"` and `input_lang:"auto"`. The language pill changes the **app's interface language only**, never the reply language. Never offer a control that forces a different reply language. |
| N4 | **Voice-first.** A mic is the primary action for both roles; every answer can be read aloud; spoken control commands work (§5.F4). |
| N5 | **Boots with the backend in any state.** No keys on the server, empty knowledge base, TTS missing, server down — each shows a clear, friendly state (§11), never a crash or blank screen. |
| N6 | **Emergency access is always one tap away** (header pill + home strip → `tel:` links), works offline. |
| N7 | **Disclaimer always visible:** home footer, every result screen, every receipt. Exact English: *"This is legal information, not legal advice."* (translated per §9). |
| N8 | **Privacy:** random `user_id`, consent before metadata is stored, *Delete my data* in Settings, no analytics/ads SDKs, never log transcripts or answers. |
| N9 | **Accessible:** screen-reader labels in the user's language, ≥ 48 dp targets, text contrast ≥ 4.5:1, works at 200 % font scale (§3.8). Neomorphism's low contrast is a known risk — the rules in §3.8 are mandatory. |
| N10 | **Original code**, TypeScript strict, in the same public GitHub repo as the backend under `mobile/` (hackathon rule: public repo, original code, ≥ 300 lines — this app will be thousands). The backend's `docker-compose.yml` + web main screen stay untouched. |

---

## 1. Inputs, assumptions, verified facts

### 1.1 Backend contract
- Source of truth: `ANTIGRAVITY_DIRECTIONS.md` v1.4 — 56 endpoints, base `http://127.0.0.1:8000`. §6 below maps each one the app uses to a screen.
- The backend runs separately (Docker). The app takes its base URL from `EXPO_PUBLIC_API_BASE_URL` with a Settings override (§7.2).

### 1.2 Design reference (the screenshot — "LegalEase" home, light theme)
Elements, top to bottom: **header** (logo tile with scales icon + wordmark "LegalEase"; right side a red **emergency pill** "112 · 15100" with siren icon, and a white **language pill** "English ▾" with globe icon) · **title** "LegalEase" (large, dark green) · subtitle *"Understand your legal problem and what to do next."* · section label **WHO ARE YOU?** · two large rounded cards: **"I need help"** (teal tile with white mic icon; *"Tell us what happened in your language. We explain your rights and next steps."*) and **"I am a Lawyer"** (mint tile with teal scales icon; *"Fast research, ranked cases and cited briefs."*) · section label **TRY A SAMPLE:** · three mint-outlined chips with mic icon: **Rental deposit · Traffic challan · Consumer refund** · **emergency strip** (light red): *"112 — Police / Ambulance · 15100 — Free legal aid (NALSA)"* · footer with shield-check icon: *"This is legal information, not legal advice."*

### 1.3 Verified facts (checked 28 Nov 2026 — re-verify)
- **Expo SDK 55** (RN 0.83, React 19.2) was the end of the Old Architecture: **New Architecture only**; **`expo-av` was removed** → use **`expo-audio`** (and `expo-video`). SDK 56 (May 2026, RN 0.85) and a later SDK 57 exist; an **SDK 56 Hermes V1 memory regression** with `react-native-worklets`/`reanimated` is fixed in SDK 57 → **do not target SDK 56**. SDK 58 was in beta (RN 0.88 RC) in Sep 2026 → **don't use a beta**. → Use the **latest stable SDK** (`npm view expo version`; expect 57.x) and install packages **only** with `npx expo install` so versions match the SDK.
- Expo's blog notes the Expo Go store build and the `create-expo-app` default template can lag the newest SDK. If Expo Go on your device doesn't match the project's SDK, use a **development build** (`npx expo run:android` / `run:ios`, or EAS dev build). Don't downgrade the SDK to fit Expo Go.
- React Native **`boxShadow`** style prop: **New Architecture only**, accepts **multiple shadows** and **`inset`**; outset shadows need **Android 9+**, inset shadows **Android 10+**. This is how neomorphism is built here (§3.3) — **no shadow libraries needed**.
- Backend facts that shape the app: Groq text-to-speech covers only English/Arabic, so **Indian-language voice output comes from backend Piper/MMS voices when available, else the device's speech engine** (`client_tts_required:true`). Kannada TTS is *conditional*. See §8.

---

## 2. Stack (fixed)

| Concern | Choice |
|---|---|
| Framework | **Expo (latest stable SDK)** + **React Native (New Arch)** + **TypeScript strict** |
| Navigation | **expo-router** (file-based) |
| State | **zustand** (+ `persist` to **expo-secure-store** for small settings) · server state via a thin `fetch` client (§7), no heavy data library |
| Voice in | **expo-audio** (record `.m4a`) |
| Voice out | server audio via **expo-audio** player; fallback **expo-speech** (device TTS) |
| Icons | **lucide-react-native** + `react-native-svg` (matches the screenshot's icon style) |
| Animation | **react-native-reanimated** (installed via `expo install`), **expo-haptics** |
| Files/share | `expo-file-system`, `expo-sharing`, `expo-document-picker` (dataset upload in Setup) |
| Other | `expo-localization`, `expo-linking` (`tel:`), `expo-constants`, `expo-build-properties`, `expo-linear-gradient` (Android < 10 fallback) |
| Fonts | one rounded geometric sans for Latin (see §3.5) via `@expo-google-fonts/*` + `expo-font`; **system fonts for Indic scripts** |
| Tests | `jest-expo`, `@testing-library/react-native`, **Maestro** (optional e2e) |

```bash
# from the repo root (the backend lives in the same repo)
npx create-expo-app@latest mobile --template default   # then: cd mobile; read the SDK from package.json
npx expo install expo-router expo-audio expo-speech expo-secure-store expo-crypto expo-localization expo-linking \
  expo-constants expo-device expo-print expo-build-properties expo-haptics expo-font expo-file-system expo-sharing \
  expo-document-picker expo-linear-gradient react-native-svg react-native-reanimated react-native-safe-area-context
npm i zustand lucide-react-native
npm i -D jest-expo @testing-library/react-native @types/react typescript eslint
npx expo-doctor        # must be clean
```
Remove the template's demo screens/assets you don't use. **Light theme only**: `"userInterfaceStyle":"light"` in `app.json`.

---

## 3. Design system — neomorphic "LegalEase" theme

### 3.1 Colours (sampled from the screenshot)
| Token | Hex | Use |
|---|---|---|
| `primary` | `#0F766E` | mic tile, logo tile, primary buttons, active states (teal) |
| `primaryTint` | `#ECFDF5` | lawyer tile, selected chip fill, soft highlights |
| `ink` | `#002C22` | titles, strong text |
| `inkMuted` | **`#3A6F62`** | body/secondary text. *Screenshot value `#4C8375` measures only **3.99:1** on `bg` (fails the 4.5:1 rule in §3.8), so it is darkened to `#3A6F62` = **5.29:1**, same hue.* |
| `label` | **`#3F7A6C`** | uppercase section labels (WHO ARE YOU?). *Screenshot `#639386` = 3.18:1 (fails at 14 dp); `#3F7A6C` = **4.56:1**.* |
| `bgScreenshot` | `#F8FAF8` | screenshot page background (reference) |
| `bg` | **`#F1F6F2`** | **actual app background & card surface** — see note |
| `dangerBg` | `#FEF2F2` | emergency pill/strip fill |
| `dangerInk` | `#9F0712` | emergency text/icon |
| `dangerBorder` | `#FECACA` | emergency outline *(approximate — eyeball against the screenshot)* |
| `outline` | `#BFD9D2` | chip/card hairline *(approximate)* |
| `highlight` | `rgba(255,255,255,0.95)` | neomorphic light shadow |
| `shade` | `rgba(15,60,50,0.16)` | neomorphic dark shadow (green-tinted grey, not black) |
| `success` / `warning` | `#0F766E` / `#B45309` | VERIFIED badge / "unverified removed" notice |

> **Why `bg` ≠ screenshot:** neomorphism needs the surface colour to equal the page colour and a **visible white highlight**. On `#F8FAF8` a white highlight is nearly invisible, so the app uses `#F1F6F2`. Keep both tokens; flipping `theme.bg` to `bgScreenshot` must be a **one-line change**. Hue, layout, icons, copy and radii still follow the screenshot.

### 3.2 Shape, spacing, type scale
- **Radii:** cards 28 · icon tiles 20 · chips/pills 999 · inputs 20 · mic hero 999.
- **Spacing scale (dp):** 4, 8, 12, 16, 20, 24, 32. Screen horizontal padding 20. Card inner padding 20.
- **Type (Latin display font; sizes before user font-scaling):** Title 36/40 bold · H2 22/28 bold · Body 17/24 regular · Caption 14/20 · Section label 14/16 **bold, uppercase, letter-spacing 0.6** · Button 17 semibold.

### 3.3 Neomorphism recipes (use RN `boxShadow` — array form)
```ts
// src/theme/neo.ts
import { ViewStyle, Platform } from 'react-native';
import { theme } from './tokens';

const sh = (d: number, blur: number) => ([
  { offsetX:  d, offsetY:  d, blurRadius: blur, color: theme.shade },        // dark, bottom-right
  { offsetX: -d, offsetY: -d, blurRadius: blur, color: theme.highlight },    // light, top-left
]);

export const neo = {
  raised:   { backgroundColor: theme.bg, boxShadow: sh(8, 16) } as ViewStyle,   // cards, hero mic
  raisedSm: { backgroundColor: theme.bg, boxShadow: sh(4, 8)  } as ViewStyle,   // chips, pills, tiles
  flat:     { backgroundColor: theme.bg, borderWidth: 1, borderColor: theme.outline } as ViewStyle, // list rows (perf)
  pressed:  { backgroundColor: theme.bg, boxShadow: [                           // INSET — pressed/selected/input
    { offsetX:  4, offsetY:  4, blurRadius: 8, color: theme.shade,     inset: true },
    { offsetX: -4, offsetY: -4, blurRadius: 8, color: theme.highlight, inset: true },
  ] } as ViewStyle,
};
// Android < 10 cannot draw inset shadows → fall back to `flat` + a 2-stop LinearGradient overlay for "pressed".
export const supportsInset = !(Platform.OS === 'android' && Number(Platform.Version) < 29);
```
- **Where shadows go:** hero elements only (role cards, mic, chips, header pills, primary buttons, inputs). **Long lists and result rows use `neo.flat`** — many large shadows hurt scroll performance.
- **States:** default = `raised`; pressed (and *selected* chip/tab, *focused* input) = `pressed`; disabled = `flat` at 55 % opacity; *recording* mic = `pressed` + pulsing ring.
- **Primary buttons / icon tiles** are solid `primary` with a *raised* shadow (dark shadow tinted `rgba(15,118,110,0.35)`), white icon/text.
- Reduced motion (`AccessibilityInfo.isReduceMotionEnabled`) → no pulse, no spring; swap states instantly.

### 3.4 Component primitives (build these first, in `src/ui/`)
| Component | Props (minimum) | Notes |
|---|---|---|
| `NeoCard` | `variant:'raised'\|'pressed'\|'flat'`, `onPress?`, `children` | radius 28; whole card is the touch target when `onPress` |
| `NeoIconTile` | `icon`, `tone:'primary'\|'tint'`, `size=64` | the mic/scales tiles |
| `NeoButton` | `label`, `icon?`, `tone:'primary'\|'neutral'\|'danger'`, `loading?` | min height 52 |
| `NeoChip` | `label`, `icon?`, `selected?`, `onPress` | sample chips, language chips, filter chips |
| `NeoPill` | `icon`, `label`, `tone`, `onPress` | header emergency + language pills |
| `NeoInput` | `value`, `onChangeText`, `placeholder`, `multiline?`, `rightSlot?` | uses `pressed` look (inset) |
| `NeoSegmented` | `options`, `value`, `onChange` | Cases / Constitution tabs |
| `NeoSlider` / `NeoToggle` | | speaking rate, auto-play |
| `MicButton` | `state:'idle'\|'recording'\|'processing'\|'disabled'`, `onPress`, `size=96\|120` | hero; waveform/pulse while recording; haptic on start/stop |
| `VerifiedBadge` | `status:'VERIFIED'\|'UNVERIFIED'` | check icon + text, never colour-only |
| `Banner` | `tone:'info'\|'warn'\|'danger'`, `text`, `action?` | key-not-set, offline, etc. |
| `ScreenHeader` | | logo + `NeoPill` emergency + `NeoPill` language (screenshot header) |
| `SourceCard` | `kind`, `title`, `excerpt`, `provenance` | verbatim excerpt, selectable |
| `EmergencySheet` | | bottom sheet with two `tel:` rows |

### 3.5 Typography and scripts
- **Latin display font:** a rounded geometric sans close to the screenshot (e.g. **Outfit** or **Plus Jakarta Sans** via `@expo-google-fonts/…`; pick one, load with `expo-font`, hold the splash until loaded).
- **Hindi/Marathi (Devanagari), Bengali, Kannada, Malayalam:** use the **platform system font** (Android ships Noto; iOS has system Indic fonts) — do **not** bundle large fonts. Set `lang`-appropriate `fontFamily: undefined` for these, increase line-height by ~15 % (Indic scripts clip with tight leading), and **test every screen in all six scripts** for clipped glyphs.
- Never uppercase-transform Indic text (`textTransform:'uppercase'` only for Latin labels).

### 3.6 Icons (lucide)
`Siren` (emergency), `Scale` (lawyer/logo), `Mic`, `MicOff`, `Globe`, `ChevronDown`, `ShieldCheck` (disclaimer / verified), `Volume2`, `Square` (stop), `RotateCcw` (read again), `FileText` (receipt), `Search`, `BadgeCheck`, `TriangleAlert`, `Settings`, `Trash2`, `Phone`. Stroke width 2, size 22–26.

### 3.7 Motion and haptics
Press: scale 0.98 + shadow swap (120 ms). Mic recording: soft pulse ring (1.2 s loop) + live level bars from `recorder` metering if available. Screen transitions: default stack. Haptics: light on tap of cards/chips, medium on record start/stop, success on result, warning on `NO_VERIFIED_CONTEXT`.

### 3.8 Accessibility rules for a low-contrast style (mandatory)
1. Text/background contrast ≥ **4.5:1**. Pre-checked for the tokens in §3.1 on `bg #F1F6F2`: `ink` 13.9 · `inkMuted` 5.29 · `label` 4.56 · `primary` text 5.01 · white-on-`primary` 5.47 · `dangerInk` on `dangerBg` 7.64. If you change any colour, re-run the contrast test (§12 #5) and darken (keep hue) until it passes.
2. **Shape is never the only cue:** selected states also change text weight/icon; every status has an icon **and** a word (badges).
3. Minimum touch target **48×48 dp**; spacing ≥ 8 dp between targets.
4. Every control has `accessibilityRole`, `accessibilityLabel` **in the UI language**, and state (`selected`, `busy`, `disabled`). The mic button announces "Recording, tap to stop".
5. Layout survives **200 % font scale** (no clipped cards; use `minHeight`, not fixed `height`). Support `allowFontScaling` everywhere.
6. Results region uses `accessibilityLiveRegion="polite"` so a screen reader announces the answer.

---

## 4. Project structure (inside the existing repo)

```
<repo>/
├─ (backend files …)            # untouched
└─ mobile/
   ├─ app.json  package.json  tsconfig.json  .env.example  README.md
   ├─ app/                                   # expo-router screens
   │  ├─ _layout.tsx                          # providers, fonts, bootstrap (F0)
   │  ├─ index.tsx                            # HOME — role select (the screenshot)
   │  ├─ language.tsx                         # modal: pick UI language
   │  ├─ emergency.tsx                        # modal/sheet: 112 · 15100
   │  ├─ onboarding.tsx                       # first run: privacy opt-in + language
   │  ├─ help/{index,confirm,result}.tsx      # citizen flow (F1)
   │  ├─ lawyer/{index,record,verify,brief}.tsx   # lawyer flow (F2)
   │  └─ settings/{index,voice,privacy,activity,server,diagnostics}.tsx   # F3, F5, F9
   ├─ src/
   │  ├─ api/{client.ts,types.ts,endpoints.ts,errors.ts}   # §7
   │  ├─ audio/{recorder.ts,player.ts,clientTts.ts}        # §8
   │  ├─ i18n/{index.ts,en.json,hi.json,bn.json,mr.json,kn.json,ml.json}   # §9
   │  ├─ state/{session.ts,settings.ts,analysis.ts}        # zustand
   │  ├─ theme/{tokens.ts,neo.ts,typography.ts}            # §3
   │  ├─ ui/*.tsx                                          # §3.4 primitives
   │  └─ features/{citizen,lawyer,voice,setup}/*           # screen logic + hooks
   ├─ __tests__/                                           # §12
   └─ maestro/                                             # optional e2e flows
```

---

## 5. End-to-end user flows

Conventions: `BASE` = the backend base URL (§7.2). Every request sends `X-Client: legalease-mobile/<version>` (harmless) and the app logs `X-Request-ID` from responses (never bodies). `uid` = the app's random `user_id` (§10). "Reply language" = `reply_lang` from the response.

### F0 — Launch → ready (every cold start)
1. Hold the splash until fonts + persisted settings are loaded.
2. Create `uid` if missing (`u_` + 16 random hex chars via `expo-crypto`). Resolve `BASE` (§7.2).
3. `GET BASE/health` (4 s timeout). **Fails** → open **Server screen** (F9) with *Retry* and *Edit server address*. **OK** → continue.
4. In parallel: `GET BASE/setup/status` and `GET BASE/languages`; cache both. `GET BASE/users/{uid}/preferences` (defaults if none).
5. Derive banners (shown on Home under the header, dismissible per session):
   - `keys.GROQ_API_KEY == "not_set"` → *Info*: "Voice typing and AI answers on the server are switched off (a key isn't set). You can still search verified sources." (translated)
   - `kb.ready == false` → *Warn*: "The legal knowledge base is empty." + **Set up** button → F9.
   - `features.tts_server.available == false` or `/health.tts_ready[lang] == false` → no banner; the player silently uses device voice (§8.4).
6. **First run only** → `onboarding`: (a) choose interface language (default from `expo-localization` if it is one of the 6, else English); (b) **privacy opt-in** (off by default): "Save a short English summary of my questions to improve the service. No personal identifiers are kept. I can delete it any time." → `PUT BASE/users/{uid}/preferences {consent_to_store, default_lang}`.
7. Land on **Home**.

**Acceptance:** with the backend stopped, the app opens to the Server screen (no crash, no spinner loop). With the backend up but keys unset, Home renders with the info banner.

### F-Home — Home (matches the screenshot exactly)
- **Header:** logo tile + "LegalEase"; **emergency pill** "112 · 15100" (opens `emergency` sheet); **language pill** (opens `language` modal).
- Title, subtitle, **WHO ARE YOU?**, card **I need help** → `/help`, card **I am a Lawyer** → `/lawyer`.
- **TRY A SAMPLE:** three chips (*Rental deposit*, *Traffic challan*, *Consumer refund*) → run sample via F1 text path (see F1-sample).
- **Emergency strip** (tap → emergency sheet) and footer disclaimer with shield icon.
- Language pill shows the native name ("English", "हिन्दी", …). Changing it re-renders all UI strings immediately (§9) and saves `default_lang` via `PUT /users/{uid}/preferences`.

### F1 — Citizen: "I need help" (voice-first)
Screen `/help`: title *"Tell us what happened"*, hint *"Speak or type in English, हिन्दी, বাংলা, मराठी, ಕನ್ನಡ or മലയാളം. We'll reply in the same language."*, hero **MicButton** (120 dp), a multiline **NeoInput** with a send button, and the three sample chips.

**State machine**
```
IDLE ──tap mic──▶ RECORDING ──tap/stop/60 s──▶ PROCESSING ──▶ ┬─ OK ─────────────▶ RESULT
  ▲                                                         ├─ NEEDS_CONFIRMATION ─▶ CONFIRM ─yes─▶ ANALYZING ─▶ RESULT | NO_VERIFIED_CONTEXT
  └──────────────── new question / error / cancel ──────────┴─ NO_VERIFIED_CONTEXT ▶ NO_SOURCES
```

**Voice path (primary)**
1. Tap mic → request mic permission (`AudioModule.requestRecordingPermissionsAsync`). Denied → `Banner` with *Open settings* + keep the text box usable.
2. Record `.m4a` (§8.1), min 1 s, max 60 s, level meter animates the mic. Haptic on start/stop. Cancel = swipe-down or **Cancel** link.
3. **`POST BASE/voice/analyze`** — multipart: `audio` (`voice.m4a`), `user_id=uid`, `confirm_low_confidence=true`, `speak=true` (omit `voice_id` — the server uses the user's saved voice for the detected language). Timeout 90 s. Show rotating status text (*"Listening back…" → "Checking verified sources…" → "Preparing your answer…"*) — time-based only; the backend gives no progress.
4. Handle by `status`:
   - **`OK`** → store the analysis (§10) → **RESULT**. If `spoken` is present and `prefs.auto_play && prefs.voice_output_enabled` → play `spoken.audio_url` (§8.3). If `spoken` is `null` and `client_tts_required` is true → device speech (§8.4).
   - **`NEEDS_CONFIRMATION`** → **CONFIRM** screen (`/help/confirm`): shows `transcript` (editable), the detected language's native name, and the question *"Is this what you said?"* Buttons: **Yes, continue** → `POST BASE/analyze-issue` `{user_id, transcript_id, input_lang:"auto", output_lang:"same", consent_to_store}` (if the user **edited** the text, send `text` instead of `transcript_id`); **Record again**; **Cancel**. Rationale: a wrong transcript means wrong law — never skip this screen.
   - **`NO_VERIFIED_CONTEXT`** → **NO_SOURCES** view (below).
   - **`LLM_KEY_NOT_SET`** → degraded view: show `message_localized`, then any `sources[]` (verbatim) — no guidance card.
5. After an analysis that returned no `spoken` audio (e.g. via the confirm path), generate speech: **`POST BASE/tts`** `{text: final_guidance_localized + " " + disclaimer_localized, lang: reply_lang, user_id: uid, format:"wav"}` → play `audio_url`; on `503 TTS_UNAVAILABLE_FOR_LANG` use device speech.

**Text path**
1. User types (any of the 6 languages) → send icon → **`POST BASE/analyze-issue`** `{user_id, text, input_lang:"auto", output_lang:"same", consent_to_store}`. Timeout 60 s. Empty/very short (< 3 chars) text is blocked client-side.
2. Same result handling; speech via step 5 above if auto-play is on.

**F1-sample (the three chips)**
Tap → fill the input with a sample question **in the current interface language** (authored per §9; English sources: *"My landlord is not returning my rental deposit."* · *"I received a traffic challan that I think is wrong."* · *"A shop refused to refund me for a defective product."*) → run the text path. Mark the result with a small *"Sample question"* tag.
> ⚠ **Expect `NO_VERIFIED_CONTEXT` or only tangential Articles for these three samples.** The backend knowledge base is the Constitution + Supreme Court judgments; tenancy, Motor Vehicles Act and Consumer Protection Act questions are largely outside it. The UI must handle that gracefully (NO_SOURCES view) and **must not** fake an answer. Keep chips configurable in `src/features/citizen/samples.ts` so rights-based samples (e.g. *arrested without being told why*, *land taken by force*) can replace them if the demo needs a stronger answer.

**RESULT screen (`/help/result`)** — top to bottom:
1. Header with back arrow; a chip showing the reply language's native name.
2. *(conditional)* Banners: `lang_fallback` ("We weren't sure of your language"), `verification_report.dropped_items > 0` ("Some statements were removed because they couldn't be verified").
3. **Guidance card:** `final_guidance_localized` (selectable). Label under it: *"AI-generated explanation — every citation below was checked against the source datasets."*
4. **Player bar:** ▶/⏸ , ⏹ , ↻ *Read again*, speed − / +, **Voice** (opens voice picker, F3). Speaks `final_guidance_localized` + `disclaimer_localized` only — **never** the Sources block.
5. **"Why this answer"** (collapsible): from `constitutional` (Schema A: `issue_summary`, `applicable_articles[].article_no/relevance/supports_user`, `rights_analysis`, `limitations`, `confidence`) and `precedent` (Schema B: `cases_cited[].case_title/year/holding/relevance`, `revalidated_conclusion`, `suggested_next_steps[]`, `limitations`, `confidence`). Render `confidence` as text + icon. Article numbers stay ASCII digits.
6. **Sources** — one `SourceCard` per `sources[]` item: `kind`, `article_no`/case title, **verbatim `excerpt`**, `VerifiedBadge`, small provenance line `source_repo@revision(7)`. Tap → **Record detail** (F2-detail) using `GET /constitution/articles/{article_no}` or `GET /cases/{record_id}`.
7. `currency_notice` as caption (translated by the server's i18n only if provided; otherwise show as-is).
8. `disclaimer_localized` (fallback: UI-language disclaimer string).
9. Actions: **Download receipt** (F5) · **New question** · **🎙 Voice command** (F4) · always-visible **Free legal aid — 15100** button (`tel:15100`).

**NO_SOURCES view:** icon + the server's `final_guidance_localized` (the fixed refusal string — never rewrite it) + disclaimer + two buttons: **Call 15100 (free legal aid)** and **Try asking differently** (back to input with the text kept). Haptic: warning.

### F2 — Lawyer: research → verify → brief
Screen `/lawyer`: title *"Legal research"*, **NeoSegmented** (**Cases** | **Constitution**), search box with **mic dictation** and **Search** button, an *Articles filter* chip input (type `21`, `22A` → chips; Cases tab only), a *"Verified sources only"* toggle (default on, locked on for production), and a client-side **Year/Court** filter sheet.

**F2-search**
- **Dictation:** mic → record → `POST BASE/transcribe` (multipart: `audio`; omit `language` → auto) → put `text` in the search box; if `needs_confirmation` show it highlighted so the lawyer corrects it before searching.
- **Cases tab:** `POST BASE/search/cases` `{query, lang:"auto", mode:"hybrid", top_k:10, articles:[…], min_score:0.45, verified_only:true}`.
- **Constitution tab:** `POST BASE/search/constitution` `{query, lang:"auto", mode:"hybrid", top_k:10, min_score:0.45, verified_only:true}`. If the query is a bare Article number (`/^\d+[A-Z]?$/`) use `mode:"exact"` **or** go straight to `GET BASE/constitution/articles/{n}`.
- **Ranked list:** sort by `score` desc; each row = `NeoCard flat`: title (case title + year + court, or "Article 21 — <title>"), 3-line verbatim snippet, score bar (`score` as %) with text, `VerifiedBadge`. Show `dataset_as_of` and `dropped_unverified` count ("2 unverified results hidden") under the list.
- Empty results → "No verified match in the dataset" (**not** "no such law exists").
- `412 COLLECTION_EMPTY` → Banner "Knowledge base is empty" + **Set up** (F9).

**F2-detail (`/lawyer/record`)**
- Case: `GET BASE/cases/{record_id}`; Article: `GET BASE/constitution/articles/{article_no}` → full verbatim text, provenance (`source_repo`, `revision`, `row_ref`), integrity flag (`integrity_ok`), `dataset_as_of`. Buttons: **Copy citation**, **Add to brief**, **Verify this** (jumps to F2-verify prefilled), **Read aloud** (`POST /tts` with the verbatim text, `lang` = `en`).
- 404 `ARTICLE_NOT_FOUND` / `CASE_RECORD_NOT_FOUND` → "Not in the verified dataset" (never "does not exist").

**F2-verify (`/lawyer/verify`) — the fact-checker**
Three tabs, all calling the anti-hallucination API:
1. **Article** — inputs `article_no` + optional pasted quote → `POST BASE/verify/article` `{article_no, claimed_text?}`. Result: exists / not found; if a quote was given: ✔ *verbatim* or ✖ *not verbatim* with `similarity` and `closest_text` (the real text) shown for comparison.
2. **Case** — `case_title` + optional `year` + optional quote → `POST BASE/verify/case` → `matches[]` with similarity; if none: "Not found in the verified dataset" (explain that famous cases may still be absent from this dataset).
3. **Paste text** — a large box; **Check** → `POST BASE/verify/citations` `{text}` → backend scans for `Article <n>` mentions; show `all_verified`, per-article status, and **`unverified_mentions` highlighted in red** (use text + icon, not colour alone).

**F2-brief (`/lawyer/brief`) — "cited briefs" (client-side assembly)**
- The backend has **no brief endpoint** (see §14). The app assembles a brief **only from verified records the lawyer added** (`Add to brief`), in this fixed template: *Matter title (typed by user) → Issue (typed by user) → Authorities: for each record — citation line, **verbatim excerpt**, provenance, `dataset_as_of` → Notes (typed by user) → Disclaimer.* **No AI-written text is inserted by the app.** (Optional, clearly labelled: *"Insert AI-generated analysis"* runs `POST /analyze-issue` on the Issue text and appends `final_guidance_localized` under a heading *"AI-generated summary (citations verified)"*.)
- Export: render to PDF with `expo-print` (add via `npx expo install expo-print`) → `expo-sharing`. Preview screen before export. The **Disclaimer** line is mandatory in the output.

### F3 — Voice choice & preferences (`/settings/voice`)
1. `GET BASE/languages` + `GET BASE/voices?lang=<code>` per language (lazy, on expanding a language row). Show only `available:true` voices; show `name`, `gender`, `engine`, and a **commercial-use** note when `commercial_ok:false`.
2. **Preview:** `GET BASE/voices/{voice_id}/sample` → play (audio/wav). (Use the same player as §8.3; it needs `Accept` default and the **absolute** URL.)
3. **Select:** `PUT BASE/users/{uid}/preferences` with `voice_by_lang:{<lang>:<voice_id>}` — `422 VOICE_LANG_MISMATCH` / `404 VOICE_NOT_FOUND` → toast and revert.
4. Other controls (same `PUT`): **speaking rate** slider 0.8–1.25 (step 0.05), **Read answers aloud automatically** (`auto_play`), **Voice output** (`voice_output_enabled`).
5. Languages with **no server voice** (`client_tts_required` / empty list; Kannada is *conditional*): show a note *"This language uses your phone's built-in voice"* and a **device voice picker** (from `Speech.getAvailableVoicesAsync()` filtered to the locale; save the chosen `voiceIdentifier` locally, §8.4). If the device has none: *"No voice installed for <language> on this phone. Install one in system settings."* — never fake it.

### F4 — Spoken commands (hands-free control)
On the Result screen and the Player bar, a small **🎙 Command** button (press-and-hold) records a short clip → `POST BASE/voice/command` multipart `{audio, user_id=uid, auto_route=false}` → act on `intent`:
| `intent` | App action | Extra API call |
|---|---|---|
| `READ_AGAIN` | replay the current answer audio from the start | — |
| `STOP` | stop playback | — |
| `SLOWER` / `FASTER` | apply `action_result.speaking_rate` (server already saved it) and re-speak the current answer at the new rate via `POST /tts` with `speaking_rate` | `POST /tts` |
| `CHANGE_VOICE` | open the voice sheet preselected by `slots.gender`/`slots.name` | — |
| `GENERATE_RECEIPT` | run F5 | `POST /receipt` |
| `NEW_QUESTION` | go to `/help` ready to record | — |
| `HELP` | play `spoken_ack_audio_url` and show a cheat-sheet sheet of the commands | — |
| `LEGAL_QUERY` | treat the `transcript` as a new question: `POST /analyze-issue` with `text=transcript` | `POST /analyze-issue` |
| `UNKNOWN` | toast "Didn't catch that" | — |
Always play `spoken_ack_audio_url` if present (the server acknowledges in the user's language), else device speech of `spoken_ack_text`.

### F5 — Receipt (PDF)
1. On Result: **Download receipt** → `POST BASE/receipt` `{analysis_id}` → `201 {receipt_id, download_url}`.
2. Download the PDF to the app cache (`download_url`; if its host is `127.0.0.1`/`localhost` while `BASE` is not, **rewrite the host to BASE's host** — see §7.4) using the current `expo-file-system` API for the installed SDK.
3. Verify the file starts with `%PDF-` (read the first 5 bytes) → open the share sheet via `expo-sharing` (`mimeType:'application/pdf'`). `404` → "Receipt not found, try again".
4. Works for `NO_VERIFIED_CONTEXT` analyses (the receipt states no guidance was given).

### F6 — History (local, on-device)
- Keep the last 20 `{analysis_id, timestamp, reply_lang, first 60 chars of the *answer title*}` locally (**not the full text**; the text is re-fetched with `GET BASE/analyses/{analysis_id}` when opened → Result screen). 404 `ANALYSIS_NOT_FOUND` → remove the entry and tell the user it has expired.
- Settings → *Clear history*.

### F7 — Emergency (always)
`emergency` sheet: two large rows — **112 — Police / Ambulance** and **15100 — Free legal aid (NALSA)** — each opens `tel:` via `Linking.openURL`. Reachable from the header pill, the Home strip and the Result screen. Needs no network. If `tel:` can't open (tablet/simulator) → show the number as selectable text.

### F8 — Settings → Privacy & data (`/settings/privacy`, `/settings/activity`)
- **Save English summaries** toggle (`consent_to_store`), **Keep my original words** toggle (`store_original_text`, default off) → `PUT /users/{uid}/preferences`.
- **My activity (English log):** `GET BASE/metadata?user_id=uid&limit=20` → list `english_summary`, `topic_category`, `detected_language_name_en`, time. Tap → `GET BASE/metadata/{metadata_id}`. Purpose: transparency (the user sees exactly what is stored).
- **Delete all my data:** confirm dialog → `DELETE BASE/users/{uid}/data` → show the returned counts → clear local history, keep the app usable (`uid` is regenerated).

### F9 — Server & setup (`/settings/server`, `/settings/diagnostics`) — for first run, demos, judges
1. **Server address:** text field (default per §7.2), **Test** → `GET /health`; save to settings.
2. **Status:** `GET /setup/status` → render key chips (`set`/`not_set`), features table (available / needs key / client-side), KB counts.
3. **Set up knowledge base:** `POST BASE/setup/bootstrap` `{max_case_chunks:2000, max_constitution_rows:null, select_models:"auto"}` → `202 {job_id}` → poll `GET BASE/setup/jobs/{job_id}` every 2 s → progress bar + step list (`skipped … needs key` shown plainly; `needs_manual` → show **Manual datasets**). `409 JOB_RUNNING` → attach to the running job.
4. **Manual datasets (fallback):** `GET BASE/datasets/manual-manifest` → list each dataset with its **URL** (tap-to-open) and `present/missing`. **Upload** via `expo-document-picker` → `POST BASE/ingest/upload` multipart (`file`, `dataset_id`, `kind`, `source_url`, `licence`) → show chunks added or the error (`422 PROVENANCE_REQUIRED`, `DATASET_FAILED_GATES`, `413`, `415`).
5. **Diagnostics (`/settings/diagnostics`):** `GET /compliance/allowlist`, `GET /compliance/report` (show `violations` — must be empty), `GET /ingest/status`, `GET /tts/selected`. Read-only. Hidden behind tapping the app version 7 times.

---

## 6. Endpoint ↔ app map (every endpoint the app calls, with its function and explicit URL)

URLs show the default host `http://127.0.0.1:8000`; in the app replace it with `BASE` (§7.2). Request/response bodies are exactly those in `ANTIGRAVITY_DIRECTIONS.md` v1.4 §6 — the endpoint number is the cross-reference.

| # | Method | URL | Used in | What it does for the app | Key errors to handle |
|---|---|---|---|---|---|
| 1 | GET | `http://127.0.0.1:8000/health` | F0, F9 | Is the server up and ready? Gate for the whole app; reads `tts_ready[lang]`. | network/timeout → Server screen |
| 49 | GET | `http://127.0.0.1:8000/setup/status` | F0, F9 | Which keys are set (never values), which features work/degrade, KB readiness → drives banners. | — |
| 50 | POST | `http://127.0.0.1:8000/setup/bootstrap` | F9 | One-click first-run: picks datasets, ingests, (if key set) selects models/TTS. | 409 `JOB_RUNNING` |
| 51 | GET | `http://127.0.0.1:8000/setup/jobs/{job_id}` | F9 | Progress of the bootstrap job (poll every 2 s). | 404 `JOB_NOT_FOUND` |
| 52 | GET | `http://127.0.0.1:8000/datasets/manual-manifest` | F9 | The "download these files yourself" list with URLs + present/missing. | — |
| 54 | POST | `http://127.0.0.1:8000/ingest/upload` | F9 | Upload a dataset file picked on the phone and ingest it. | 413, 415, 422 `PROVENANCE_REQUIRED` / `DATASET_FAILED_GATES` |
| 23 | GET | `http://127.0.0.1:8000/languages` | F0, F3 | The 6 languages and what each supports (stt/tts) → language/voice UI. | — |
| 13 | POST | `http://127.0.0.1:8000/transcribe` | F2 dictation | Speech → text (auto language). Lawyer dictates a query. | 413, 415, 422, 503 `KEY_NOT_SET` |
| 20 | POST | `http://127.0.0.1:8000/analyze-issue` | F1 text/confirm, F4, F2 brief | Full pipeline on text or `transcript_id`; replies in the user's language; verification-gated. | 412 `NOT_READY`, 422, 502, status `NO_VERIFIED_CONTEXT` / `LLM_KEY_NOT_SET` |
| 39 | POST | `http://127.0.0.1:8000/voice/analyze` | F1 voice | One call: audio in → answer → spoken answer. May return `NEEDS_CONFIRMATION`. | 412, 413, 415, 503 |
| 38 | POST | `http://127.0.0.1:8000/voice/command` | F4 | Understands spoken control commands (closed intent set) in any of 6 languages. | 413, 415, 503 |
| 25 | POST | `http://127.0.0.1:8000/search/constitution` | F2 | Search + verify constitutional provisions (any language query). | 412 `COLLECTION_EMPTY`, 422 |
| 26 | POST | `http://127.0.0.1:8000/search/cases` | F2 | Search + verify case history; `articles` filter. | 412, 422 |
| 27 | GET | `http://127.0.0.1:8000/constitution/articles/{article_no}` | F2 detail | Exact verified lookup of one Article (`21` ≠ `21A`). | 404 `ARTICLE_NOT_FOUND` |
| 28 | GET | `http://127.0.0.1:8000/cases/{record_id}` | F2 detail, F1 sources | Exact verified lookup of one case chunk. | 404 `CASE_RECORD_NOT_FOUND` |
| 29 | POST | `http://127.0.0.1:8000/verify/article` | F2 verify | Does the Article exist? Is the pasted quote verbatim? | — (200 with `exists:false`) |
| 30 | POST | `http://127.0.0.1:8000/verify/case` | F2 verify | Does the named case exist in the verified dataset? | — |
| 31 | POST | `http://127.0.0.1:8000/verify/citations` | F2 verify | Batch check; scans free text for `Article n` and flags unverified mentions. | — |
| 32 | GET | `http://127.0.0.1:8000/voices?lang={code}` | F3 | Voices the user can choose per language (`available` ones only). | — |
| 33 | GET | `http://127.0.0.1:8000/voices/{voice_id}/sample` | F3 | Audio preview of a voice (`audio/wav`). | 404 `VOICE_NOT_FOUND` |
| 34 | GET | `http://127.0.0.1:8000/users/{user_id}/preferences` | F0, F3, F8 | Read saved voice/rate/auto-play/consent (defaults if none). | — |
| 35 | PUT | `http://127.0.0.1:8000/users/{user_id}/preferences` | F0, F3, F8 | Save voice per language, rate (0.8–1.25), auto-play, consent, `default_lang`. | 404, 422 `VOICE_LANG_MISMATCH` |
| 36 | POST | `http://127.0.0.1:8000/tts` | F1, F2, F4 | Text → speech in the chosen voice; returns `audio_url`. | 503 `TTS_UNAVAILABLE_FOR_LANG` (`client_tts_required`) |
| 37 | GET | `http://127.0.0.1:8000/audio/{audio_id}` | player | The generated audio bytes (expires in 24 h). | 404 `AUDIO_NOT_FOUND` |
| 21 | POST | `http://127.0.0.1:8000/receipt` | F5 | Build the PDF receipt for an analysis. | 404 |
| 22 | GET | `http://127.0.0.1:8000/receipt/{receipt_id}/download` | F5 | Download the PDF (`%PDF-`). | 404 |
| 45 | GET | `http://127.0.0.1:8000/analyses/{analysis_id}` | F6 | Re-open a stored analysis (history). | 404 `ANALYSIS_NOT_FOUND` |
| 44 | GET | `http://127.0.0.1:8000/metadata?user_id={uid}&limit=20` | F8 | The user's own English metadata log (transparency). `user_id` required. | 422 |
| 43 | GET | `http://127.0.0.1:8000/metadata/{metadata_id}` | F8 | One metadata record. | 404 `METADATA_NOT_FOUND` |
| 47 | DELETE | `http://127.0.0.1:8000/users/{user_id}/data` | F8 | Erase everything stored for the user. | — |
| 2 | GET | `http://127.0.0.1:8000/compliance/allowlist` | F9 diagnostics | Shows permitted hosts + whether scraping is on. | — |
| 3 | GET | `http://127.0.0.1:8000/compliance/report` | F9 diagnostics | Outbound-call audit; `violations` must be `[]`. | — |
| 12 | GET | `http://127.0.0.1:8000/ingest/status` | F9 diagnostics | Row/vector counts. | — |
| 41 | GET | `http://127.0.0.1:8000/tts/selected` | F9 diagnostics | Which TTS voices the server selected. | 404 `NOT_SELECTED` |

**Deliberately not called by the app** (server/admin only): #4–#9 model/dataset selection (run by `/setup/bootstrap`), #10/#11 ingestion (bootstrap), #14–#19 pipeline internals (called by #20/#39), #24 language detect (optional: may be used to show a detected-language chip on the lawyer search box), #40 TTS select (bootstrap), #42 metadata record (auto-called by #20/#38/#39), #46 reset (destructive), #53 manual ingest by folder (the app uses #54 upload), #55/#56 scraping (flag-gated admin), #48 web main screen.

---

## 7. API client

### 7.1 Rules
- One module `src/api/client.ts`; **no `fetch` anywhere else**. Typed per-endpoint functions in `endpoints.ts`.
- JSON bodies: `Content-Type: application/json`. **Multipart: let RN set the boundary — never set `Content-Type` manually.**
- Timeouts (AbortController): health/status/lookups 8 s · search 20 s · transcribe 30 s · analyze/voice-analyze 90 s · tts 30 s · bootstrap poll 8 s · receipt download 30 s. GET retries once on network error; **POST never auto-retries** (analysis is not idempotent).
- Errors normalised to `ApiError { status, code, message, needs?, fallback?, clientTtsRequired?, requestId }` from the backend's `{"error":{"code","message",…}}`. Unknown shapes → `code:"UNKNOWN"`.
- Never log request/response bodies. Log `method path status ms requestId` only (dev only).

### 7.2 Base URL resolution
```ts
// src/api/client.ts
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import { Platform } from 'react-native';

export function defaultBaseUrl(): string {
  if (process.env.EXPO_PUBLIC_API_BASE_URL) return process.env.EXPO_PUBLIC_API_BASE_URL;
  if (Platform.OS === 'android' && !Device.isDevice) return 'http://10.0.2.2:8000';   // Android emulator → host machine
  const host = Constants.expoConfig?.hostUri?.split(':')[0];                           // dev machine LAN IP (Expo Go / dev client)
  return host ? `http://${host}:8000` : 'http://localhost:8000';                       // iOS simulator
}
// user override (Settings → Server) is persisted and wins over the default
```
- **Physical phone:** phone and computer on the same Wi-Fi; backend published on `0.0.0.0:8000` (Docker does this). Use the computer's LAN IP in `EXPO_PUBLIC_API_BASE_URL` or the Settings override.
- **Cleartext HTTP in demos:** add `expo-build-properties` → `android.usesCleartextTraffic: true`, and iOS `NSAppTransportSecurity.NSAllowsLocalNetworking: true` (verify the exact keys in the installed SDK's docs). **Production builds must use HTTPS** and must not ship the cleartext flags — gate them on an env var.

### 7.3 Types (put in `src/api/types.ts`; fields from backend §6)
```ts
export type Lang = 'en'|'hi'|'bn'|'mr'|'kn'|'ml';
export type Verification = { status:'VERIFIED'|'UNVERIFIED'; integrity_ok?:boolean;
  provenance?:{ source_repo:string; revision:string; row_ref?:string }; corroborated_by?:string[] };
export type SourceItem = { kind:'article'|'case'; record_id:string; article_no?:string; case_title?:string;
  title?:string; excerpt:string; source_repo:string; revision:string };
export type Analysis = {
  analysis_id:string; status:'OK'|'NO_VERIFIED_CONTEXT'|'LLM_KEY_NOT_SET'; timestamp:string; user_id:string;
  input_lang:Lang; output_lang:Lang; reply_lang:Lang;
  lang_detection?:{ language:Lang; confidence:number; method:string }; lang_fallback?:boolean;
  original_text?:string; english_text?:string;
  constitutional:null|SchemaA; precedent:null|SchemaB;
  final_guidance_en?:string; final_guidance_localized:string;
  sources:SourceItem[];
  verification_report:{ all_verified:boolean; dropped_items:number; unverified_mentions:string[] };
  currency_notice?:string; disclaimer:string; disclaimer_localized?:string; metadata_id?:string;
  message_localized?:string; key_needed?:string;                 // degraded (no-key) mode
};
export type VoiceAnalyze =
  | (Analysis & { transcript:string; stt:{model:string;needs_confirmation:boolean};
      spoken:null|{audio_id:string;audio_url:string;voice_id:string;lang:Lang}; client_tts_required?:boolean })
  | { status:'NEEDS_CONFIRMATION'; transcript:string; transcript_id:string; detected_language:Lang };
export type SchemaA = { issue_summary:string; applicable_articles:{article_no:string;relevance:string;supports_user:boolean}[];
  rights_analysis:string; limitations:string; confidence:'high'|'medium'|'low' };
export type SchemaB = { cases_cited:{case_title:string;year:number;holding:string;relevance:string}[];
  revalidated_conclusion:string; suggested_next_steps:string[]; limitations:string; confidence:'high'|'medium'|'low' };
export type ConstitutionHit = { record_id:string; article_no:string; title:string; part?:string; text:string; score:number; verification:Verification };
export type CaseHit = { record_id:string; case_title:string; year:number; court:string; text:string; score:number; verification:Verification };
export type Voice = { voice_id:string; lang:Lang; name:string; gender?:string; engine:string; commercial_ok:boolean; available:boolean; sample_url:string };
export type Prefs = { user_id:string; voice_by_lang:Partial<Record<Lang,string>>; speaking_rate:number; voice_output_enabled:boolean;
  auto_play:boolean; default_lang:Lang; consent_to_store:boolean; store_original_text:boolean };
```
Treat every field you didn't see in the backend spec as **optional** and never crash on a missing one.

### 7.4 Absolute-URL safety
The backend builds `audio_url`, `download_url`, `sample_url`, `poll_url` from the request's base URL, but a misconfigured server may return `127.0.0.1`/`localhost`. Implement `fixHost(url, BASE)`: if the URL's host is loopback and `BASE`'s host is not, replace the host:port with `BASE`'s. Apply to every URL returned by the backend before using it. Log a one-line entry in `docs/CONTRACT_MISMATCHES.md` the first time it triggers.

---

## 8. Voice implementation

### 8.1 Recording (`expo-audio`)
```ts
import { useAudioRecorder, RecordingPresets, AudioModule, setAudioModeAsync } from 'expo-audio';
// small speech-friendly file: 16 kHz mono AAC (m4a). Verify option names against the installed SDK's docs.
const OPTS = { ...RecordingPresets.HIGH_QUALITY, sampleRate: 16000, numberOfChannels: 1, bitRate: 64000 };
const recorder = useAudioRecorder(OPTS);

async function start() {
  const { granted } = await AudioModule.requestRecordingPermissionsAsync();
  if (!granted) throw new Error('MIC_DENIED');
  await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
  await recorder.prepareToRecordAsync();
  recorder.record();
}
async function stop(): Promise<string | null> {
  await recorder.stop();
  await setAudioModeAsync({ allowsRecording: false });
  return recorder.uri;                                   // file://…/xyz.m4a
}
```
- Stop any playing audio/device speech **before** recording starts. Auto-stop at 60 s. Reject clips < 1 s ("too short").
- Upload part: `form.append('audio', { uri, name: 'voice.m4a', type: 'audio/m4a' } as any)` (+ other fields). **Delete the local file after the response arrives** (success or failure).
- Backend limits: ≤ 25 MB; formats mp3/wav/m4a/webm/ogg.

### 8.2 Permissions and settings deep-link
`NSMicrophoneUsageDescription` (iOS) via the `expo-audio` config plugin in `app.json` with a user-friendly string (*"LegalEase uses the microphone so you can describe your problem by voice."*). Android: `RECORD_AUDIO`. On permanent denial show *Open settings* (`Linking.openSettings()`).

### 8.3 Playing server audio
- Use `createAudioPlayer({ uri: fixHost(audio_url) })` from `expo-audio`; expose `play/pause/stop/replay` and `isPlaying`; release the player on unmount/new audio.
- **Speed:** do **not** change client playback rate (pitch artefacts). Speed is applied server-side: `PUT preferences.speaking_rate` and re-request `POST /tts` with `speaking_rate`.
- Audio expires after 24 h → on `404 AUDIO_NOT_FOUND` regenerate with `POST /tts`.
- Respect `voice_output_enabled=false` (never auto-play) and `auto_play=false` (play only on tap).

### 8.4 Device TTS fallback (`expo-speech`)
Used when `POST /tts` or `/voice/analyze` says `client_tts_required:true` / `503 TTS_UNAVAILABLE_FOR_LANG`, or `tts_ready[lang]` is false.
```ts
const LOCALE: Record<Lang,string> = { en:'en-IN', hi:'hi-IN', bn:'bn-IN', mr:'mr-IN', kn:'kn-IN', ml:'ml-IN' };
// 1) voices = await Speech.getAvailableVoicesAsync(); keep those whose .language starts with the locale (or the 2-letter code)
// 2) if none → show "No voice installed for <Language> on this phone" (+ how to install) — do NOT speak in another language
// 3) Speech.speak(text, { language: LOCALE[lang], voice: savedVoiceIdentifier, rate: prefs.speaking_rate })
// stop with Speech.stop(); speak sentence-by-sentence so Stop is responsive
```
Speak only `final_guidance_localized` + `disclaimer_localized` (never Sources).

### 8.5 Hands-free command button
Press-and-hold records up to 5 s → `POST /voice/command`. Show a live "Listening…" chip; release = send. Provide the same actions as tappable buttons (voice must never be the *only* way to do something).

---

## 9. Internationalisation (UI strings)

- The **interface** supports the same 6 languages (`en, hi, bn, mr, kn, ml`). Catalogs in `src/i18n/*.json`; `t('key', vars)` helper; fallback chain `selected → en`. The backend doesn't serve UI strings, so you author them.
- **Rules:** every key must exist in all six files and be non-empty (CI test, §12). Don't concatenate sentences — use whole-sentence keys with `{placeholders}`. Keep Article numbers/digits ASCII. Mark every non-English file's header `"_review":"NEEDS_NATIVE_SPEAKER_REVIEW"`; the app must still ship (but the README states this).
- Use the **backend's** fixed strings for safety-critical text whenever the response carries them (`disclaimer_localized`, the refusal in `final_guidance_localized`, `message_localized`); the app's own catalog is only the fallback for the disclaimer.
- Seed `en.json` (screenshot copy is exact; add the rest as needed):
```json
{
  "app.name": "LegalEase",
  "home.subtitle": "Understand your legal problem and what to do next.",
  "home.who": "Who are you?",
  "home.help.title": "I need help",
  "home.help.body": "Tell us what happened in your language. We explain your rights and next steps.",
  "home.lawyer.title": "I am a Lawyer",
  "home.lawyer.body": "Fast research, ranked cases and cited briefs.",
  "home.sample": "Try a sample:",
  "home.sample.rental": "Rental deposit",
  "home.sample.traffic": "Traffic challan",
  "home.sample.consumer": "Consumer refund",
  "emergency.pill": "112 · 15100",
  "emergency.strip": "112 — Police / Ambulance · 15100 — Free legal aid (NALSA)",
  "disclaimer.footer": "This is legal information, not legal advice.",
  "help.title": "Tell us what happened",
  "help.hint": "Speak or type in English, हिन्दी, বাংলা, मराठी, ಕನ್ನಡ or മലയാളം. We'll reply in the same language.",
  "help.confirm.q": "Is this what you said?",
  "result.ai_label": "AI-generated explanation — every citation below was checked against the source datasets.",
  "result.verified": "Verified",
  "result.dropped": "Some statements were removed because they couldn't be verified.",
  "lawyer.title": "Legal research",
  "lawyer.notfound": "Not found in the verified dataset.",
  "banner.key_not_set": "Voice typing and AI answers on the server are switched off (a key isn't set). You can still search verified sources.",
  "banner.kb_empty": "The legal knowledge base is empty.",
  "voice.no_device_voice": "No voice installed for {language} on this phone."
}
```
- **Sample questions** (§5 F1-sample) are authored in all six languages in `samples.ts`, marked for native review.
- `Intl`/date formatting via the device locale; numbers shown as ASCII digits.

---

## 10. State and storage

| What | Where | Notes |
|---|---|---|
| `uid` (random `u_…`) | `expo-secure-store` | regenerated after *Delete my data* |
| UI language, base-URL override, device-voice choice per language, onboarding done | `expo-secure-store` (small JSON) | |
| Server-side prefs (voice per language, rate, auto-play, consent…) | backend via #34/#35; cached in zustand | source of truth = backend |
| Current analysis + transcript | zustand (memory only) | **never persisted** |
| History (≤ 20) | secure-store: `{analysis_id, timestamp, reply_lang}` only | text re-fetched via #45 |
| Brief draft (lawyer) | zustand + secure-store (verified record ids + user-typed notes) | records re-fetched by id when exporting |
| Recorded audio | temp file | deleted right after upload |

No analytics, crash reporters that capture screens/bodies, or third-party SDKs.

---

## 11. Error and state matrix (every row must be implemented and tested)

| Situation | UX |
|---|---|
| Server unreachable / timeout | Server screen: *"Can't reach the server"* + Retry + Edit address. Never an endless spinner. |
| `503 KEY_NOT_SET` (`needs:"GROQ_API_KEY"`) | `Banner` (info): feature off because a key isn't set; keep typing + search usable. **Do not** say "error". |
| `status:"LLM_KEY_NOT_SET"` | Show `message_localized` + verified `sources[]`; no guidance card. |
| `412 NOT_READY` / `412 COLLECTION_EMPTY` | Banner (warn) "Knowledge base not ready" → **Set up** (F9). |
| `status:"NO_VERIFIED_CONTEXT"` | NO_SOURCES view (fixed refusal text + 15100). Warning haptic. |
| `status:"NEEDS_CONFIRMATION"` | CONFIRM screen (never skip). |
| `422 UNSUPPORTED_LANGUAGE` | "We support English, Hindi, Bengali, Marathi, Kannada and Malayalam." |
| `422 LANGUAGE_UNDETECTED` | "Please say or type a little more." |
| `413` / `415` on audio | "Recording too long" / "Unsupported audio" → re-record. |
| `503 TTS_UNAVAILABLE_FOR_LANG` or `client_tts_required` | Device speech (§8.4); if none installed → explain. |
| `404 AUDIO_NOT_FOUND` | Regenerate with `POST /tts`. |
| `404 ARTICLE_NOT_FOUND` / `CASE_RECORD_NOT_FOUND` / `ANALYSIS_NOT_FOUND` | "Not in the verified dataset" / "Expired" (never "doesn't exist"). |
| `422 VOICE_LANG_MISMATCH` / `404 VOICE_NOT_FOUND` | Toast, revert selection, refresh voice list. |
| `422 CONSENT_REQUIRED` | Open Privacy settings explanation (don't silently retry). |
| `502 LLM_BAD_OUTPUT` | "Couldn't prepare an answer. Try again or rephrase." (Retry button; no auto-retry.) |
| Mic permission denied | Banner + Open settings; typing still works. |
| Offline | Home + Emergency + Settings work; AI features show "No connection". |

---

## 12. Testing and acceptance

**Static:** `npx tsc --noEmit` · `npx eslint .` · `npx expo-doctor` all clean.

**Unit/component (`jest-expo`):**
1. `api/client`: JSON vs multipart (no manual `Content-Type`), timeouts, error normalisation, GET-retry/POST-no-retry, `fixHost`.
2. `defaultBaseUrl()` for Android emulator / iOS simulator / device.
3. State machine reducer for F1 (all 4 statuses + errors).
4. **i18n parity:** every key present and non-empty in all 6 catalogs; no `{placeholder}` mismatches.
5. **Contrast test:** each text/background token pair ≥ 4.5:1.
6. `HomeScreen` renders every string in §1.2 and navigates correctly; `EmergencySheet` builds `tel:112` and `tel:15100`.
7. `ResultScreen` never renders text that is absent from the response fixture (guard against client-side invention); renders `NO_VERIFIED_CONTEXT` with the server's string verbatim.
8. Component snapshots for primitives in `raised/pressed/flat`.

**Contract check (`scripts/check-endpoints.ts`):** parse the backend's `../ANTIGRAVITY_DIRECTIONS.md` index table and assert every method+path used in `src/api/endpoints.ts` exists there. Fails CI on drift.

**Integration (mock server):** fixtures for each response in §6 (clearly named `FIXTURE_*`, never shipped in the app bundle) driving the F1 voice path through `OK`, `NEEDS_CONFIRMATION`→confirm→analyze, `NO_VERIFIED_CONTEXT`, `503 KEY_NOT_SET`; F2 search→detail→verify; F3 voice select; F5 receipt.

**Live acceptance (backend running via `docker compose up --build`, keys optional):** execute and record pass/fail for each:
| ID | Scenario | Pass condition |
|---|---|---|
| A1 | Stop backend, open app | Server screen, no crash |
| A2 | Backend up, **no keys** | Home renders; info banner; typing a question returns degraded view with verified sources or NO_SOURCES; nothing says "error" |
| A3 | Setup → Bootstrap | progress reaches `succeeded`/`partial`; KB banner disappears |
| A4 | Speak Marathi (key set) | answer text **and** speech in Marathi; `reply_lang:"mr"` |
| A5 | Same for hi, bn, kn, ml, en | reply language = input language each time |
| A6 | Low-confidence audio | CONFIRM screen appears before any analysis |
| A7 | Kannada voice output without MMS | device-voice path or clear "no voice installed" message |
| A8 | Choose a different Hindi voice, ask again | the new voice is used (`voice_id` in `spoken`) |
| A9 | Say "slower" (any language) | `SLOWER` handled; next playback is slower |
| A10 | Receipt | PDF opens in share sheet; starts `%PDF-`; shows no □ glyphs |
| A11 | Lawyer: search Article 21 / a case query | ranked verified list; detail shows verbatim text + provenance |
| A12 | Lawyer: verify `Article 9999` and a fake quote | "not found" / "not verbatim" with real text |
| A13 | Lawyer: build + export brief | PDF contains only verbatim records + user notes + disclaimer |
| A14 | Delete my data | counts shown; history cleared; app still works |
| A15 | TalkBack/VoiceOver walk of Home→Help→Result | all controls labelled, logical order |
| A16 | 200 % font scale, 6 scripts | no clipped text |
| A17 | Emergency pill, no network | `tel:112` / `tel:15100` still open |

(Optional) `maestro/` flows for A2, A4, A11.

---

## 13. Build order (commit after each milestone; run the checks in §12 as you go)

| M | Deliverable | Done when |
|---|---|---|
| M0 | Project scaffold, strict TS, lint, `expo-doctor` clean, theme tokens + `neo.ts` | app boots to a blank themed screen on Android + iOS |
| M1 | Primitives (§3.4) + **Home screen matching the screenshot** + emergency sheet + language modal | side-by-side screenshot comparison; i18n for the 6 languages |
| M2 | API client, types, base-URL logic, F0 bootstrap, banners, Server screen | A1, A2 pass |
| M3 | F9 setup/bootstrap + manual manifest + upload + diagnostics | A3 passes |
| M4 | Recorder/player + F1 voice path (+ CONFIRM, RESULT, NO_SOURCES) | A4–A6 pass |
| M5 | F1 text path + samples + device-TTS fallback | A7 passes |
| M6 | F3 voices/prefs + F4 commands | A8, A9 pass |
| M7 | F5 receipt + F6 history + F8 privacy/activity/delete | A10, A14 pass |
| M8 | F2 lawyer: search, detail, verify, brief (+ `expo-print`) | A11–A13 pass |
| M9 | a11y/RTL-free polish, perf pass (shadows on lists), tests green, README + screenshots | A15–A17 pass |

```bash
cd mobile
cp .env.example .env              # EXPO_PUBLIC_API_BASE_URL=http://<LAN-IP>:8000
npx expo start                    # Expo Go if its SDK matches; else:
npx expo run:android              # / npx expo run:ios  (development build)
npx tsc --noEmit && npx eslint . && npx jest && npx expo-doctor
```
`README.md` (mobile): quick start, how to point at the backend, the six-language/voice caveats (§14), "no AI keys in the app", screenshots of Home/Help/Result/Lawyer/Settings.

---

## 14. Known gaps and honest limits (put these in the README)

1. **Backend has no "brief" endpoint.** Lawyer briefs are assembled **client-side from verified verbatim records** (§5 F2-brief). *Optional backend ask:* `POST /brief/generate` returning a cited brief built by code from verified records. Not required for this task.
2. **Sample chips vs knowledge base:** *Rental deposit*, *Traffic challan*, *Consumer refund* are mostly outside a Constitution + Supreme Court dataset → expect `NO_VERIFIED_CONTEXT`/thin answers. This is correct behaviour, not a bug.
3. **No authentication:** `user_id` is a client-generated random id; anyone who guesses another id could read that user's metadata/analyses. Acceptable for a hackathon; note it in the README; production needs auth.
4. **Voices differ by language** (English 6, Hindi 3, Malayalam 2, Bengali/Marathi 1 each; Kannada conditional → device voice). Device voices vary by phone.
5. **Marathi/Kannada/Malayalam** speech recognition and translation are weaker than Hindi/English — that is why transcript confirmation exists.
6. **UI translations** in 5 non-English languages need native-speaker review.
7. **No `GET /analyses?user_id=` list endpoint** → history is local ids + re-fetch by id.
8. **Cleartext HTTP** is for local demos only; real deployments need HTTPS.
9. The app shows **dataset snapshots**; later amendments/judgments may be missing (`currency_notice`). Not legal advice.

---

## 15. Definition of done and final report

**Done =** all milestones M0–M9; §12 static + unit + contract checks green; live acceptance A1–A17 recorded; Home matches the screenshot (attach a side-by-side image); no AI keys in the repo or bundle (`grep -rEn 'gsk_|hf_[A-Za-z0-9]{20,}' mobile/` empty); README written.

**Final report must contain:** (1) Expo SDK / RN versions actually installed and why; (2) A1–A17 results table; (3) side-by-side Home screenshot; (4) list of endpoints actually called (from `endpoints.ts`) vs §6; (5) `docs/CONTRACT_MISMATCHES.md` content; (6) line counts (`git ls-files 'mobile/**/*.ts' 'mobile/**/*.tsx' | xargs wc -l | tail -1`); (7) every deviation from this file with the reason.

**If blocked:** stop and report the step, exact error, and what is needed (e.g. a reachable backend URL, a development build instead of Expo Go). Do **not** work around it by embedding AI keys, hard-coding legal text, or mocking responses in production code.
