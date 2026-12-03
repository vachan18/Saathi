# Known Limitations — SAATHI 30

**Document Date:** 2026-12-03

---

1. **Client-Only Build Without Live Hosted Supabase Credentials:**
   - The repository includes complete PostgreSQL migrations (`supabase/migrations/202612030001`–`202612030005`) and typed Supabase client/service integration (`src/services/supabaseEmergencyService.ts`), verified in CI/Vitest via mocked Supabase client responses and SQL structural assertions.
   - No `.env` file is configured in this environment; SQL migrations have **not** been applied or executed against a live hosted PostgreSQL/Supabase instance here. Live verification of RLS, `REVOKE`/`GRANT` function privileges, `FOR SHARE` concurrency, and triggers requires configuring `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` and applying all 5 SQL migrations.

2. **Server-Side SMS & Push Gateway:**
   - Automatic SMS/Push delivery to Trusted Contacts requires a server-side notification worker (e.g. Supabase Edge Function + Twilio/FCM). In browser-only mode, online alerts are simulated locally and offline alerts use the device `sms:` composer (`prepared -> handed_off -> confirmed/failed`) without ever claiming unconfirmed delivery.

3. **Browser SpeechRecognition & Geolocation Variance:**
   - Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`) is not supported in all desktop/mobile browsers (e.g. Firefox or restricted WebViews). `VoiceGuardCard` detects this and provides 1-tap text alternatives for every voice action.
   - Geolocation accuracy depends on device GPS hardware and OS permissions; when denied or unavailable, SOS activation remains unblocked using manual landmark input.

4. **Cross-Tab Simulator Sync Scope:**
   - `RescueSimulatorEngine` uses `BroadcastChannel` + `localStorage` for instant multi-tab synchronization within the same browser origin. Cross-device synchronization between physically separate devices requires a hosted Supabase Realtime backend.

5. **Non-Blocking ESLint Fast-Refresh Warning:**
   - `src/app/EmergencyContext.tsx` emits a single `react-refresh/only-export-components` warning because `useEmergency` is co-exported with `EmergencyProvider`. Zero ESLint errors exist.
