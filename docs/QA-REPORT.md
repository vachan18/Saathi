# QA Report — SAATHI 30

**Audit Date:** 2026-12-03
**Branch Audited:** `chore/phase-08-qa-security-audit`
**Overall Status:** Pass (after resolving 1 High RLS privilege-escalation finding and 1 Medium CI workflow gap)

---

## 1. Functional Testing Matrix

| Feature Area                     | Scope Verified                                                                                                                               | Status   | Evidence                                                                                   |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ------------------------------------------------------------------------------------------ |
| **Onboarding** (`S-01`)          | Product intro, language selection (`en`/`hi`/`kn`/`ta`/`bn`/`mr`), permission pre-check, trusted contact setup                               | **PASS** | `src/pages/LandingPage.tsx`, `src/app/EmergencyFlow.test.tsx`                              |
| **Home Dashboard** (`S-02`)      | Prominent SOS trigger, Bystander Mode, Silent Rescue toggle, Trusted Circle summary, connectivity badge, normal state                        | **PASS** | `src/pages/HomeHubPage.tsx`, `src/app/EmergencyFlow.test.tsx`                              |
| **SOS Activation**               | 3s cancelable countdown, immediate `Send Alert Now`, emergency type selection, duplicate session prevention                                  | **PASS** | `src/lib/sosStateMachine.test.ts`, `src/app/EmergencyFlow.test.tsx`                        |
| **Location Capture**             | Geolocation API wrapper, explicit `granted`/`denied`/`unavailable`/`timeout`, accuracy `±Xm`, `> 60s` stale & `> 50m` approximate indicators | **PASS** | `src/lib/location.test.ts`, `src/app/EmergencyFlow.test.tsx`                               |
| **Emergency Dashboard**          | Active incident details, 112 bridge, Rescue Orbit, Rescue Relay, Silent Rescue, Trusted Contact status, Timeline, 2s Hold `I Am Safe`        | **PASS** | `src/pages/EmergencyDashboardPage.tsx`, `src/app/AdvancedFeatures.test.tsx`                |
| **Rescue Orbit**                 | Central emergency node, concentric rings, connection lines, active/completed/unconfirmed states, interactive details, realtime disconnect    | **PASS** | `src/lib/rescueOrbit.test.ts`, `src/components/emergency/RescueOrbit.test.tsx`             |
| **Rescue Relay**                 | Room creation, participant registration, RBAC, `OFFERED -> ACCEPTED -> IN_PROGRESS -> COMPLETED`, atomic concurrency, idempotency, resync    | **PASS** | `src/services/rescueRelayService.test.ts`, `src/components/relay/RescueRelayRoom.test.tsx` |
| **Offline Fallback**             | Live `online`/`offline` detection, honest `Not Delivered (Offline)` status, `prepared -> handed_off -> confirmed/failed` SMS states          | **PASS** | `src/lib/adapters/notificationAdapter.test.ts`, `src/app/AdvancedFeatures.test.tsx`        |
| **Voice-First & Silent Rescue**  | `en-IN`/`hi-IN`/`kn-IN` matching, mic permission denial, unsupported browser fallback, text alternatives, Silent Mode speech suppression     | **PASS** | `src/app/AdvancedFeatures.test.tsx`                                                        |
| **Emergency Passport & History** | Medical profile persistence, lock/authorize privacy gate, resolved incident history logging                                                  | **PASS** | `src/app/AdvancedFeatures.test.tsx`, `src/app/AppRoutes.test.tsx`                          |
| **Rescue Simulator** (`S-12`)    | 3-role navigation (`victim`, `family`, `helper`), cross-tab `BroadcastChannel` + `localStorage` sync, `[SIMULATED]` labels, Demo Reset       | **PASS** | `src/pages/SimulatorPage.test.tsx`                                                         |

---

## 2. UI/UX, Accessibility & Performance Findings

- **Responsive Breakpoints:** Verified mobile (`360px+` single-column, bottom nav, `aspect-square` SVG Rescue Orbit), tablet (`640px+`), and desktop (`1024px+` multi-column grids).
- **Accessibility:**
  - `Skip to main content` link present in `AppLayout.tsx`.
  - `>= 44px` touch targets on standard controls; `>= 56px` (`min-h-14`) on emergency CTAs (`Call 112`, `Hold 2s: I Am Safe`, `Send Alert Now`).
  - `aria-live="assertive"` on SOS countdown; `aria-live="polite"` on timelines, Rescue Orbit summary, and loading states.
  - Persisted **Large Text**, **High Contrast**, and **Reduced Motion** toggles verified.
- **Performance & Bundle:**
  - Production build: `dist/assets/index-*.js` = `417.00 kB` (`123.34 kB` gzip), `dist/assets/index-*.css` = `42.43 kB` (`7.73 kB` gzip), built in `834ms–1.42s`.
  - All `useEffect` subscriptions (`connectivityProvider.subscribe`, `rescueRealtimeAdapter.subscribe`, `subscribeToSessionRealtime`, `subscribeSimulatorState`, countdown & staleness intervals) return deterministic cleanup functions.

---

## 3. Issues Discovered & Severity Classification

| ID        | Severity   | Area                                    | Finding                                                                                                                                                                                        | Resolution                                                                                                                                                                 |
| --------- | ---------- | --------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **QA-01** | **HIGH**   | Supabase RLS (`emergency_participants`) | `emergency_participants_update_self_or_victim` allowed a participant updating their own row (`auth.uid() = user_id`) to also modify `role`, `user_id`, or `session_id` (self-role escalation). | Added `BEFORE UPDATE` trigger `trg_prevent_participant_role_escalation` in `202612030002_rls_and_atomic_rpcs.sql` + regression test in `supabaseEmergencyService.test.ts`. |
| **QA-02** | **MEDIUM** | CI/CD                                   | `.github/workflows/ci.yml` was missing to enforce lint, format, typecheck, tests, build, and `npm audit` on PRs.                                                                               | Added `.github/workflows/ci.yml` with `permissions: contents: read`.                                                                                                       |
| **QA-03** | **LOW**    | ESLint                                  | `EmergencyContext.tsx` emits 1 `react-refresh/only-export-components` warning for exporting `useEmergency` alongside `EmergencyProvider`.                                                      | Non-blocking; tracked in `docs/KNOWN-LIMITATIONS.md`.                                                                                                                      |
