# UX Architecture — SAATHI 30

**Document Status:** Approved Specification Baseline
**Scope:** 12-Screen Architecture, Screen Dependencies, Navigation Rules, and Emergency Interaction Flows

---

## 1. 12-Screen Architecture

| ID     | Screen Name                             | Primary Role(s)                                     | Core Purpose & Key Elements                                                                                                                                                                                                                                                                                                |
| ------ | --------------------------------------- | --------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `S-01` | **Landing & Role Entry**                | All                                                 | Value proposition (_"Your emergency. One action. A network of help."_), role selection (`Person in Distress`, `Trusted Contact`, `Nearby Helper`), permission pre-flight explainer, and quick entry into Home or Simulator.                                                                                                |
| `S-02` | **Home / Readiness Hub**                | Victim, Helper                                      | Living Interface / Pulse UX readiness ring, **Location Confidence** pill, primary **One-Action SOS** trigger, **Silent Rescue** pre-arm toggle, **Voice Guard** toggle, **Helper Availability** switch, and quick links to Passport, Contacts, and Rescue Simulator.                                                       |
| `S-03` | **SOS Trigger & Countdown Overlay**     | Victim                                              | Full-screen 3-second cancelable countdown (`3 -> 2 -> 1`), haptic/voice pulse, **Send Now** immediate-lock button, **Cancel SOS** button, and **Switch to Silent Rescue** toggle.                                                                                                                                          |
| `S-04` | **Zero-Think Active Distress**          | Victim                                              | Ultra-minimalist, high-contrast active SOS screen. Displays `00:30` SLA & elapsed timer, active **Rescue Orbit** ring, acknowledged Family/Helper count, Location Confidence pill, Silent Mode toggle, quick status chips (`Injured`, `Cannot Speak`), `112` dialer bridge, and **Hold 2s: I Am Safe** resolution control. |
| `S-05` | **Silent Rescue Discreet Screen**       | Victim                                              | Covert, dimmed neutral decoy interface (weather/utility style) with zero audible alerts. Features a subtle corner status dot (`Orbit Active` / `Helper En Route`) and a covert `3s` hold gesture to reveal controls or resolve safely.                                                                                     |
| `S-06` | **Rescue Orbit & Live Map**             | Victim, Family, Helper                              | Concentric **Orbit 1 (250 m) / Orbit 2 (1 km) / Orbit 3 (2 km)** visualization, Victim pin with **Location Confidence** accuracy circle, live Helper pins & ETAs, and **Rescue Relay** handoff status.                                                                                                                     |
| `S-07` | **Rescue Timeline & Comms Feed**        | Victim, Family, Accepted Helper                     | Chronological, timestamped event ledger (`SOS_TRIGGERED`, `LOCATION_LOCKED`, `ORBIT_EXPANDED`, `HELPER_ACCEPTED`, `RELAY_REASSIGNED`, `HELPER_ARRIVED`, `RESOLVED_SAFE`) plus one-tap preset check-in notes.                                                                                                               |
| `S-08` | **Digital Emergency Passport**          | Victim (Edit), Family & Accepted Helper (Read-Only) | Portable medical & identity card: Name, Blood Group, Allergies, Chronic Conditions, Medications, Preferred Language, Emergency Notes, Trusted Contacts summary, and ephemeral QR/share card during active SOS.                                                                                                             |
| `S-09` | **Trusted Contacts & Circle Setup**     | Victim                                              | Manage 2–5 prioritized Inner Orbit contacts, view invite verification status (`Pending` / `Verified`), reorder priority, and test alert delivery.                                                                                                                                                                          |
| `S-10` | **Helper Alert & Dispatch**             | Helper                                              | High-priority incoming SOS modal/screen showing distance (`180 m`), Location Confidence, Silent Rescue warning, `10s` Rescue Relay countdown, **Accept & Respond** primary CTA, and **Pass** secondary CTA.                                                                                                                |
| `S-11` | **Helper En-Route & Arrival Handshake** | Helper                                              | Live bearing/distance/ETA to Victim, scoped Victim **Emergency Passport** snippet (blood group, allergies, critical notes), Silent Approach banner, **I Have Arrived** button, and **Handed Off / Safe** completion flow.                                                                                                  |
| `S-12` | **Rescue Simulator & Debrief**          | All / Evaluator                                     | Interactive sandbox running the 30-second PS-1 flow with synthetic Family & Helper actors. Supports presets (`Standard 30s`, `Silent Rescue`, `Low GPS`, `Relay Escalation`, `Offline SMS`), `1x/2x` playback, and post-run debrief scorecard.                                                                             |

---

## 2. Screen Dependency Matrix

