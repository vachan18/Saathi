# Product Requirements Document — SAATHI 30

**Tagline:** _Your emergency. One action. A network of help._
**Document Status:** Approved Specification Baseline
**Target Platform:** Responsive Web Application (Mobile-First PWA-Ready)

---

## 1. Product Analysis (Task 1)

### 1.1 Product Vision & Objectives

SAATHI 30 is a rapid-response emergency coordination platform engineered to eliminate the friction, panic, and fragmentation of traditional emergency calling and messaging. When a person is in acute distress, cognitive bandwidth collapses; multi-step menus, form-filling, and manual location sharing fail.

**Core Objectives:**

1. **Sub-30-Second First-Wave Dispatch (PS-1):** Move a user from a single emergency action to live location lock, Trusted Contact notification, and nearby Helper broadcast within **30 seconds**.
2. **Zero-Cognitive-Load Interaction:** Replace complex navigation during emergencies with a single-action, high-contrast, thumb-reachable interface (**Zero-Think Mode**).
3. **Resilient Multi-Layer Help:** Combine personal Inner Circle contacts (**Family / Trusted Contacts**) with hyperlocal community responders (**Nearby Helpers**) through expanding **Rescue Orbits** and automated **Rescue Relay** fallbacks.
4. **Safety Across Threat Contexts:** Support both high-visibility distress deterrence and covert **Silent Rescue** when audible alarms or bright screens increase danger.
5. **Verifiable Trust & Readiness:** Surface explicit **Location Confidence**, an immutable **Rescue Timeline**, a portable **Digital Emergency Passport**, and an interactive **Rescue Simulator** for risk-free rehearsal.

---

### 1.2 PS-1: Emergency Help in 30 Seconds

PS-1 defines the non-negotiable end-to-end latency budget from the moment a user initiates an SOS to confirmed multi-channel help dispatch:

| Window    | Milestone                     | System & Network Actions                                                                                                                                                                            |
| --------- | ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `T + 0s`  | **Trigger**                   | User performs one action (hold/tap SOS, voice command, or covert gesture). Optional 3-second cancel grace window starts (bypassable via instant-lock).                                              |
| `T + 3s`  | **Lock & Capture**            | SOS locks active. Geolocation lock attempted (`highAccuracy`), cached last-known coordinates attached immediately if GPS is warming up, Digital Emergency Passport snapshot packaged.               |
| `T + 5s`  | **Orbit 1 Dispatch**          | Inner Orbit alerts sent simultaneously to all **Trusted Contacts** and available **Helpers within 250 m** via WebSocket + Push + SMS fallback.                                                      |
| `T + 15s` | **Orbit 2 & Relay Check**     | If no Helper has accepted, **Rescue Orbit** expands to **500 m – 1 km**; unacknowledged Trusted Contact channels trigger **Rescue Relay** escalation.                                               |
| `T + 25s` | **Orbit 3 & External Bridge** | If still unacknowledged, Orbit expands to **2 km** community radius and surfaces one-tap local emergency service dialer (`112` / regional equivalent) with pre-formatted location/Passport summary. |
| `T + 30s` | **Confirmed Network State**   | User sees live acknowledgement count, active Orbit radius, Location Confidence badge, and real-time **Rescue Timeline** updates.                                                                    |

---

### 1.3 Target Users & Personas

| Persona                                             | Profile                                                                                                      | Primary Context                                                                                                  | Core Need                                                                                                                                             |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Aarav / Priya — Person in Distress (Victim)**     | Commuter, student, solo traveler, elderly individual, or survivor in a high-stress or unsafe situation.      | Panicked, injured, low-light, one-handed, or under threat where screen/sound must stay discreet.                 | Trigger help in one action without reading instructions, know help is coming, and share exact location + medical info automatically.                  |
| **Meera — Trusted Contact (Family / Inner Circle)** | Parent, spouse, roommate, or close friend designated by the Victim.                                          | Receives an urgent alert while at work, home, or in transit; needs immediate clarity without calling repeatedly. | Know _where_ the Victim is (with confidence radius), _what_ is happening on the timeline, whether a local Helper is en route, and how to reach them.  |
| **Rohan — Nearby Bystander / Helper**               | Verified community member, campus volunteer, security responder, or trained first-aider within 250 m – 2 km. | Going about their day with Helper Availability toggled ON; receives an urgent nearby SOS ping.                   | See exact distance, direction, Location Confidence, and critical medical context; accept or pass cleanly within seconds so Rescue Relay never stalls. |
| **Evaluator / Trainer (Simulator User)**            | New user onboarding, safety coordinator, or hackathon/QA reviewer.                                           | Safe, non-emergency environment testing system behavior.                                                         | Rehearse the 30-second flow, Silent Rescue, and Orbit escalation without spamming real contacts.                                                      |

