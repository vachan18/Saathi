# SAATHI 30 — Phase 05: SOS Activation & Emergency Motion Implementation

## 1. Scope & Principles

Phase 05 implements state-backed, non-blocking motion across the SOS activation flow, countdown overlay, active emergency dashboard, location acquisition feedback, and silent-rescue controls.

- **Non-blocking emergency actions:** `triggerSos`, `confirmSendNow`, `cancelSosCountdown`, `Call 112`, and `markSafe` execute immediately without waiting for any animation to complete.
- **No false readiness or delivery signals:** Animations only reflect verified state from `EmergencyContext`, `sosStateMachine.ts`, `geolocationAdapter.ts`, and `notificationAdapter.ts`.
- **Preserved components:** `RescueOrbit.tsx`, `RescueRelayRoom.tsx`, and `PassportPage.tsx` were intentionally left unmodified in this phase.

---

## 2. Emergency State & Motion Mapping

| Application State                        | Source of Truth                                                                          | Implemented Motion & Visual Feedback                                                                                                                                                                                                            |
| ---------------------------------------- | ---------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Idle (`idle`)**                        | `activeIncident === null`                                                                | Calm SOS button with `hover:scale-105`, `active:scale-95`, and `.animate-saathi-pulse` (disabled in `silentMode`, `accessibility.reducedMotion`, or `prefers-reduced-motion`).                                                                  |
| **Activation / Countdown (`countdown`)** | `startSosCountdown` (`DEFAULT_COUNTDOWN_SECONDS = 3`)                                    | `SosCountdownOverlay` enters via `scaleOverlayVariants`, animates each second via `m.span` + SVG countdown stroke ring, and unmounts immediately on `Cancel` or `Send Now`.                                                                     |
| **Emergency Active (`active`)**          | `lockActiveIncident` / `confirmSendNow`                                                  | Immediate navigation to `/emergency`; `FadeIn` on the Incident Command Header; `AnimatedPresence` + `SlideIn` on `NetworkFailureBanner` when offline.                                                                                           |
| **Contact Delivery**                     | `dispatchTrustedContactAlerts` (`sending` \| `notified` \| `failed` \| `queued_offline`) | Tokenized badge color transitions, `aria-live="polite"` contact list, `.animate-saathi-fade-up` error reasons, and `Retry Delivery` action when online with undelivered contacts.                                                               |
| **Location Acquisition**                 | `captureLocationOnce` (`isCapturing`, `snapshot`, `errorCode`, `permission`)             | `Acquiring GPS…` spinner badge only while `isCapturing` is true; `High` / `Medium` / `Approximate` / `Stale` / `Permission Denied` / `GPS Unavailable` announced via `aria-live="polite"`; `.animate-saathi-fade-up` on snapshot/status panels. |
| **Rescue Timeline & Silent Rescue**      | `IncidentSession.timeline` & `appendSilentRescueNote`                                    | `.animate-saathi-fade-up` on new timeline `<li>` entries; tactile `active:scale-[0.98]` on quick silent-message buttons.                                                                                                                        |
| **Safe Resolution (`resolved_safe`)**    | `resolveIncidentSafe` / `markSafe`                                                       | 2-second hold button with smooth `scaleX` progress fill (`--motion-duration-instant`) and `active:scale-[0.99]`, plus accessible one-tap fallback (`Confirm I Am Safe Now`).                                                                    |

---

## 3. Backend & Adapter Dependencies

- **Contact Dispatch:** `dispatchTrustedContactAlerts` checks `request.isOnline` first; offline sessions stay `'queued_offline'` with explicit non-delivery messaging.
- **Supabase Session Sync:** `supabaseService.createEmergencySession` and `updateSessionLocation` run asynchronously when configured and online; local emergency state never blocks on remote latency.
- **Session Persistence:** `saveActiveIncident` preserves `IncidentSession` across navigation and remounts.

---

## 4. Accessibility & Reliability

- `aria-live="assertive"` on countdown text; `aria-live="polite"` on location confidence badge, trusted contact delivery list, and rescue timeline.
- `prefers-reduced-motion` and `.saathi-reduced-motion` collapse transition/animation durations and disable `.animate-saathi-pulse`.
- Cleanup of `holdIntervalRef` on unmount/pointer release and countdown intervals on status change prevents stale callbacks or memory leaks.
