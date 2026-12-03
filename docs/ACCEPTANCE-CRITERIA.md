# Acceptance Criteria — SAATHI 30

**Document Status:** Approved Specification Baseline
**Traceability:** Mapped to `FR-01`–`FR-12` (`docs/PRODUCT-REQUIREMENTS.md`) and `S-01`–`S-12` (`docs/UX-ARCHITECTURE.md`)

---

## 1. Functional Acceptance Criteria

### AC-01: One-Action SOS & 3-Second Cancel Grace (`FR-01`, `S-02`, `S-03`)

- **Given** the user is on `S-02` Home Hub, **when** they hold the SOS trigger for `1.5s` (or use Instant Mode), **then** `S-03` opens with a visible `3 -> 2 -> 1` countdown and `aria-live="assertive"` announcement.
- **Given** `S-03` is counting down, **when** the user taps **Cancel SOS** before `0s`, **then** the countdown aborts, zero external alerts are sent, and the app returns to `S-02`.
- **Given** `S-03` reaches `0s` or the user taps **Send Now**, **then** the incident locks as `active` within `<= 3s` and transitions to `S-04` (or `S-05` if Silent Mode is enabled).

### AC-02: Zero-Think Active Distress Mode (`FR-02`, `S-04`)

- **Given** an active SOS in standard mode, **when** `S-04` renders, **then** standard navigation menus are hidden, contrast meets WCAG AAA (`>= 7:1` for primary text on `#101B2D`), and all primary controls have touch targets `>= 56px` height.
- **Given** the user is on `S-04`, **when** they tap **Hold 2s: I Am Safe** briefly (`< 2s`), **then** the SOS remains active; **when** they hold for `>= 2s`, **then** the incident transitions to `resolved_safe` and logs `RESOLVED_SAFE`.

### AC-03: Silent Rescue Mode (`FR-03`, `S-05`)

- **Given** Silent Rescue is enabled before or during SOS, **when** `S-05` is active, **then** `speechSynthesis` is cancelled, zero audio/siren/chime outputs occur, pulsing bright red animations are suppressed, and the UI displays a neutral low-contrast decoy surface.
- **Given** `silentMode === true`, **when** Family (`S-06`) or Helper (`S-10`/`S-11`) views the incident, **then** a prominent **"Silent Rescue Active — Do NOT call loudly"** warning is displayed.

### AC-04: Rescue Orbit Escalation (`FR-04`, `S-06`)

- **Given** an active SOS with `0` accepted Helpers, **when** elapsed time reaches `T+5s`, `T+15s`, and `T+25s`, **then** the Rescue Orbit automatically progresses from **Orbit 1 (250 m)** to **Orbit 2 (1 km)** and **Orbit 3 (2 km + 112 bridge)**, logging each expansion on the Rescue Timeline.
- **Given** a Helper accepts in Orbit 1, **when** `T+15s` arrives, **then** automatic Orbit expansion pauses unless the Victim manually taps **Boost Orbit Now**.

### AC-05: Rescue Relay & Handoff (`FR-05`, `S-06`, `S-10`)

- **Given** a Helper receives an `OrbitDispatch` on `S-10`, **when** they tap **Pass** or fail to respond within `10s`, **then** the dispatch expires and the next ranked Helper is notified within `<= 1s` with a `RELAY_REASSIGNED` timeline entry.
- **Given** two Helpers tap **Accept** simultaneously, **when** the second request arrives, **then** the backend returns `409 Conflict` and the second Helper sees "Another responder already accepted" without corrupting incident state.

### AC-06: Location Confidence & Fallbacks (`FR-06`, `S-02`, `S-04`, `S-06`)

- **Given** a geolocation fix with `accuracy <= 15m`, **when** rendered in `LocationConfidencePill`, **then** it displays **High** (`#16A37A`) with exact `±Xm` readout; `16–50m` displays **Medium** (`#D97706`); `> 50m` or `> 60s` stale displays **Low** (`#F04444`) with a **Refine Pin / Add Landmark** action.
- **Given** geolocation permission is `denied`, **when** the user triggers SOS, **then** SOS still activates without blocking, using cached coordinates or manual landmark input.

### AC-07: Rescue Timeline (`FR-07`, `S-07`)

- **Given** an active incident, **when** milestones occur (`SOS_TRIGGERED`, `LOCATION_LOCKED`, `ORBIT_1_DISPATCHED`, `HELPER_ACCEPTED`, `HELPER_ARRIVED`, `RESOLVED_SAFE`), **then** each appears in chronological order with actor role, icon, and timestamp, deduplicated across optimistic and server events.

### AC-08: Voice-First Experience (`FR-08`, `S-02`, `S-03`, `S-04`)

- **Given** Voice Guard is enabled and microphone permission is granted, **when** the user speaks the trigger phrase, **then** `S-03` countdown starts.
- **Given** microphone permission is denied or Speech API is unsupported, **when** the user opens `S-02`, **then** a non-blocking fallback notice appears and all tap/hold SOS controls remain 100% functional.

### AC-09: Digital Emergency Passport (`FR-09`, `S-08`)

- **Given** a Victim saves their Passport (blood group, allergies, medications, emergency notes), **when** an SOS is triggered, **then** Trusted Contacts and an Accepted Helper can view the read-only Passport; **when** the incident resolves, **then** the Helper's access to the Passport is immediately revoked.

### AC-10: Trusted Contacts & Helper Standby (`FR-10`, `S-09`, `S-10`)

- **Given** a Victim has 0 Trusted Contacts, **when** on `S-02`, **then** a non-blocking setup prompt appears while keeping SOS trigger enabled.
- **Given** a Helper toggles Availability ON without location/notification permissions, **then** the system prompts for required permissions before marking the Helper `available`.

### AC-11: Helper Arrival & Handshake (`FR-11`, `S-11`)

- **Given** an accepted Helper is on `S-11`, **when** they tap **I Have Arrived**, **then** `HELPER_ARRIVED` is logged on `S-07` for Victim and Family; **when** the Victim confirms **I Am Safe**, **then** live Victim coordinates are cleared from the Helper's view.

### AC-12: Rescue Simulator (`FR-12`, `S-12`)

- **Given** any user opens `S-12` Rescue Simulator and runs any preset (`Standard 30s`, `Silent Rescue`, `Low GPS`, `Relay Escalation`, `Offline SMS`), **then** the full PS-1 state machine executes locally with a persistent `[SIMULATION]` badge, **zero** real network alerts are sent, and a debrief scorecard is shown upon completion.

---

## 2. Non-Functional & Quality Gate Criteria

1. **PS-1 Latency Budget:** First-wave Orbit 1 dispatch completes within `<= 5s` of SOS lock; full 3-tier Orbit escalation completes within the `30s` PS-1 window.
2. **Offline Resilience:** Triggering SOS while offline generates a valid pre-populated SMS/share payload and queues incident state locally without crashing or hanging.
3. **Accessibility:** Zero WCAG 2.1 AA violations; `prefers-reduced-motion: reduce` disables pulsing animations while preserving state clarity.
4. **Security & Privacy:** Zero PII (coordinates, phone numbers, medical notes) logged to `console.*`; zero `dangerouslySetInnerHTML` usage; strict TypeScript (`0` `any`, `0` `@ts-ignore`).
5. **Engineering Gates:** `npm run lint`, `npm run format:check`, `npm run typecheck`, `npm run test:run`, and `npm run build` all exit with code `0`.