---

### 1.4 Role Model: Victim, Family, and Helper

| Capability                      | Person in Distress (Victim)    | Trusted Contact (Family)                                                                                    | Nearby Bystander (Helper)                                                                      |
| ------------------------------- | ------------------------------ | ----------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Trigger / Cancel SOS            | Full control                   | Can confirm "Safe" only with Victim PIN/co-confirmation (cannot silently cancel mid-distress without audit) | Cannot cancel Victim SOS                                                                       |
| View Live Victim Location       | Own location + confidence      | Full live location + confidence radius during active SOS                                                    | Live location + bearing only after accepting dispatch (scoped to active incident)              |
| View Digital Emergency Passport | Full read/write                | Read-only emergency summary during active SOS                                                               | Scoped medical/first-aid summary (blood group, allergies, critical conditions) after accepting |
| Rescue Orbit Control            | Automatic + manual Orbit boost | Views active Orbit & escalation state                                                                       | Receives ping based on proximity & availability                                                |
| Rescue Timeline                 | Full read + quick status notes | Full read + family check-in notes                                                                           | Scoped read + En-Route / Arrived / Handshake events                                            |
| Silent Rescue Mode              | Toggle before or during SOS    | Sees "Silent Mode Active — Do Not Call Loudly" warning                                                      | Sees "Silent Approach Recommended" indicator                                                   |

---

### 1.5 Core Product Pillars

1. **Rescue Orbit:** Concentric, time-gated escalation rings around the Victim's locked coordinates.
   - **Orbit 1 (T+5s, 0–250 m + Trusted Contacts):** Immediate proximity and highest-trust responders.
   - **Orbit 2 (T+15s, 250 m–1 km):** Broader verified community helpers when Orbit 1 has zero acceptances.
   - **Orbit 3 (T+25s, 1 km–2 km + Emergency Services Bridge):** Maximum community reach plus one-tap emergency dialer with copyable location/medical card.
2. **Rescue Relay:** Deterministic fallback and handoff engine. If a dispatched Helper declines, times out (`10s` no response), or loses connectivity en route, Rescue Relay immediately promotes the next closest available Helper and logs the handoff in the Rescue Timeline. If primary WebSocket/Push fails, it falls back to SMS/share-link payload generation.
3. **Living Interface / Pulse UX:** Biometric-inspired visual heartbeat across the UI.
   - _Idle/Ready:_ Calm breathing Navy/Green pulse confirming GPS & network readiness.
   - _Countdown/Escalating:_ Crisp Emergency Red rhythmic pulse synchronized to the 30-second SLA window.
   - _Helper En Route:_ Stabilizing teal/Success Green pulse confirming active responder lock.
   - Respects `prefers-reduced-motion` by switching to high-contrast static state rings and numeric counters.
4. **Zero-Think Mode:** Automatically activates when SOS locks. Strips all non-essential navigation, secondary tabs, and text density. Exposes only: live pulse status, Location Confidence pill, active Orbit/Helper count, Silent Mode toggle, and a deliberate "I Am Safe" hold-to-resolve control.
5. **Silent Rescue:** Designed for covert emergencies (domestic threat, stalking, captivity). Suppresses all audible sirens, voice narration, and vibration chimes; dims brightness/contrast or switches to a neutral decoy utility surface (e.g., weather/notes-style cover) with a subtle corner status dot and covert gesture to escalate or mark safe.
6. **Location Confidence:** Never displays a raw map pin as absolute truth. Always pairs coordinates with:
   - Accuracy radius in meters (`±8 m`).
   - Source (`GPS`, `Network/Wi-Fi`, `Cached`, `Manual Pin`).
   - Confidence tier: **High** (`<= 15 m`), **Medium** (`16–50 m`), **Low** (`> 50 m` or stale `> 60s`).
   - One-tap manual pin adjustment or landmark note when confidence is Low.
