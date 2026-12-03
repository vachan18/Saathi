# SAATHI 30 — Phase 07: Advanced Motion & Microinteractions Implementation

## 1. Components Modified

- `src/pages/PassportPage.tsx` — Digital Emergency Passport state transitions and error reveal.
- `src/pages/SimulatorPage.tsx` — Role-switcher microinteractions, role-panel `FadeIn`, and timeline entrances.
- `src/components/emergency/VoiceGuardCard.tsx` — Real `isListening` badge (`Listening…`), `aria-live="polite"` status, and error/transcript entrance.
- `src/components/ui/Toast.tsx` — Distinct `warning` icon (`AlertTriangle`) and tokenized dismiss button press feedback.
- `src/components/ui/FormField.tsx` — Standardized `TextField` / `SelectField` focus/error/disabled transitions and `.animate-saathi-fade-up` error alerts.
- `src/components/feedback/StateViews.tsx` — `.animate-saathi-fade-up` entrance on `ErrorState` and `EmptyState`.

---

## 2. State Transitions & Privacy/Security Controls

| Feature                   | State Contract                                                                                           | Motion & Security Behavior                                                                                                                                                                                      |
| ------------------------- | -------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Emergency Passport**    | `!passport` \| `!passportAuthorized` \| `passportAuthorized`                                             | `FadeIn` keyed by state (`passport-empty`, `passport-locked`, `passport-authorized`). Private medical fields remain unmounted while `!passportAuthorized` — animation never hides or reveals unauthorized data. |
| **Rescue Simulator**      | `activeRole` (`all` \| `victim` \| `family` \| `helper`), `SimulatorSessionState`                        | Role tabs use `active:scale-[0.98]` and tokenized transitions; `FadeIn` keys on `activeRole`; timeline items enter via `.animate-saathi-fade-up`; `[SIMULATION — NO REAL ALERTS SENT]` remains persistent.      |
| **Voice Guard**           | `isListening`, `micPermission`, `voiceError`, `lastTranscript`                                           | `Listening…` badge renders and pulses only while `isListening` is true (from `recognition.start()` until `onend`/`onerror`/`stop()`).                                                                           |
| **Notifications & Forms** | `ToastBanner` (`success` \| `info` \| `warning`), `TextField`, `SelectField`, `ErrorState`, `EmptyState` | `ToastBanner` distinguishes `success`/`warning`/`info` icons; inputs standardize border/box-shadow/disabled states; validation alerts animate via `.animate-saathi-fade-up`.                                    |

---

## 3. Accessibility & Performance

- `prefers-reduced-motion` and `.saathi-reduced-motion` disable `.animate-saathi-pulse` / `.animate-saathi-fade-up` and collapse transition durations.
- `aria-live="polite"` added on `VoiceGuardCard` listening/transcript updates; `role="alert"` preserved on all validation and voice errors.
- No new animation libraries or layout-thrashing properties introduced.
