# Test Results — SAATHI 30

**Audit Date:** 2026-12-03
**Runner:** Vitest `v5.1.2` (`jsdom` environment) + React Testing Library

---

## 1. Automated Verification Commands

| Check                | Command                                     | Exit Code | Result                                                                   |
| -------------------- | ------------------------------------------- | --------- | ------------------------------------------------------------------------ |
| **ESLint**           | `npm run lint`                              | `0`       | 0 errors (1 non-blocking `react-refresh/only-export-components` warning) |
| **Prettier**         | `npm run format:check`                      | `0`       | All files match Prettier code style                                      |
| **TypeScript**       | `npm run typecheck`                         | `0`       | 0 type errors (`strict`, `noUncheckedIndexedAccess`)                     |
| **Test Suite**       | `npm run test:run -- --no-file-parallelism` | `0`       | **18 test files passed, 71 tests passed** (jsdom + mocked Supabase)      |
| **Production Build** | `npm run build`                             | `0`       | `dist/` built cleanly (`818.38 kB` JS / `237.05 kB` gzip)                |
| **Dependency Audit** | `npm audit`                                 | `0`       | 0 vulnerabilities                                                        |

---

## 2. Test Suite Breakdown

| Test File                                        | Scope                                                                                                                                                                                | Tests  | Status                        |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------ | ----------------------------- |
| `src/app/App.test.tsx`                           | Root shell, brand heading, tagline                                                                                                                                                   | 1      | PASS                          |
| `src/app/AppRoutes.test.tsx`                     | Skip link, routing, Passport validation, Simulator, 404                                                                                                                              | 3      | PASS                          |
| `src/app/EmergencyFlow.test.tsx`                 | Successful SOS, accidental cancel, duplicate SOS, permission denied, GPS unavailable, stale location, offline non-delivery                                                           | 7      | PASS                          |
| `src/app/AdvancedFeatures.test.tsx`              | Offline SMS states, voice unavailable/denied + text alternatives, `en`/`hi`/`kn` + Silent Mode, Passport default-OFF/hydration/draft/lock/revoke/delete, Accessibility + History     | 6      | PASS                          |
| `src/app/EmergencyContext.supabase.test.tsx`     | Remote Supabase session creation, Realtime subscription, `clearDeviceData` sensitive storage wipe & clean URL/history                                                                | 3      | PASS                          |
| `src/components/ui/ui.test.tsx`                  | `Button`, `Dialog`, `SwitchField` accessibility & interaction                                                                                                                        | 3      | PASS                          |
| `src/components/feedback/feedback.test.tsx`      | `LoadingState`, `ErrorState`, `EmptyState`, `ErrorBoundary`                                                                                                                          | 4      | PASS                          |
| `src/components/emergency/RescueOrbit.test.tsx`  | Zero/one/multiple participants, acceptance, completion, realtime disconnect, mobile `viewBox`, silent motion suppression                                                             | 4      | PASS                          |
| `src/components/relay/RescueRelayRoom.test.tsx`  | Participant registration, task offer/accept/progress/complete, RBAC error alert                                                                                                      | 1      | PASS                          |
| `src/pages/SimulatorPage.test.tsx`               | 3 separate role sessions (`victim`, `family`, `helper`) synchronized across all 10 demo steps + Demo Reset                                                                           | 1      | PASS                          |
| `src/lib/location.test.ts`                       | High/medium/low confidence tiers, `> 60s` stale detection                                                                                                                            | 4      | PASS                          |
| `src/lib/storage.test.ts`                        | `sessionStorage`-only active incident, 2-hour TTL expiry, `resolved_safe` cleanup, 30-day/25-record history cap, `clearSensitiveDeviceData`                                          | 5      | PASS                          |
| `src/lib/sosStateMachine.test.ts`                | 3s countdown, duplicate prevention, accidental cancel, offline timeline honesty                                                                                                      | 4      | PASS                          |
| `src/lib/rescueOrbit.test.ts`                    | Zero participants, unconfirmed helper non-responder guarantee, accepted/completed counts                                                                                             | 3      | PASS                          |
| `src/lib/adapters/notificationAdapter.test.ts`   | Offline non-delivery, async transport error handling, SMS payload builder                                                                                                            | 3      | PASS                          |
| `src/lib/adapters/rescueRealtimeAdapter.test.ts` | Realtime adapter state transitions and snapshot reconciliation                                                                                                                       | 2      | PASS                          |
| `src/services/rescueRelayService.test.ts`        | Multi-helper lifecycle, `Promise.all` concurrent acceptance conflict, RBAC, invalid transitions, TTL expiry, reconnect resync, idempotency                                           | 6      | PASS                          |
| `src/services/supabaseEmergencyService.test.ts`  | `service_role` guard, SQL migration/privilege/`FOR SHARE` assertions, `UNAUTHORIZED`/`FORBIDDEN`/`CONFLICT`, revocation/resolution/removal, event integrity (mocked Supabase client) | 11     | PASS (Mocked)                 |
| **Total**                                        |                                                                                                                                                                                      | **71** | **100% PASS (Client/Mocked)** |