7. **Rescue Timeline:** Append-only, timestamped audit trail of every incident milestone (`Triggered`, `Location Locked`, `Orbit 1 Notified`, `Contact Viewed`, `Helper Accepted`, `Relay Reassigned`, `Helper Arrived`, `Resolved Safe`). Visible identically (within role scope) to Victim, Family, and Accepted Helper.
8. **Voice-First Experience:** Supports hands-free SOS activation via configurable voice phrase / microphone button and speaks concise, calm status updates ("Help alerted. 2 contacts notified. Stay where you are.") when not in Silent Rescue mode. Gracefully degrades to visual/haptic cues if microphone/speech synthesis is unavailable or denied.
9. **Digital Emergency Passport:** Pre-configured, locally cached + encrypted portable card containing: full name, preferred language, blood group, allergies, chronic conditions, current medications, emergency notes, and prioritized Trusted Contacts. Generates a time-limited, read-only emergency view/QR code during an active SOS.
10. **Rescue Simulator:** Interactive training and verification sandbox accessible from the Home hub. Runs the complete 30-second PS-1 state machine using synthetic Helper and Trusted Contact actors so users can practice Zero-Think Mode, Silent Rescue, and Rescue Relay with zero real-world alerts sent.

---

## 2. Functional Requirements (Task 3)

Every requirement below defines explicit inputs, outputs, user actions, system responses, and all mandatory states (`loading`, `error`, `empty`, `permission`, `offline`).

### FR-01: One-Action SOS Trigger & Countdown (`S-02`, `S-03`)

- **Inputs:** Pointer press/hold (`>= 1.5s`) or single-tap trigger (if Instant Mode enabled), optional Silent Rescue flag, current geolocation snapshot, Digital Emergency Passport ID.
- **Outputs:** Created `Incident` record (`incidentId`, `status: 'countdown' | 'active'`), 3-second countdown tick (`3 -> 2 -> 1 -> ACTIVE`), transition to `S-04` (Zero-Think) or `S-05` (Silent Rescue).
- **User Actions:** Press and hold SOS button (or tap once in Instant Mode); tap "Cancel" during 3s grace window; tap "Send Now" to skip grace window.
- **System Responses:** Starts countdown ring animation and `aria-live="assertive"` announcement; pre-warms GPS and WebSocket channel; at `0s`, locks incident as `active` and dispatches Orbit 1.
- **Loading State:** Immediate optimistic UI (`< 100ms`) showing "Locking SOS & Location..." while server acknowledgement completes.
- **Error State:** If backend/WebSocket fails to acknowledge within `4s`, transitions to **Offline/SMS Relay Fallback** with one-tap pre-populated SMS/share-link sheet; never blocks the user on a dead spinner.
- **Empty State:** Not applicable (SOS trigger is always available on `S-02`, even if Passport or Contacts are empty—system warns on `S-02` but still allows community Orbit dispatch + `112` bridge).
- **Permission State:** If Geolocation is `denied` or `prompt`, triggers SOS immediately using last cached location or prompts once non-blockingly while allowing manual landmark/address entry.
- **Offline State:** Queues incident payload in `localStorage`/IndexedDB, generates shareable offline SMS/WhatsApp payload with last-known coordinates + timestamp, and auto-syncs when connectivity returns.

### FR-02: Zero-Think Active Distress Mode (`S-04`)

- **Inputs:** Active `Incident` state, live `LocationConfidence`, `OrbitState`, `RescueTimeline` events, `VoiceFirst` toggle.
- **Outputs:** Minimalist high-contrast view displaying: active timer (`00:00`–`00:30`+ SLA ring), status headline, Location Confidence pill, Helper/Contact acknowledgement counter, Silent Mode switch, and "Hold 2s: I Am Safe" button.
- **User Actions:** Toggle Silent Mode, toggle Voice guidance, add quick preset status ("Injured", "Cannot Speak", "Moving"), or hold "I Am Safe" (`2s`) to resolve.
- **System Responses:** Locks navigation chrome (prevents accidental back-swipe/tab switches without confirmation); updates counters in real time via WebSocket.
- **Loading State:** Skeleton/pulse indicator on Helper counter ("Scanning Orbit 1 (250 m)...") until first telemetry arrives.
- **Error State:** Inline non-intrusive banner if realtime stream drops ("Reconnecting live feed — alerts remain active").
- **Empty State:** When 0 Helpers have accepted yet, displays clear progress ("Expanding Rescue Orbit to 500 m in 8s...").
- **Permission State:** Displays compact badge if mic or GPS is restricted, with single-tap retry.
- **Offline State:** Switches header badge to "Offline Relay Mode" and surfaces SMS/call bridge prominently.

