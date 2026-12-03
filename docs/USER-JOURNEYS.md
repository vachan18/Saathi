# User Journeys — SAATHI 30

**Document Status:** Approved Specification Baseline
**Scope:** End-to-End Interaction Flows for Person in Distress, Trusted Contact, and Nearby Helper

---

## 1. Journey 1: Person in Distress (Victim)

### 1.1 Primary Happy Path — "Emergency Help in 30 Seconds" (PS-1)

| Stage                          | User Action                                                                       | System Response                                                                                                                                            | Screen                   | Timing                 |
| ------------------------------ | --------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------ | ---------------------- |
| **1. Entry / Readiness**       | Opens SAATHI 30 on mobile browser/PWA.                                            | Displays calm Living Interface pulse, Location Confidence pill (`High: ±10 m`), and prominent SOS trigger.                                                 | `S-02` Home Hub          | Pre-incident           |
| **2. One-Action Trigger**      | Presses and holds the SOS button for `1.5s` (or speaks configured voice trigger). | Launches 3-second cancelable countdown (`3… 2… 1…`) with haptic pulse and `aria-live` cue.                                                                 | `S-03` Countdown Overlay | `T + 0s` to `T + 3s`   |
| **3. SOS Lock & Capture**      | Releases or lets countdown finish (or taps "Send Now").                           | Locks `Incident` as `active`, captures high-accuracy GPS + Digital Emergency Passport snapshot, transitions to Zero-Think Mode.                            | `S-04` Zero-Think Mode   | `T + 3s`               |
| **4. Orbit 1 Dispatch**        | Keeps phone in hand or pocket; views minimal status.                              | Dispatches alerts to all **Trusted Contacts** and **Helpers within 250 m**; Rescue Timeline logs `SOS_TRIGGERED`, `LOCATION_LOCKED`, `ORBIT_1_DISPATCHED`. | `S-04` Zero-Think Mode   | `T + 5s`               |
| **5. Orbit Expansion / Relay** | (No action required) Waits or taps optional status ("Injured").                   | If 0 Helpers accept by `T+15s`, expands to **Orbit 2 (500 m–1 km)**; by `T+25s`, expands to **Orbit 3 (2 km)** and reveals one-tap `112` Emergency Dialer. | `S-04` / `S-06`          | `T + 15s` to `T + 25s` |
| **6. Responder Locked**        | Sees "Rohan (Helper) accepted — 180 m away (2 min)" + Family viewed indicator.    | Pulse shifts from urgent Red to stabilizing Success Green; Timeline updates live; Voice-First calmly speaks confirmation.                                  | `S-04` Zero-Think Mode   | `<= T + 30s`           |
| **7. Arrival & Resolution**    | Meets Helper / Family; holds "I Am Safe" for `2s`.                                | Marks `Incident` `resolved_safe`, notifies all active contacts/helpers, stops live GPS broadcast, shows brief summary.                                     | `S-04` -> `S-02`         | Completion             |

### 1.2 Variant A: Silent Rescue (Covert Threat)

1. **Entry:** User enables **Silent Mode** pre-emptively on `S-02` or taps the Silent toggle on `S-03`/`S-04`.
2. **Trigger:** User performs covert trigger; zero siren, zero vibration chime, zero spoken voice output.
3. **Active State (`S-05`):** Screen switches to a dimmed, low-contrast neutral decoy surface with a tiny status dot indicating `Orbit Active` and `Helper En Route`.
4. **Responder Coordination:** Family and Helpers receive a prominent **"SILENT RESCUE — Do NOT call loudly"** banner.
5. **Resolution:** User performs covert `3s` hold gesture to unlock/resolve safely.

### 1.3 Variant B: Offline / Denied GPS Fallback

1. **Denied GPS / Offline:** User triggers SOS while GPS is denied or network is offline.
2. **System Fallback:** `LocationConfidence` shows `Low / Manual`; SOS still locks locally using last cached coordinates (or prompts single-tap landmark text).
3. **Offline Relay:** System immediately generates a pre-filled SMS / shareable emergency packet containing coordinates, timestamp, and Digital Emergency Passport summary for one-tap native SMS dispatch, while queuing the incident for automatic cloud sync.

