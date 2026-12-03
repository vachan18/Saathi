# SAATHI 30 — Phase 06: Rescue Orbit & Rescue Relay Motion Implementation

## 1. Data Contracts & Scope

Phase 06 implements restrained, state-backed motion for **Rescue Orbit** (`RescueOrbit.tsx`, `rescueOrbit.ts`) and **Rescue Relay** (`RescueRelayRoom.tsx`, `rescueRelayService.ts`, `types/relay.ts`) using `motion/react` (`m`, `AnimatedPresence`) and SAATHI 30 CSS motion tokens.

- **Rescue Orbit contracts (`types/emergency.ts`, `rescueOrbit.ts`):**
  - `OrbitParticipantStatus`: `'pending' | 'notified' | 'accepted' | 'en_route' | 'arrived' | 'completed' | 'inactive' | 'failed' | 'queued_offline'`
  - `RealtimeConnectionState`: `'connected' | 'reconnecting' | 'disconnected'`
  - Deterministic layout: `buildRescueOrbitModel` assigns `x`, `y`, `xPercent`, and `yPercent` by `OrbitTier` (`1 = 72px`, `2 = 120px`, `3 = 168px`).
- **Rescue Relay contracts (`types/relay.ts`):**
  - `RelayParticipantRole`: `'victim' | 'family' | 'trusted_contact' | 'helper'`
  - `RelayTaskStatus`: `'OFFERED' | 'ACCEPTED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED' | 'EXPIRED'`

---

## 2. Rescue Orbit Animation Architecture

- **Central Emergency Node:** Centered at `50% / 50%` with confidence-colored SVG ring (`#16A37A` high, `#D97706` medium/stale, `#F04444` low/unavailable), `.animate-saathi-orbit-ring` (disabled under `silentMode` and reduced motion), `hover:scale-105`, and `active:scale-95`.
- **Participant Nodes:** Wrapped in `AnimatedPresence` with `orbitNodeVariants` (`hidden`, `visible`, `exit`), `whileHover={{ scale: 1.08 }}`, `whileTap={{ scale: 0.96 }}`, and smooth `left`/`top` CSS transitions (`--motion-duration-moderate`, `--motion-ease-standard`) when deterministic positions update on join/leave.
- **Connection Lines:** SVG `<line>` elements animate `stroke`, `strokeOpacity` (`0.95` active responder vs `0.72` unconfirmed), and `strokeWidth` smoothly. Dashed lines (`strokeDasharray`) explicitly distinguish unconfirmed/offline/failed links from confirmed active responders.
- **Realtime & Detail Card:** `Realtime Disconnected` notice uses `AnimatedPresence` + `SlideIn`; the Selected Node Detail Card uses `FadeIn` keyed by `selectedId` without delaying node selection.

---

## 3. Rescue Relay Coordination Motion

- **Synchronization & Errors:** `Resync Room` tracks `isResyncing` (`isLoading={isResyncing}`, `"Resyncing…"` label) and `errorBanner` uses `AnimatedPresence` + `SlideIn`.
- **Participants & Tasks:** Participant badges and task cards enter with `.animate-saathi-fade-up`; task status badges transition color tokens via `--motion-duration-fast`; participant list, task list, and timeline `<ol>` expose `aria-live="polite"`.
- **Relay Timeline:** New `RelayTimelineEvent` entries animate in with `.animate-saathi-fade-up` without shifting room controls.

---

## 4. Accessibility & Performance

- `aria-live="polite"` on Rescue Orbit summary, selected node detail card, Rescue Relay participant list, task list, and timeline.
- `prefers-reduced-motion` and `.saathi-reduced-motion` collapse CSS transition/animation durations and disable `.animate-saathi-orbit-ring`.
- No second animation library introduced; subscriptions (`unsubscribe?.()`) and async `init()` calls clean up on unmount.