### FR-03: Silent Rescue Mode (`S-05`)

- **Inputs:** Silent Rescue toggle (pre-armed on `S-02` or activated during `S-03`/`S-04`), user covert gesture.
- **Outputs:** Audio muted (`speechSynthesis.cancel()`, zero sirens/chimes), screen dimmed/neutralized into decoy utility view, `silentMode: true` broadcast to Family & Helpers.
- **User Actions:** Tap decoy trigger/corner indicator to reveal covert status drawer; hold covert gesture (`3s`) to mark safe or escalate to Orbit 3.
- **System Responses:** Immediately suppresses all audio/vibration cues; marks timeline with `SILENT_MODE_ENABLED`; warns Family & Helpers "Do NOT call loudly — Silent Rescue active."
- **Loading State:** Instantaneous local UI switch (`0ms` perceived latency) while syncing flag asynchronously.
- **Error State:** If flag sync fails, retries every `3s` in background while keeping local audio/UI strictly silent.
- **Empty State:** Decoy screen displays neutral non-emergency content (e.g., local weather/readout) with zero emergency branding visible at a glance.
- **Permission State:** Never triggers audible permission prompts while Silent Rescue is active.
- **Offline State:** Preserves silent decoy UI and queues silent flag in offline relay payload.

### FR-04: Rescue Orbit Escalation Engine (`S-06`)

- **Inputs:** Victim coordinates, active `elapsedSeconds`, Helper availability registry, Trusted Contact list.
- **Outputs:** Current Orbit tier (`1: 250m`, `2: 1km`, `3: 2km+`), list of notified/accepted/declined dispatches, concentric radar/map visualization.
- **User Actions:** Victim can tap "Boost Orbit Now" to skip timer to next tier; Family/Helper views live Orbit ring on map.
- **System Responses:** Automatically expands Orbit at `T+5s`, `T+15s`, `T+25s` if `acceptedHelpers === 0`; stops auto-expansion once at least 1 Helper is `accepted` or `arrived` (unless Victim manually boosts).
- **Loading State:** Animated radar sweep while querying nearby available Helpers.
- **Error State:** If spatial query fails, falls back to Trusted Contacts + emergency dialer (`112`) and retries spatial query with backoff.
- **Empty State:** If 0 Helpers exist within 2 km, explicitly informs Victim & Family ("No community helpers nearby — Trusted Contacts notified & Emergency Dialer ready").
- **Permission State:** Requires Victim location (GPS or manual pin); Helpers require location permission to appear in Orbit radius.
- **Offline State:** Displays last synced Orbit state with "Stale — last updated Xs ago" timestamp.

### FR-05: Rescue Relay & Handoff (`S-06`, `S-10`)

- **Inputs:** Dispatch response (`accept` | `decline` | `timeout_10s` | `disconnect`), ranked candidate Helper queue.
- **Outputs:** Reassigned `OrbitDispatch` to next ranked Helper, `RELAY_REASSIGNED` timeline event, SMS fallback payload if all push/WS channels fail.
- **User Actions:** Helper taps "Accept" or "Pass / Cannot Respond"; Victim/Family sees automatic handoff without manual action.
- **System Responses:** On `decline` or `10s` timeout, marks dispatch `expired`, immediately dispatches next candidate within current/expanded Orbit, and logs handoff.
- **Loading State:** "Relaying to next nearby responder..." badge (`< 1s` transition).
- **Error State:** If candidate queue exhausted, triggers Orbit expansion and surfaces direct `112` bridge.
- **Empty State:** "All nearby helpers contacted; awaiting response."
- **Permission State:** Helper must have notification + location permissions active to receive live relay pings.
- **Offline State:** Victim client generates copyable/SMS-ready relay packet containing coordinates, confidence, and Passport summary.

