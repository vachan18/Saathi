# Design System — SAATHI 30

**Document Status:** Approved Specification Baseline
**Implementation Target:** Tailwind CSS v4 (`src/styles/index.css`) + Lucide React (`lucide-react`)

---

## 1. Color Tokens

### 1.1 Brand Palette (Handoff Preserved)

| Token Name              | Hex       | Role & Usage                                                                                                            |
| ----------------------- | --------- | ----------------------------------------------------------------------------------------------------------------------- |
| `--color-navy`          | `#101B2D` | Primary brand anchor, dark-mode/Zero-Think primary surface, high-contrast headings on light surfaces.                   |
| `--color-emergency-red` | `#F04444` | SOS trigger button, active distress pulse, Orbit escalation alerts, critical errors, low location confidence.           |
| `--color-success-green` | `#16A37A` | "I Am Safe" resolution, Helper accepted/en-route confirmation, High Location Confidence (`<= 15 m`), verified contacts. |
| `--color-background`    | `#F5F7FA` | Primary light-mode application canvas.                                                                                  |
| `--color-secondary`     | `#8B9BB0` | Muted metadata, timestamps, secondary labels, inactive icons, subtle borders.                                           |
| `--color-white`         | `#FFFFFF` | Elevated cards on light canvas, primary foreground text on Navy/Red/Green surfaces.                                     |

### 1.2 Semantic & Surface Extensions

| Token Name                    | Hex       | Role & Usage                                                                            |
| ----------------------------- | --------- | --------------------------------------------------------------------------------------- |
| `--color-navy-elevated`       | `#18263D` | Card surface inside Zero-Think dark mode (`#101B2D` canvas).                            |
| `--color-navy-border`         | `#24344D` | Subtle 1px divider/border on Navy surfaces.                                             |
| `--color-border-light`        | `#E2E8F0` | 1px border on `#FFFFFF` cards over `#F5F7FA`.                                           |
| `--color-emergency-red-hover` | `#DC2626` | Hover/active state for Emergency Red CTAs.                                              |
| `--color-emergency-red-tint`  | `#FEF2F2` | Soft alert banner background on light surfaces.                                         |
| `--color-success-green-tint`  | `#ECFDF5` | Soft confirmation badge background on light surfaces.                                   |
| `--color-warning-amber`       | `#D97706` | Medium Location Confidence (`16–50 m`), Rescue Relay in-progress, offline sync pending. |
| `--color-warning-amber-tint`  | `#FFFBEB` | Soft warning banner background.                                                         |
| `--color-info-blue`           | `#2563EB` | Simulator `[SIMULATION]` watermark, informational tooltips.                             |

### 1.3 Contrast Rules

- `#FFFFFF` on `#101B2D` (Navy): **16.5:1** (WCAG AAA)
- `#101B2D` on `#FFFFFF` / `#F5F7FA`: **15.4:1+** (WCAG AAA)
- `#FFFFFF` on `#F04444`: Use bold `>= 18px` or `14px` bold for interactive SOS triggers/badges; pair with `#101B2D` or `#B91C1C` text on `#FEF2F2` tints for body copy (`>= 4.5:1`).
- `#FFFFFF` on `#16A37A`: Use bold `>= 16px` for buttons/badges; use `#0F7657` for small body text on light backgrounds (`>= 4.5:1`).
- `#8B9BB0` is reserved for secondary labels on `#101B2D` or decorative icons; on `#FFFFFF`/`#F5F7FA`, use `#475569` for body-sized secondary text to maintain `>= 4.5:1` contrast.

---

## 2. Typography

- **Primary Sans Stack:** `'Inter', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif`
- **Monospace Stack (Timers, Coordinates, Accuracy):** `'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace` with `font-variant-numeric: tabular-nums`

| Scale Token    | Size / Line-Height          | Weight | Usage                                                   |
| -------------- | --------------------------- | ------ | ------------------------------------------------------- |
| `text-display` | `36px / 44px` (`2.25rem`)   | `700`  | 30-second countdown, Zero-Think primary status headline |
| `text-h1`      | `28px / 36px` (`1.75rem`)   | `700`  | Screen titles (`SAATHI 30`, `Zero-Think Mode`)          |
| `text-h2`      | `20px / 28px` (`1.25rem`)   | `600`  | Section headers, Helper dispatch title                  |
| `text-h3`      | `16px / 24px` (`1rem`)      | `600`  | Card titles, Passport section headings                  |
| `text-body`    | `15px / 22px` (`0.9375rem`) | `400`  | Primary descriptions, timeline entries                  |
| `text-caption` | `13px / 18px` (`0.8125rem`) | `500`  | Location confidence pill, timestamps, helper distance   |
| `text-micro`   | `11px / 16px` (`0.6875rem`) | `600`  | Uppercase tracking-wide status tags (`ORBIT 1 • 250M`)  |

---

## 3. Spacing & Touch Targets

- **Base Unit:** `4px` (`0.25rem`).
- **Standard Scale:** `4, 8, 12, 16, 20, 24, 32, 40, 48, 64` px.
- **Page Gutter:** `16px` on mobile (`< 640px`), `24px` on tablet/desktop.
- **Card Padding:** `16px` compact, `24px` standard.
- **Minimum Touch Target:**
  - Standard interactive controls: `44 x 44 px` minimum.
  - Zero-Think Mode controls (`Cancel`, `Silent Mode`, `I Am Safe`): `56 px` minimum height.
  - Primary SOS Trigger (`PulseTrigger`): `128 x 128 px` to `160 x 160 px` circular target centered in the thumb zone.

