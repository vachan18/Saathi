# Phase 04 Implementation — Onboarding & Home Hub Motion

**Branch:** `feat/phase-04-onboarding-hub-motion`

---

## 1. Components Modified

- `src/pages/LandingPage.tsx`:
  - Kept initial `/` mount at `opacity: 1` (zero `motion/react` import) to preserve **100/100** Mobile & Desktop Lighthouse scores.
  - Added `active:scale-[0.98]` + tokenized `transition-[color,transform]` on setup step tabs.
  - Added `.animate-saathi-fade-up` on newly added Trusted Contact list items (`<li>`) and validation error alerts (`role="alert"`).
  - Standardized remove-contact button hover transition onto `--motion-duration-fast` / `--motion-ease-standard`.
- `src/components/onboarding/OnboardingOrbitPreview.tsx`:
  - Standardized center `YOU` node and user-added contact node transitions onto `--motion-duration-fast` / `--motion-ease-standard`, with `.animate-saathi-fade-up` on newly added contact nodes.
- `src/pages/HomeHubPage.tsx`:
  - Wrapped conditional status banners (`lastResolvedIncident`, `duplicateSosNotice`, offline `NetworkFailureBanner`) in `AnimatedPresence` + `SlideIn` / `FadeIn`.
  - Kept the primary **SOS Trigger Card** outside `StaggerContainer` so SOS activation remains immediate with zero entrance delay.
  - Wrapped secondary cards (`LocationStatusCard` in `FadeIn`; `VoiceGuardCard`, `AccessibilityControlsCard`, `EmergencyHistoryCard`, and the 3 shortcut cards in `StaggerContainer` + `StaggerItem`).
  - Added subtle hover elevation (`hover:border-navy/25 hover:shadow-md`) on the 3 shortcut cards (`Trusted Circle`, `Emergency Passport`, `Rescue Simulator`).

## 2. State Transitions Covered

- **Onboarding:** Step tab switching, `scaleX` progress bar updates (`Language`, `Location`, `Contacts`), GPS granted/denied/pending badge updates, contact validation error feedback, and contact list item addition/removal.
- **Home Hub:** Resolved-safe banner, duplicate SOS notice, offline `NetworkFailureBanner`, `silentMode` ambient pulse suppression, and shortcut card hover/press states.