### FR-06: Location Confidence & Live Tracking (`S-02`, `S-04`, `S-06`)

- **Inputs:** Browser `GeolocationPosition` (`coords.latitude`, `coords.longitude`, `coords.accuracy`, `timestamp`) or manual pin override.
- **Outputs:** `LocationConfidence` object (`tier: 'high' | 'medium' | 'low'`, `accuracyMeters`, `source`, `updatedAt`), color-coded pill (`Green <=15m`, `Amber 16–50m`, `Red >50m / stale`).
- **User Actions:** View accuracy pill; tap "Refine Pin" to drag pin or enter nearby landmark text.
- **System Responses:** Polls high-accuracy geolocation on active SOS (`watchPosition`), throttles server updates to every `3s` or `10m` movement, marks stale after `60s` without fix.
- **Loading State:** "Acquiring GPS lock..." with animated signal bars.
- **Error State:** "GPS signal weak — using network/cached location" with manual landmark input.
- **Empty State:** "No location locked yet — tap to set landmark or enable GPS."
- **Permission State:** Clear pre-permission explainer before calling `navigator.geolocation`; if denied, shows step-by-step enable instructions + manual location fallback.
- **Offline State:** Continues reading device GPS (`watchPosition` works offline on mobile hardware) and caches latest fix locally for SMS relay.

### FR-07: Rescue Timeline (`S-07`)

- **Inputs:** Chronological `IncidentEvent` stream from WebSocket / local store, optional quick status notes.
- **Outputs:** Reverse- or forward-chronological timeline feed with actor badge (`System`, `Victim`, `Family`, `Helper`), relative + absolute timestamps, and event icon.
- **User Actions:** Scroll timeline, filter by category (All / Location / Responders), post quick preset status update.
- **System Responses:** Appends events atomically with server-assigned sequence numbers; deduplicates optimistic local events.
- **Loading State:** Shimmer placeholder rows (3 items) on initial load.
- **Error State:** "Failed to sync latest timeline events — Tap to retry" while retaining already-loaded events.
- **Empty State:** "Timeline starts when an SOS or Simulation is triggered."
- **Permission State:** Scoped by role (e.g., Helper only sees events for the incident they accepted).
- **Offline State:** Queues local status notes with `pending_sync` badge and merges upon reconnection.

### FR-08: Voice-First Experience (`S-02`, `S-03`, `S-04`)

- **Inputs:** Microphone audio stream (Web Speech API `SpeechRecognition`), configured trigger phrase / push-to-talk button, `silentMode` flag.
- **Outputs:** Parsed voice intent (`TRIGGER_SOS`, `MARK_SAFE`, `NEED_MEDICAL`, `SILENT_MODE`), spoken status guidance via `speechSynthesis`.
- **User Actions:** Tap mic or say trigger phrase when Voice Guard is armed; listen to calm step-by-step audio guidance during Zero-Think Mode.
- **System Responses:** Confirms recognized command visually and verbally (unless `silentMode === true`, which strictly suppresses speech output).
- **Loading State:** Pulsing waveform indicator while listening/processing speech.
- **Error State:** "Voice recognition unavailable — use tap/hold controls" (never blocks SOS).
- **Empty State:** "Voice Guard is off. Enable for hands-free SOS."
- **Permission State:** Requests microphone only when user explicitly enables Voice Guard; if denied, shows non-blocking banner and disables voice toggle cleanly.
- **Offline State:** Disables cloud-dependent speech recognition gracefully if browser API requires network, keeping local visual/haptic controls active.

### FR-09: Digital Emergency Passport (`S-08`)

- **Inputs:** User profile & medical fields (Name, Blood Group, Allergies, Conditions, Medications, Language, Emergency Notes, Trusted Contact refs).
- **Outputs:** Validated `EmergencyPassport` record, read-only emergency view card, scannable QR / shareable ephemeral token during active SOS.
- **User Actions:** Create/edit Passport fields, toggle "Share medical info with accepted Helpers", preview Responder View.
- **System Responses:** Validates required safety fields, persists encrypted locally + syncs to backend, automatically attaches read-only snapshot to active SOS payloads.
- **Loading State:** Form skeleton while loading saved Passport.
- **Error State:** Field-level validation messages (e.g., invalid blood group) and retry banner on save failure.
- **Empty State:** Guided prompt: "Set up your Digital Emergency Passport in 60 seconds so responders know your allergies and blood type."
- **Permission State:** Owner has full edit; Trusted Contacts & Accepted Helpers have read-only access strictly scoped to an active incident.
- **Offline State:** Cached locally so the QR/card remains viewable on the Victim's lock/screen even with zero connectivity.

