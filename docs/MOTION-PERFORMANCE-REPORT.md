# SAATHI 30 — Motion Performance Report

## 1. Bundle & Code-Splitting Architecture

- **`/` (Landing / Onboarding) isolation:** `LandingPage.tsx` and `OnboardingOrbitPreview.tsx` use pure CSS motion tokens (`src/styles/index.css`) and do not import `motion/react`.
- **Lazy motion features:** `AppRoutes.tsx` wraps the app in `<LazyMotion features={loadMotionFeatures} strict>` so `domAnimation` loads asynchronously (`load-features` chunk) without blocking first paint on `/`.

## 2. Runtime Performance Audit

- **GPU-composited properties:** Keyframes (`saathi-pulse`, `saathi-orbit-ring`, `saathi-dialog-in`, `saathi-fade-up`) and `motion/react` presets (`src/lib/motion.ts`) animate `transform` (`translateY`, `scale`, `scaleX`) and `opacity` rather than layout geometry (`width`, `height`, `margin`).
- **Deterministic SVG & Orbit rendering:** `RescueOrbit` positions nodes deterministically via `buildRescueOrbitModel` (`400×400` SVG viewBox) without per-frame JS timers or particle loops.
- **Blur & filter discipline:** Static `backdrop-blur-*` is limited to sticky headers and modal backdrops; no animated CSS `filter` or blur transitions are used.
- **Cleanup & memory safety:**
  - `EmergencyContext.tsx` cleans up countdown, staleness, and realtime subscriptions on unmount/session change.
  - `EmergencyDashboardPage.tsx` cleans up `holdIntervalRef` on pointer/key release and unmount.
  - `VoiceGuardCard.tsx` stops `SpeechRecognition` on unmount.
  - `RescueRelayRoom.tsx` cancels async init guards and calls `unsubscribe?.()` on unmount.

## 3. Observed Limitations

- Low-powered physical mobile hardware frame-time profiling (e.g., mid-tier Android CPU throttling) was not executed in this environment; all automated verification ran in `jsdom` and headless/local desktop Chromium.
