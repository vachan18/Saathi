# SAATHI 30 — Motion Accessibility Report

## 1. Reduced-Motion Compliance

- **System preference (`prefers-reduced-motion: reduce`):**
  - `src/styles/index.css` sets `--motion-duration-instant/fast/normal/moderate` to `0.01ms`, forces `animation-duration: 0.01ms !important`, `transition-duration: 0.01ms !important`, and sets `animation: none` on `.animate-saathi-pulse`, `.animate-saathi-orbit-ring`, `.animate-saathi-dialog`, and `.animate-saathi-fade-up`.
  - `AppRoutes.tsx` wraps routes in `<MotionConfig reducedMotion="user">`.
- **In-app preference (`accessibility.reducedMotion`):**
  - `EmergencyContext.tsx` toggles `html.saathi-reduced-motion`, which mirrors all reduced-motion token overrides and disables `.animate-saathi-*` keyframes.
  - `AppLayout.tsx` skips route-change `.animate-saathi-fade-up` when `accessibility.reducedMotion` is enabled.
  - `HomeHubPage.tsx` disables SOS button `.animate-saathi-pulse` when `accessibility.reducedMotion` or `silentMode` is enabled.
- **Silent Mode (`silentMode`):**
  - `HomeHubPage.tsx`, `RescueOrbit.tsx`, and `VoiceGuardCard.tsx` suppress continuous pulse/orbit-ring animations while `silentMode` is active.

## 2. Screen-Reader, Keyboard & Non-Color Semantics

- **Live regions:**
  - `SosCountdownOverlay.tsx`: `aria-live="assertive"` on countdown heading.
  - `LocationStatusCard.tsx`: `aria-live="polite"` on GPS confidence badge; `role="alert"` on error state.
  - `EmergencyDashboardPage.tsx`: `aria-live="polite"` on Trusted Contact Status list and Rescue Timeline.
  - `RescueOrbit.tsx`: `aria-live="polite"` on `model.summaryText` and selected node detail card.
  - `RescueRelayRoom.tsx`: `aria-live="polite"` on participants, tasks, and timeline.
  - `VoiceGuardCard.tsx`: `aria-live="polite"` on listening/transcript status; `role="alert"` on voice errors.
  - `Toast.tsx`: `aria-live="polite"` and `aria-atomic="true"`.
- **Keyboard & touch accessibility:**
  - `EmergencyDashboardPage.tsx` provides both the 2-second hold button (with keyboard `Enter`/`Space` support) and a one-tap accessible fallback (`Confirm I Am Safe Now`).
  - `Dialog.tsx` supports `Escape` close and restores previous focus on close.
  - Interactive controls maintain `min-h-11` (`44px`) or larger touch targets and visible `:focus-visible` outlines.
- **Color-independent status:** All badges, orbit lines (`strokeDasharray` vs solid), and delivery/location states pair color with explicit text labels and icons.