---

## 4. Component Hierarchy

1. **Primitives (`src/components/ui/`):**
   - `Button` (variants: `emergency`, `primary`, `success`, `secondary`, `ghost`, `hold-confirm`)
   - `Badge` / `StatusPill` (Location Confidence, Orbit Tier, Simulation Tag)
   - `Card` (light `#FFFFFF` and dark `#18263D` variants)
   - `ToggleSwitch` (accessible `role="switch"`, `44px` hit area)
   - `ModalDrawer` (focus-trapped bottom sheet on mobile, centered dialog on desktop)
2. **Domain Composites (`src/components/rescue/`):**
   - `PulseTrigger` — Living Interface circular SOS button with hold-progress ring
   - `OrbitRadar` — Concentric 250 m / 1 km / 2 km radar with responder pins
   - `LocationConfidencePill` — Accuracy (`±Xm`), tier badge, and source label
   - `RescueTimeline` / `TimelineItem` — Chronological milestone feed
   - `EmergencyPassportCard` — Scoped medical/ID summary + QR block
   - `SilentDecoySurface` — Low-contrast utility cover for `S-05`
   - `SimulatorControlBar` — Scenario selector + `1x/2x` playback bar
3. **Layout Shells (`src/app/`):**
   - `StandardShell` (Header + Main + Role Nav for `S-01`, `S-02`, `S-08`, `S-09`, `S-12`)
   - `ZeroThinkShell` (Locked dark `#101B2D` canvas with 3-item emergency dock for `S-04`, `S-06`, `S-07`)
   - `SilentShell` (Dimmed covert canvas for `S-05`)

---

## 5. Border Radii & Shadows

| Token           | Value    | Usage                                         |
| --------------- | -------- | --------------------------------------------- |
| `--radius-sm`   | `8px`    | Badges, small inputs, timeline chips          |
| `--radius-md`   | `12px`   | Buttons, list rows, alert banners             |
| `--radius-lg`   | `16px`   | Standard cards, Passport sections             |
| `--radius-xl`   | `24px`   | Bottom sheets, Hero readiness card            |
| `--radius-full` | `9999px` | SOS `PulseTrigger`, Orbit rings, status pills |

- **Shadows:**
  - `shadow-card`: `0 1px 3px rgba(16, 27, 45, 0.08), 0 1px 2px rgba(16, 27, 45, 0.04)`
  - `shadow-sos-glow`: `0 0 0 8px rgba(240, 68, 68, 0.18), 0 12px 28px rgba(240, 68, 68, 0.35)`
  - `shadow-safe-glow`: `0 0 0 6px rgba(22, 163, 122, 0.16), 0 8px 20px rgba(22, 163, 122, 0.25)`

---

## 6. Iconography

- **Library:** `lucide-react` exclusively (no mixed icon packs).
- **Stroke Width:** `2px` default (`1.75px` for dense timeline items).
- **Sizes:** `16px` (inline badge), `20px` (button/nav), `24px` (card header), `32–40px` (SOS trigger / hero state).
- **Accessibility:** Decorative icons always carry `aria-hidden="true"`; icon-only buttons require `aria-label`.

---

## 7. Motion Principles (Living Interface / Pulse UX)

1. **Purposeful Liveness:** Motion communicates system state, never decoration.
   - _Idle Ready:_ Gentle `3.0s` ease-in-out opacity/scale breathe (`1.0 -> 1.04`).
   - _Countdown / Active Distress:_ Crisp `1.2s` radial pulse ring synchronized with the `30s` SLA.
   - _Transition Snappiness:_ Screen transitions into `S-03` / `S-04` complete in `<= 180ms` (`cubic-bezier(0.2, 0, 0, 1)`).
2. **Reduced Motion Compliance:** Under `@media (prefers-reduced-motion: reduce)`, all pulse animations and radar sweeps are replaced with static high-contrast borders and numeric countdowns.
3. **Silent Mode Override:** When `S-05` is active, all bright flashing or pulsing animations are disabled.

---

## 8. Responsive Breakpoints

| Breakpoint           | Width            | Layout Behavior                                                                                                                                          |
| -------------------- | ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Mobile (Primary)** | `360px – 639px`  | Single-column stack, bottom-anchored thumb-zone SOS trigger, bottom-sheet drawers.                                                                       |
| **Tablet**           | `640px – 1023px` | Centered `max-w-xl` distress column or 2-column split for `S-06` Map + `S-07` Timeline.                                                                  |
| **Desktop**          | `1024px+`        | 2-column Family/Helper/Simulator command layout (`Map/Orbit` left + `Timeline/Passport` right); Victim SOS remains centered `max-w-lg` for visual focus. |

---

## 9. Accessibility Standards

- **Compliance Target:** WCAG 2.1 Level AA across all screens; Level AAA contrast (`>= 7:1`) on `S-04` Zero-Think Mode.
- **Screen Reader Live Regions:**
  - `S-03` countdown and `S-04` Orbit/Helper milestones announce via `aria-live="assertive"` (suppressed visually/audibly only if user device is muted; DOM updates remain accessible).
  - Non-urgent timeline updates use `aria-live="polite"`.
- **Keyboard & Switch Control:** Every hold-to-trigger or hold-to-resolve control supports both pointer hold (`onPointerDown`/`onPointerUp`) and keyboard `Space`/`Enter` hold or accessible fallback action.
- **No Color-Only Meaning:** Every status (Red/Amber/Green) pairs color with an explicit icon and text label (`High ±8m`, `Orbit 2 • 1km`, `Safe`).