| Screen | Depends On (Data / Prerequisites)                 | Can Transition To                                                     | Guard / Lock Rules                                                                                                             |
| ------ | ------------------------------------------------- | --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `S-01` | None (entry point)                                | `S-02`, `S-09`, `S-12`, `S-06` (via deep-link)                        | Deep-linked Family/Helper tokens bypass `S-01` directly to `S-06` or `S-10`.                                                   |
| `S-02` | Role state, Geolocation snapshot, Contacts count  | `S-03`, `S-08`, `S-09`, `S-10` (when Helper ping arrives), `S-12`     | Always renders SOS trigger even if Contacts/Passport are empty.                                                                |
| `S-03` | Trigger event from `S-02` or Voice Guard          | `S-04` (at `0s`), `S-05` (if Silent), `S-02` (on Cancel)              | Cannot navigate to Settings/Passport during countdown.                                                                         |
| `S-04` | Active `Incident` (`status === 'active'`)         | `S-05`, `S-06`, `S-07`, `S-08`, `S-02` (only via Hold 2s "I Am Safe") | **Zero-Think Lock:** Standard bottom/top navigation is hidden; only `S-05`, `S-06`, `S-07`, `S-08` drawers/tabs are reachable. |
| `S-05` | Active `Incident` + `silentMode === true`         | `S-04` (covert reveal), `S-02` (covert `3s` resolve)                  | Audio & vibration strictly muted; no confirmation dialogs with sound.                                                          |
| `S-06` | Active `Incident` + `LocationConfidence`          | `S-04`, `S-07`, `S-08`, `S-02` (post-resolution)                      | Helper access restricted to Victim pin only after `dispatch.status === 'accepted'`.                                            |
| `S-07` | Active or archived `Incident`                     | `S-04`, `S-06`, `S-08`, `S-02`                                        | Events are read-only; only preset check-ins can be appended.                                                                   |
| `S-08` | User profile / Active incident token              | `S-02`, `S-04`, `S-06`, `S-11`                                        | Edit controls hidden for Family & Helpers (strictly read-only).                                                                |
| `S-09` | Authenticated / local Victim profile              | `S-02`, `S-08`                                                        | Locked during active `S-04` / `S-05` distress to prevent distraction.                                                          |
| `S-10` | Helper Availability ON + incoming `OrbitDispatch` | `S-11` (on Accept), `S-02` (on Pass / 10s Timeout)                    | Atomic lock check (`409` if already claimed by another Helper).                                                                |
| `S-11` | Accepted `OrbitDispatch`                          | `S-07`, `S-08` (scoped), `S-02` (on Safe / Handed Off)                | Automatically revokes Victim location & Passport access when incident resolves.                                                |
| `S-12` | Local Simulator Engine (no backend required)      | `S-02`, plus simulated `S-03`–`S-07` views                            | Always displays `[SIMULATION — NO REAL ALERTS SENT]` banner.                                                                   |

---

## 3. Navigation & Emergency Interaction Flows

```mermaid
flowchart TD
    S01["S-01 Landing & Role Entry"] --> S02["S-02 Home / Readiness Hub"]
    S02 -->|"Hold 1.5s / Voice Trigger"| S03["S-03 SOS Countdown (3s)"]
    S03 -->|"Cancel before 0s"| S02
    S03 -->|"0s / Send Now (Standard)"| S04["S-04 Zero-Think Active Distress"]
    S03 -->|"0s / Send Now (Silent)"| S05["S-05 Silent Rescue Discreet"]
    S04 <-->|"Toggle Silent Mode"| S05
    S04 <--> S06["S-06 Rescue Orbit & Live Map"]
    S04 <--> S07["S-07 Rescue Timeline"]
    S04 <--> S08["S-08 Emergency Passport"]
    S04 -->|"Hold 2s: I Am Safe"| S02
    S05 -->|"Covert 3s Resolve"| S02

    S02 --> S09["S-09 Trusted Contacts"]
    S02 --> S12["S-12 Rescue Simulator"]

    S02 -->|"Helper Ping Received"| S10["S-10 Helper Alert & Dispatch"]
    S10 -->|"Pass / 10s Timeout (Relay)"| S02
    S10 -->|"Accept & Respond"| S11["S-11 Helper En-Route & Handshake"]
    S11 -->|"Arrived & Resolved"| S02
```

### 3.1 Emergency Interrupt & Navigation Rules

1. **Interrupt Priority:** An active SOS (`S-03`, `S-04`, `S-05`) or an incoming Helper Dispatch (`S-10`) overrides any non-emergency screen (`S-08`, `S-09`, `S-12`). If a user is inside `S-12` (Simulator) when a real Helper ping arrives, the Simulator pauses and `S-10` takes foreground.
2. **Zero-Think Navigation Lock:** While in `S-04`, standard app navigation is replaced by a 3-item emergency dock (`Status`, `Orbit Map`, `Timeline`) plus a single `Passport` quick-sheet so the user can never get lost in settings.
3. **Accidental Exit Prevention:** Exiting `S-04` requires a deliberate **2-second hold** on `I Am Safe` (or covert `3s` hold on `S-05`)—single taps never cancel an active emergency.
4. **Deep-Link Direct Entry:** Trusted Contacts clicking an SMS/Push alert link land directly on `S-06` (Live Map) with `S-07` (Timeline) one tap away, requiring zero menu traversal.