### FR-10: Trusted Contacts & Helper Onboarding (`S-01`, `S-09`, `S-10`)

- **Inputs:** Contact name, phone/handle, relationship, priority order; Helper opt-in toggle, active radius preference, verification status.
- **Outputs:** Prioritized `TrustedContact[]` list (recommended 2–5 contacts), `HelperProfile` availability state (`available` | `unavailable` | `on_dispatch`).
- **User Actions:** Add/edit/remove/reorder Trusted Contacts, send test invite, toggle Helper Availability ON/OFF.
- **System Responses:** Validates phone/contact format, tracks invite acceptance status (`pending` | `verified`), enforces at least 1 contact warning if list is empty.
- **Loading State:** Loading spinner on contact invite/save.
- **Error State:** Duplicate contact or invalid phone format error; rollback on failed delete.
- **Empty State:** "No Trusted Contacts added yet. Add at least 2 people who should be alerted first."
- **Permission State:** Helper Availability ON requires active Notification + Location permissions; if missing, guides user to grant them before going online.
- **Offline State:** Disables adding new invites offline with clear message; cached contact list remains viewable.

### FR-11: Helper Dispatch, Navigation & Handshake (`S-10`, `S-11`)

- **Inputs:** Incoming `OrbitDispatch` notification, Victim coordinates & Location Confidence, Helper live coordinates, Victim Passport snippet.
- **Outputs:** Accept/Decline action, bearing/distance/ETA readout, "Arrived at Scene" & "Situation Handed Off / Safe" state transitions.
- **User Actions:** Helper reviews alert card (distance, confidence, Silent Mode warning) -> taps "Accept & Respond" -> follows bearing/map -> taps "I Have Arrived".
- **System Responses:** Locks dispatch to Helper, notifies Victim & Family immediately ("Rohan is 180 m away — ETA 2 min"), streams Helper live location to Victim/Family.
- **Loading State:** "Confirming dispatch lock..." (`< 500ms`) to prevent double-acceptance race conditions.
- **Error State:** If another Helper already accepted (`409 Conflict`), displays "Another responder already accepted — thank you!" and returns to standby.
- **Empty State:** When standby with Availability ON: "You are on standby. You will be alerted if someone within 2 km needs help."
- **Permission State:** Blocks "Go Online" if Geolocation is denied.
- **Offline State:** If Helper loses connection en route, warns Helper and notifies Victim/Family "Helper signal lost — Rescue Relay monitoring."

### FR-12: Rescue Simulator (`S-12`)

- **Inputs:** Scenario preset (`Standard 30s`, `Silent Rescue`, `Low GPS Confidence`, `No Orbit-1 Helper / Relay Escalation`, `Offline SMS Fallback`), playback controls (`Start`, `Pause`, `Step`, `Reset`, speed `1x`/`2x`).
- **Outputs:** Simulated `Incident` running through real UI components (`Zero-Think`, `Silent`, `Orbit Radar`, `Rescue Timeline`) with `[SIMULATION]` watermark and zero external network alerts.
- **User Actions:** Select scenario, trigger simulated SOS, test cancelling, toggling Silent Mode, or watching Orbit 1 -> 2 -> 3 relay.
- **System Responses:** Drives deterministic mock events on the exact 30-second PS-1 timeline; displays post-simulation debrief scorecard (time to lock, orbit reached, actions taken).
- **Loading State:** Instantaneous local initialization (`< 200ms`).
- **Error State:** Safe reset button if simulator state becomes inconsistent.
- **Empty State:** Scenario selector cards with clear 1-line descriptions.
- **Permission State:** Works even if real GPS/Mic permissions are denied (uses simulated coordinates/voice triggers with option to test real browser APIs).
- **Offline State:** Works 100% offline as a self-contained client-side sandbox.