### 1.4 Variant C: Accidental Trigger (Cancel Grace)

1. User triggers SOS -> `S-03` shows 3-second countdown (`3… 2… 1…`).
2. User taps **"Cancel SOS"** before `0s`.
3. System aborts immediately, sends **zero** alerts, logs nothing to external contacts, and returns to `S-02`.

---

## 2. Journey 2: Trusted Contact (Family / Inner Circle)

| Stage                     | User Action                                                                                                | System Response                                                                                                  | Screen                  |
| ------------------------- | ---------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | ----------------------- |
| **1. Onboarding**         | Opens invite link from Victim and accepts Trusted Contact role.                                            | Verifies contact channel (Push/SMS/Web) and links to Victim's Inner Orbit.                                       | `S-01` / `S-09`         |
| **2. Receiving Alert**    | Receives urgent Push/SMS notification ("SAATHI 30: Priya triggered SOS — Tap to view live rescue").        | Opens deep-linked live incident view (`S-06`) bypassing non-essential onboarding.                                | `S-06` Live Map & Orbit |
| **3. Assessing Context**  | Checks Victim pin, **Location Confidence** (`High ±10 m`), and **Silent Mode** status.                     | Displays Victim's live location, confidence circle, and any Silent Rescue warning ("Do not call").               | `S-06` Live Map & Orbit |
| **4. Monitoring Network** | Switches to **Rescue Timeline** (`S-07`) and **Emergency Passport** (`S-08`).                              | Shows who else has viewed, whether a nearby Helper has accepted, and Victim's blood group/allergies/medications. | `S-07` / `S-08`         |
| **5. Coordinating**       | Taps "On My Way" quick check-in or calls local emergency services (`112`) with Victim's exact coordinates. | Appends `FAMILY_EN_ROUTE` to Rescue Timeline so Victim and Helper see family is engaged.                         | `S-07` Rescue Timeline  |
| **6. Resolution**         | Receives "Priya marked I Am Safe" notification.                                                            | Locks live map stream, archives incident summary, and returns to standby.                                        | `S-07` -> `S-02`        |

---

## 3. Journey 3: Nearby Bystander / Helper

| Stage                                    | User Action                                                                                                                | System Response                                                                                                                                        | Screen                 |
| ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------- |
| **1. Opt-In & Readiness**                | Enables **Helper Availability** ON, grants Location & Notification permissions, sets max radius (`250 m`–`2 km`).          | Registers Helper in active spatial standby pool.                                                                                                       | `S-02` / `S-01`        |
| **2. Incoming Orbit Ping**               | Receives urgent alert with distance (`180 m`), Location Confidence, Silent Mode flag, and `10s` Relay countdown.           | Displays high-priority dispatch card (`S-10`) with **Accept & Respond** and **Pass** actions.                                                          | `S-10` Helper Dispatch |
| **3a. Decline / Timeout (Rescue Relay)** | Taps **Pass** or does not respond within `10s`.                                                                            | Immediately expires dispatch and relays to the next closest Helper (`RELAY_REASSIGNED`) with zero penalty.                                             | `S-10` -> `S-02`       |
| **3b. Accept Dispatch**                  | Taps **Accept & Respond**.                                                                                                 | Atomically locks dispatch (`409` guard against duplicate accepts), notifies Victim & Family, and reveals Victim's exact pin + scoped Passport snippet. | `S-11` Helper En-Route |
| **4. En-Route Navigation**               | Follows bearing/distance/map toward Victim; reviews critical medical notes (e.g., severe allergy) and Silent Mode warning. | Streams Helper's live ETA and location to Victim (`S-04`) and Family (`S-06`).                                                                         | `S-11` Helper En-Route |
| **5. Arrival & Handshake**               | Reaches Victim and taps **"I Have Arrived"**.                                                                              | Logs `HELPER_ARRIVED` on Rescue Timeline; shows Victim/Family confirmation prompt.                                                                     | `S-11` / `S-07`        |
| **6. Resolution**                        | Victim marks "I Am Safe" (or emergency services take over and Helper taps "Handed Off").                                   | Closes Helper's access to Victim's live location and Passport immediately (privacy boundary), returns Helper to standby.                               | `S-11` -> `S-02`       |
