# Motion Audit — SAATHI 30

**Audit Date:** 2026-12-03  
**Scope:** `src/pages/`, `src/components/`, `src/layouts/`, `src/styles/index.css`, `src/app/AppRoutes.tsx`

---

## 1. Baseline Inventory & Findings

1. **Missing Centralized Tokens:** `src/styles/index.css` `@theme` defined color, typography, radius, and shadow tokens, with no `--motion-duration-*` or `--motion-ease-*` tokens.
2. **Inconsistent Ad-Hoc Transitions:** Components used mixed Tailwind durations (`duration-75`, `duration-150`, `duration-200`, `duration-300`) and inline `motion/react` timings (`0.16s`, `0.18s`, `0.22s`).
3. **Performance-Heavy `transition-all` & `width` Animations:**
   - `Button.tsx` used `transition-all duration-150`.
   - `RescueOrbit.tsx` SVG `<line>` elements used `transition-all duration-300`.
   - `PassportPage.tsx`, `LandingPage.tsx`, and `EmergencyDashboardPage.tsx` (hold-to-resolve progress) animated `width` instead of GPU-composited `transform: scaleX()`.
4. **Hover/Transform Conflict:** `RescueOrbit.tsx` participant nodes combined `motion.button` `scale` with `transition-colors duration-300 hover:scale-110`.
5. **Missing Dialog & List Entry Motion:** `Dialog.tsx`, `ContactsPage.tsx` contact cards, and `RescueRelayRoom.tsx` task cards mounted abruptly without subtle entrance feedback.
6. **Reduced-Motion & Silent-Mode Gaps:**
   - `HomeHubPage.tsx` SOS pulse did not suppress `.animate-saathi-pulse` during `silentMode`.
   - `MotionConfig` was not wired to `accessibility.reducedMotion` across lazy routes.

---

## 2. Remediation Summary

All findings above were resolved in the centralized motion system (`src/lib/motion.ts`, `src/styles/index.css`, `src/components/motion/MotionPrimitives.tsx`, and `MotionSystemProvider` in `src/app/AppRoutes.tsx`) while preserving `/` **100/100** Lighthouse scores.
