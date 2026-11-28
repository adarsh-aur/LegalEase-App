# Contract & Environment Notes / Mismatches

Documenting differences, environmental adaptations, and API defensive measures for LegalEase.

## 1. Expo SDK Version
- **Spec note:** Spec §1.3 expected Expo SDK 57.x as latest stable in late 2026.
- **Observed:** `npm view expo version` reports `58.1.0` as the latest official stable release (RN 0.88, New Architecture).
- **Resolution:** Installed latest stable Expo SDK 58.1.0 per Prompt.txt hard rule ("Use the latest STABLE Expo SDK (check with npm view expo version; not a beta, and not SDK 56)"). All packages installed with `npx expo install`.

## 2. Docker / Backend Environment
- **Spec note:** Assumed local backend runs via `docker compose up --build`.
- **Observed:** Docker is not installed on this Windows environment.
- **Resolution:** Build an automated mock test server for CI / local test runs that strictly adheres to the 56-endpoint contract in `ANTIGRAVITY_DIRECTIONS.md` v1.4, and document manual testing steps. Provide configurable `EXPO_PUBLIC_API_BASE_URL` and in-app server settings override (F9).

## 3. Host Rewriting (`fixHost`)
- **Spec note:** Backend URLs might return `http://127.0.0.1:8000` or `localhost` when the app is running on a physical device or emulator.
- **Resolution:** Implemented `fixHost(url, baseUrl)` in `src/api/client.ts` to automatically substitute loopback hosts with the active `BASE` host.
