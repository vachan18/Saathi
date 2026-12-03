# Motion Design System — SAATHI 30

**Version:** Phase 02  
**Canonical Sources:** `src/styles/index.css`, `src/lib/motion.ts`, `src/components/motion/MotionPrimitives.tsx`

---

## 1. Motion Principles

1. **Emergency-First Immediacy:** SOS activation, countdown cancellation, and emergency confirmations never wait for animations to complete.
2. **GPU-Composited Only:** Animate only `transform`, `opacity`, `color`, `background-color`, and `border-color`. Never animate `width`, `height`, `top`/`left`, or use `transition-all`.
3. **Calm & Purposeful:** Motion communicates spatial relationships (Rescue Orbit), state transitions (switch/progress), and non-blocking feedback (toasts/dialogs) without decorative clutter.
4. **Accessible & Silent-Mode Safe:** Respects OS `prefers-reduced-motion: reduce`, in-app `saathi-reduced-motion`, and `silentMode`.

---

## 2. Duration, Easing & Spring Tokens

### CSS Custom Properties (`src/styles/index.css`)

| Token                        | Value                          | Use Case                                         |
| ---------------------------- | ------------------------------ | ------------------------------------------------ |
| `--motion-duration-instant`  | `50ms`                         | Immediate press/hold ticks                       |
| `--motion-duration-fast`     | `120ms`                        | Buttons, switches, nav links, small controls     |
| `--motion-duration-normal`   | `200ms`                        | Cards, dialogs, toasts, list items               |
| `--motion-duration-moderate` | `300ms`                        | Progress fills (`scaleX`), SVG orbit lines/nodes |
| `--motion-duration-pulse`    | `2400ms`                       | Ambient SOS/orbit confidence rings               |
| `--motion-ease-standard`     | `cubic-bezier(0.2, 0, 0, 1)`   | State changes & progress fills                   |
| `--motion-ease-decelerate`   | `cubic-bezier(0, 0, 0.2, 1)`   | Screen/element entrances                         |
| `--motion-ease-accelerate`   | `cubic-bezier(0.3, 0, 1, 0.3)` | Element exits                                    |

### TypeScript Tokens (`src/lib/motion.ts`)

- `MOTION_DURATION`: `{ instant: 0.05, fast: 0.12, normal: 0.2, moderate: 0.3, pulse: 2.4 }`
- `MOTION_EASE`: `{ standard, decelerate, accelerate }`
- `MOTION_SPRING`: `tactile` (`stiffness: 420, damping: 32, mass: 0.8`), `overlay` (`stiffness: 360, damping: 28, mass: 0.9`)
- `MOTION_STAGGER`: `{ fast: 0.04, normal: 0.06, maxTotal: 0.4 }`
- `REDUCED_MOTION_TRANSITION`: `{ duration: 0.001 }`
- `INTERACTION_GESTURES`: `hoverScale`, `nodeHoverScale`, `pressScale`
- Variant presets: `pageTransitionVariants`, `staggerContainerVariants`, `staggerItemVariants`, `fadeInVariants`, `slideInVariants`, `scaleInVariants`, `scaleOverlayVariants`, `toastVariants`, `orbitNodeVariants`, `fadeSlideUpVariants`.

---

## 3. Reusable Motion Components (`src/components/motion/MotionPrimitives.tsx`)

All primitives use `m.*` from `motion/react` (compatible with `<LazyMotion features={domAnimation}>`):

- `PageTransition`
- `AnimatedPresence` (`AnimatePresence`)
- `StaggerContainer` & `StaggerItem`
- `FadeIn`, `SlideIn`, `ScaleIn`

---

## 4. Accessibility & Reduced Motion

- `@media (prefers-reduced-motion: reduce)` and `html.saathi-reduced-motion` override `--motion-duration-fast`/`normal`/`moderate` to `0.01ms` and disable ambient keyframes (`.animate-saathi-pulse`, `.animate-saathi-orbit-ring`, `.animate-saathi-dialog`, `.animate-saathi-fade-up`), while preserving essential loading spinners (`Loader2`).
- `MotionSystemProvider` in `src/app/AppRoutes.tsx` sets `<MotionConfig reducedMotion={accessibility.reducedMotion ? 'always' : 'user'}>`.
