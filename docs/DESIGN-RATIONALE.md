# Saathi — Design Rationale

> **Pixelcraft 2026 · Round 2 · PS-1 "Emergency help in 30 seconds"**
> Team PIXEL THEORY. This document explains _what_ we designed and _why_, so every decision can be defended in the case study, the deck and the walkthrough video.

---

## 0. Version 3 — "Familiar structure, purposeful novelty" (read with [DESIGN-LANGUAGE.md](DESIGN-LANGUAGE.md))

Saathi v3 is built from the most familiar mobile patterns in India — a map, a bottom sheet, a bottom tab bar and a "who is coming to you" card — so the emergency flow needs **zero learning at the worst moment**. All of the novelty goes where only an emergency needs it.

**What changed in v3**

- **Map-first home** — your street and the nearest ER/police on a live map; SOS and everything actionable in a thumb-zone bottom sheet.
- **Bottom tab bar** (Home · Nearby · Safety · Circle · Medical) — always visible and labelled; hidden menus hurt discoverability, especially for elders.
- **Charcoal + signal yellow** for everyday actions (road-sign legibility in sunlight); **red only for SOS**; Plus Jakarta Sans throughout.
- **Rescue tracking card** — the ambulance appears with crew origin, a number plate, ETA and one-tap call: everything you need to trust that help is real.
- **Help code** — genuine responders say a 4-digit code; protects against fake "helpers" in a crowd.
- **2×2 emergency tiles**: Call 112 · **Loud siren** · **Record audio** · Share live link.
- **"Everything okay?"** check for crash detection and the new **Walk-me-home check-in**.
- **Practice drill** — rehearse SOS (and cancelling) with nothing sent; timed.
- **Crowd role cards** — "YOU — call 108", "YOU — stop the traffic"… full-screen in English, Kannada and Hindi, spoken aloud. Breaks the diffusion of responsibility that stops 74% of Indian bystanders from helping (SaveLIFE survey).
- **Read my location aloud** — street + nearest landmark + GPS for callers who can't describe where they are.
- **Responder handover card** — QR + timeline + medical ID for the arriving 108 crew.
- **Dignified false alarm** — one tap, everyone told you're OK (58% of Bengaluru's 2024 calls to 112 were blank or accidental).
- **More helplines** — 181 (women), 104 (Arogya Sahayavani), 14416 (Tele-MANAS), 1930 (cyber fraud).
- **Smart hospital routing** — the nearest hospital isn't always the right one. An accident is routed to the **Sanjay Gandhi Accident & Trauma Hospital**, heart symptoms to **Sri Jayadeva Institute of Cardiology**, head injury/stroke to **NIMHANS** — with a one-line reason the family and crew can trust.
- **Fake call** — a realistic incoming call (ring, vibration, a voice on the line) as a polite excuse to leave an unsafe situation.
- **Show my location** — a full-screen card (street, landmark, map QR, in English/Kannada/Hindi) to show an auto driver, shopkeeper or police officer when you can't speak or don't share a language.
- **Toasts with Undo** — every important action confirms itself; removing a contact can be undone.
- **Directional transitions** — tabs slide left/right in the direction you move; deeper screens push in from the right.

**Research basis:** Easterbrook's cue-utilisation theory (attention narrows under stress) → subtractive emergency screens; WCAG 2.2 target size + older-adult studies (≈13 mm targets) → 56–96 px primary actions; India's ~22% basic digital literacy → voice, pictograms, no typing; Apple Check In / Google Safety Check / Uber RideCheck → check-ins and "Everything okay?" prompts; Bengaluru's 112 Hoysala tracking link → live responder tracking.

---

## 1. The problem in one line

In a road accident or medical emergency people panic, networks drop, and most emergency apps are built for calm, tech-savvy users.
**Saathi gets help moving within 30 seconds for anyone — a first-time smartphone user, an elderly person, or a stressed bystander.**

_Saathi_ (साथी / ಸಾಥಿ) means **companion** in Hindi and Kannada. The product promise is in the name: _you are not alone, even for one second._ We dropped the "30" from the earlier working name: a number makes the product sound like a timer, the companion is the brand.

---

## 2. Brief compliance — "Must show" traceability

| #   | Must show (from the brief)                                                 | How Saathi does it                                                                                                                                                                                                                                                                                                                                                | Where to see it                                     | Demo cue                                           |
| --- | -------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- | -------------------------------------------------- |
| 1   | **One-tap SOS that shares live location with family and the nearest help** | One tap on the SOS orb → it morphs into a 3-second cancellable countdown (or _Send now_) → live location goes to the trusted circle **and** the nearest ER ambulance (108), police patrol (Hoysala) and a CPR-trained volunteer. Emergency type is asked _after_ sending. **Plus:** automatic crash/fall detection sends SOS if the person can't respond in 15 s. | Home → Countdown → Live; Impact screen              | Tap SOS → "Help secured in 0:07"; _Simulate crash_ |
| 2   | **Low-network fallback (SMS or offline mode)**                             | **Both.** SMS: a 160-character text with a Google-Maps link, accuracy and battery to every contact; _Call 112_ promoted; auto-retry on reconnect; WhatsApp share. Offline mode: a service worker caches the app, all 96 voice clips and viewed map tiles, so Saathi opens and works in airplane mode; nearby help falls back to bundled Bengaluru data.           | Live (amber SMS card), Circle → "What they receive" | `/demo` → _Network: off_ → SOS                     |
| 3   | **Live tracking of help on the way**                                       | Responders move along **real Bengaluru roads** (OSRM) on a 3D night map with glowing routes and rolling-digit ETAs. The same live view reaches the family phone **and** the person's lock screen as a Live Activity; every milestone pops in the Dynamic Island.                                                                                                  | Live screen; Family phone; Lock screen              | Watch ambulance, Hoysala and Arjun close in        |
| 4   | **Bystander mode for someone helping a stranger**                          | One tap _Send ambulance here_ → two yes/no triage questions → CPR coach (110 bpm, sound + haptics + visual), bleeding control, recovery position, road-accident do's & don'ts, golden-hour timer, spoken guidance. Good Samaritan law (Sec. 134A MV Act) shown up-front.                                                                                          | Home → Helping someone else?                        | Answer "No, No" → CPR coach                        |
| 5   | **Large, voice-first controls that work under stress**                     | 214 px SOS orb, 60–84 px primary actions, voice trigger ("Help" / "Bachao" / "Sahaya"), **calm neural voice guidance in 6 Indian languages with live captions**, Simple mode for elders, hold-to-confirm for "I'm safe".                                                                                                                                          | Home voice bar, captions on Live/Bystander          | Say "Help"; switch to ಕನ್ನಡ                         |

## 3. Who we designed for

| Persona                                                                                                                                   | Context                                                                | What breaks today                                                         | What Saathi does                                                                                                                      |
| ----------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- | ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| **Lakshmi Rao, 67** — retired teacher, Koramangala. Type-2 diabetic. First smartphone at 63, reads Kannada more comfortably than English. | Feels faint at home, alone. Hands shaking.                             | Apps hide SOS behind menus and logins; English-only jargon; tiny targets. | One giant button, Kannada UI, voice trigger, Simple mode, Medical ID that speaks for her.                                             |
| **Ravi, 24** — delivery rider on Hosur Road.                                                                                              | Sees a bike crash. Wants to help, scared of police and hospital bills. | Doesn't know first aid; fears legal hassle; bystanders freeze.            | _Send ambulance here_ in one tap, step-by-step guidance, Good Samaritan law up front.                                                 |
| **Arjun, 38** — Lakshmi's son, works in Indiranagar (3.4 km away).                                                                        | Gets the alert in a meeting.                                           | A bare SMS with coordinates causes more panic than help.                  | Critical alert → live map with mother's location, battery, who's coming and their ETA; one tap "I'm on my way" which his mother sees. |

---

## 4. Design principles

1. **Send first, ask later.** Every question before help is dispatched costs seconds. Emergency type, details and triage come _after_ the alert has gone out. (The earlier prototype asked for an emergency type before SOS — we removed it.)
2. **One decision per screen under stress.** Panic narrows attention (tunnel vision). The live screen has exactly two primary actions: _Call 112_ and _I'm safe_.
3. **Undo beats confirm.** A 3-second countdown with a giant _Cancel_ protects against pocket taps without adding a confirmation dialog. _I'm safe_ is press-and-hold so it can't be triggered by accident.
4. **Calm by default, loud only when it matters.** The resting app is warm paper, not alarm red. Red is reserved for SOS. The switch to the dark "night" palette tells the user, instantly, _the system is now in emergency mode_.
5. **Never fake reassurance.** Every status shown (location lock, delivery, acceptance, ETA) comes from a real state transition in the incident state machine. Offline is shown as offline, with the fallback that _is_ working.
6. **Degrade, don't fail.** No internet → SMS. No GPS → landmark. No map tiles → coordinates and helplines. No voice support → the button still works. The SOS path has no hard dependency on any network call.
7. **Speak the user's language — literally.** Six Indian languages for the core SOS strings, voice in English/Hindi/Kannada, no system jargon ("Readiness Hub", "Normal Operating State" were removed).

---

## 5. Information architecture & flows

```
First launch ─► Welcome + language ─► Permissions (why, not just ask) ─► Circle ─► Ready
                   │  (an "Emergency? SOS now" pill is on every onboarding step)
                   ▼
Home ──tap SOS──► Countdown 3·2·1 ──► LIVE (dark) ──hold "I'm safe"──► You're safe ─► Home
 │                  └─ Cancel ─► Home      │  ├─ Call 112
 │                                         │  ├─ Breathe with me / Silent mode / What's happening?
 │                                         │  └─ Offline ─► SMS card + Call 112
 ├─ "Helping someone else?" ─► Send ambulance here ─► Triage (2 Qs) ─► CPR / Bleeding / Recovery / Keep still
 ├─ Nearby  (live OSM hospitals · police · fire + national helplines)
 ├─ Circle  (trusted contacts, exact message preview, community responders)
 └─ Medical ID (QR for paramedics, privacy controls)

Family phone: Idle "Amma is safe" ─► Critical alert ─► Live tracking ─► "I'm on my way" ─► She's safe
```

Four bottom tabs, never more — the thumb zone on a 6" phone holds four comfortable targets.

---

## 6. Screen-by-screen decisions

**Home.** Greeting + _where you are_ (reverse-geocoded street, ±accuracy) so the user trusts that location works _before_ they need it. The SOS button sits in the optical centre with slow ripples at ~resting-breath tempo (2.8 s) — alive but not alarming. Directly under it: _who_ will be alerted (avatars) — reduces the "what happens if I press this?" fear that stops elderly users. Voice pill, bystander card and nearest ER sit below the fold of attention, never competing with SOS. A readiness strip ("GPS locked · 4G · 68% battery · SMS backup on") answers "will it work?" in one line.

**Countdown.** Full-bleed red expanding from the button (circular reveal = cause → effect). A 120 px numeral and a depleting ring. Shows exactly who is being alerted and the address. _Cancel_ is the largest target (68 px, white on red) because accidental triggers are the #1 reason people disable SOS features. _Send now_ is secondary.

**Live rescue.** Dark, map-first. The **30-second promise** card turns a stressful wait into visible progress: Location ✓ +0s → Family ✓ +1s → Responder ✓ +9s → "Help secured in 0:09". It collapses into a green pill once kept, giving the map back. The bottom sheet leads with one sentence ("Ambulance in 3 min") then the responder list, sorted by who arrives first. Quick chips: _Breathe with me_ (guided 4-4 breathing — panic management), _Silent_ (dims screen, mutes voice, offers discreet text replies like "Someone is following me" — for personal-safety situations where speaking is dangerous), _What's happening?_ (optional emergency type, asked after sending).

**Bystander mode.** Headline "Get an ambulance here, now." The legal-protection card is placed _before_ the user decides to act, because fear of police and hospital bills is the main reason Indian bystanders hesitate. Triage uses two binary questions with 120 px answer buttons — no scrolling, no reading under pressure. The CPR coach combines three channels (visual pulse, audio click, haptic tick) at 110 bpm so the helper never needs to look at the phone.

**Nearby.** Live OpenStreetMap facilities with "24×7 ER" badges, distance, drive time, _Directions_ and _Call_. When a facility has no listed phone, the button calls the correct national line (108 / 100 / 101) instead of showing nothing. Helplines grid: 112, 108, 100, 101, 1091, 1098, 1033, 14567.

**Circle.** Ordered list (order = alert order). "What they receive" shows the _exact_ SMS text and character count — transparency builds trust. Community responders card introduces the volunteer layer.

**Medical ID.** Designed like a physical ID card: blood group as the largest data point (most-asked by paramedics), allergies in red, QR code that any phone camera can read without unlocking. Sharing is SOS-only and on-device.

**Family phone.** A takeover alert with ripples and a large name, then a calm light map (the family member is not in danger, they need clarity). Battery, signal and GPS accuracy chips answer "can I still reach her?". _I'm on my way_ syncs back to the person in distress — the single most reassuring message they can receive.

---

## 7. Visual design system

### Colour — four colours, one job each

| Colour        | Hex       | Meaning                                                        |
| ------------- | --------- | -------------------------------------------------------------- |
| Charcoal      | `#2C2F3A` | Structure — headers, buttons, emergency surfaces               |
| Signal yellow | `#FCC32C` | Act / help is coming — CTAs, active states, responders, plates |
| SOS red       | `#DE3126` | Emergency only                                                 |
| Safe green    | `#0B7F56` | Confirmed safe only                                            |
| Map blue      | `#0066FF` | Only the "you are here" dot                                    |

Yellow-on-charcoal is the high-visibility pairing of Indian road signs and commercial plates (8.2 : 1, legible in harsh sun). Responders are distinguished by icon, not colour. Full rules: [DESIGN-LANGUAGE.md §5](DESIGN-LANGUAGE.md). All text pairs measured ≥ 4.5 : 1 (WCAG 2.2 AA).

### Typography

- **Plus Jakarta Sans** — open apertures and a large x-height; modern but warm.
- **Noto Sans Kannada / Devanagari / Tamil / Bengali** take over per script at the same weight.
- Scale tuned for a 67-year-old under stress: display 34 · h1 24 · h2 19 · buttons 17 bold · body 15.5 · never below 12.
- Every label wraps (never clips) in all six languages — verified by an automated overflow check across 15 screens × 6 languages.

### Shape, space, elevation

Radii 14 → 20 → 28 px (soft, friendly, iOS-native feel). 20 px screen gutters. Two elevations only: _card_ (resting) and _float_ (over a map). Glass blur only where content scrolls underneath (tab bar, live bottom sheet).

### Iconography

**Phosphor Icons, duotone by default** — a soft 20% tint behind every glyph gives depth without decoration, and active states switch to the _fill_ weight (tab bar, island, action buttons) so selection is legible at a glance. Every icon in navigation is paired with a text label. Responder types keep one colour + icon pair everywhere — map, list, island, lock screen, family phone: ambulance = blue, police car = indigo, volunteer (hand-heart) = green, family = amber.

---

## 8. Logo

![Saathi lockup](brand/saathi-lockup-light.png)

**Concept — "Held".** Two strokes curl in from the top and meet at a single point, around one dot.

- **Two strokes = two companions** — the arms of a _saathi_ holding someone.
- **The silhouette is a heart** — care, not alarm.
- **The point is a location pin** — your location is shared; help knows where you are.
- **The dot is the person** at the centre.
- **The curled tips** read as hands reaching in — and, subtly, as the ear-tips of a stethoscope (medical help).

**Why it beats a generic SOS mark:** most emergency apps use a siren, a shield or an exclamation — symbols of danger. Saathi's mark is a symbol of _being held_, which is the emotional promise of the product, while the pin keeps the functional promise (location).

**Wordmark.** Lowercase `saathi` in Plus Jakarta Sans ExtraBold with tight tracking — approachable, not institutional. The dot of the **i** is Brand Red: it echoes the person in the mark.

**App icon.** White mark on a warm red gradient (#FF6A55 → #E0301F → #C42418, top-left light source) — reads as a premium, tactile object on a home screen.

**Construction.** 64-unit grid; lobes built from two cubic curves per side; stroke 5.6u with round caps; person dot r = 5.8u; 8u gap between the curled tips. Legible at a 16 px favicon.

**Motion.** Both strokes draw in from the tips to the point (0.9 s, ease-out-expo), then the dot springs in — "someone arrives to hold you". Used on splash/loading and the _You're safe_ screen.

**Files** (`docs/brand/`): `saathi-icon.png` (1024 app icon), `saathi-lockup-light|dark|red.png`, `saathi-mark.svg`, `saathi-mark-white.svg`, `saathi-app-icon.svg`.
**Don'ts:** don't close the top gap, don't fill the heart, don't recolour the mark green/blue, don't place the red mark on red (use the white version).

---

## 9. Motion & sound

Principle: **motion explains state, it never decorates and never delays an emergency action.** Every action fires immediately; animation runs alongside it.

| Moment                | Motion                                                                                                            | Why                                                 |
| --------------------- | ----------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| SOS idle              | Liquid-glass orb: specular light + 3D tilt follow the finger; slow conic halo; 3 ripples at ~resting-breath tempo | Alive and inviting, never alarming                  |
| SOS press → countdown | **Shared-element morph**: the orb itself expands to fill the screen (spring 260/30)                               | Cause → effect is unmistakable                      |
| Each second           | Digit rolls up with blur, white shockwave, soft tick + haptic                                                     | Rhythm you can feel without looking                 |
| Cancel                | Screen folds back into the orb; overlay goes inert instantly                                                      | Undo feels safe and complete                        |
| Countdown → live      | **Sonar curtain**: red collapses into a pulse that reveals the map                                                | Continuity from "sending" to "help is coming"       |
| Live map              | Cinematic fly-in: city view tilts down (52°) into 3D buildings; glowing routes; sonar rings from your position    | "Help is physically getting closer"                 |
| ETAs                  | Odometer-style rolling digits                                                                                     | Countdown feels like progress, not flicker          |
| Milestones            | **Dynamic Island** expands with an icon + message, then folds back                                                | Glanceable live events, platform-native             |
| 30-second promise     | Bars fill; card turns green, then collapses into a pill                                                           | Proof of the brief's goal, then gets out of the way |
| Page changes          | iOS push/pop with parallax for deeper screens; fade-through between tabs                                          | Spatial model: tabs are siblings, flows go deeper   |
| Every tap             | Spring press + ink ripple from the exact touch point                                                              | Feedback where the finger is                        |
| Tab bar               | Icon switches duotone → fill with a springy bounce; shared pill slides                                            | Clear current location                              |
| Breathe               | 4 s in / 4 s out circle, voiced                                                                                   | Paced breathing lowers heart rate                   |
| CPR                   | Pulse per beat at 110 bpm + click + haptic                                                                        | Rhythm the helper can follow peripherally           |
| Safe                  | Rings + confetti burst, mark draws in, rising chime                                                               | Emotional closure                                   |

**Sound design.** No alarm tones anywhere. Cues are soft synthesized sine chimes (gentle attack, long release): a rising two-note on _sent_, a brighter pair on _accepted_, a three-note on _arrived_, a four-note resolution on _safe_.

All animation collapses to instant state changes under `prefers-reduced-motion` or the in-app _Reduce motion_ switch.

---

## 9b. Voice — calm, in your language

Emergency instructions spoken by a robotic system voice raise stress. Saathi uses **pre-rendered neural voices** chosen for warmth, slowed 12% and lowered slightly in pitch:

| Language        | Voice    |
| --------------- | -------- |
| English (India) | Neerja   |
| हिन्दी           | Swara    |
| ಕನ್ನಡ            | Sapna    |
| தமிழ்            | Pallavi  |
| বাংলা           | Tanishaa |
| मराठी           | Aarohi   |

16 short, plain-language phrases per language (96 clips, 4 MB): countdown, sent, help on the way, ambulance accepted, family coming, arrived, offline, safe, breathe in/out, crash check, bystander welcome, CPR, recovery position, bleeding, keep still. Clips are bundled and cached offline, so the voice works with no network. Every spoken line also appears as a **live caption** (noisy roads, hearing-impaired users). If a clip can't play, Saathi falls back to the best on-device voice for that language (it scores voices and prefers _Natural / Neural / Google_ voices) at a calm rate.

_Prototype note:_ clips were generated with Microsoft's neural voices via the free Edge read-aloud service; production would license the same voices through Azure Speech or use India's **Bhashini** platform.

---

## 10. Accessibility & inclusion

- Touch targets ≥ 44 px everywhere; primary emergency actions 60–84 px; SOS 214 px.
- WCAG AA contrast on all text (see §7); status never by colour alone (icons + words).
- Screen-reader labels on every icon button, `role="alertdialog"` for the countdown and family alert, `aria-live` on the live headline.
- Larger text (+19%), high contrast and reduce-motion switches; **Simple mode** for elders (one SOS + two call buttons).
- Voice trigger and spoken guidance; haptics on every critical step (for low vision and noisy roads).
- Six languages for core SOS strings (button, countdown, cancel, live status, I'm safe, Call 112, tabs); Hindi and Kannada also cover voice hints and spoken guidance. Full translation of secondary screens is next.
- Shake-to-SOS (opt-in) for when the screen can't be reached.

---

## 11. Real data & free APIs (Bengaluru)

| Need                             | Source (free, no key)                                                           | Fallback                                                                      |
| -------------------------------- | ------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Map                              | MapLibre GL + OpenFreeMap vector tiles (OpenStreetMap)                          | Grid placeholder + coordinates                                                |
| Nearby hospitals / police / fire | Overpass API (live OSM query around the user)                                   | Bundled snapshot of 25 real Koramangala-area facilities from OSM (3 Dec 2026) |
| Road routes & ETAs               | OSRM public router (real road geometry)                                         | Curved estimate × 1.35 detour factor                                          |
| Street address                   | Nominatim reverse geocoding                                                     | Demo label / coordinates                                                      |
| Battery, network                 | Battery Status API, Network Information API                                     | Hidden when unsupported                                                       |
| Voice                            | Web Speech API (en-IN, hi-IN, kn-IN)                                            | Button-only                                                                   |
| Helplines                        | Public national/Karnataka numbers (112, 108, 100, 101, 1091, 1098, 1033, 14567) | —                                                                             |

ETAs use Bengaluru-realistic speeds (≈20 km/h peak traffic, ≈30 km/h ambulance with right-of-way, 1.35 m/s walking). In the demo, responder travel is _played back_ faster (6×) so a full rescue fits in a 3-minute video, while the ETA labels stay in real-world minutes.

Phone numbers for facilities are shown **only** when OpenStreetMap lists them — otherwise the button routes to the national line. We never invent a number in an emergency app.

---

## 12. What makes it stand out

1. **The 30-second promise, made visible** — "Help secured in 0:07", proven live on screen.
2. **Crash & fall detection** — if the person can't tap, Saathi asks "Are you OK?" and sends help after 15 s.
3. **Three synchronised phones** (`/demo`) — the person, her lock screen, and her son, live.
4. **Lock-screen Live Activity + Emergency Medical ID** — paramedics see the ambulance ETA and medical data without unlocking.
5. **Dynamic Island events** — every milestone surfaces in the island, iOS-native.
6. **Calm neural voice in 6 Indian languages** with live captions, offline.
7. **3D night map of real Bengaluru** with real road routes, real hospitals and police stations.
8. **True offline mode** (service worker) + SMS + WhatsApp fallbacks.
9. **Good Samaritan law up front + golden-hour timer** — solves the real Indian reason bystanders don't help.
10. **Multi-sensory CPR coach**, **Silent mode** with discreet replies, **Breathe with me**, **Simple mode** for elders.

---

## 13. What we changed from the first version

| Before                                                            | After                                                  | Why                                       |
| ----------------------------------------------------------------- | ------------------------------------------------------ | ----------------------------------------- |
| Desktop dashboard layout squeezed into mobile                     | Mobile-only, thumb-zone layout                         | The brief is a mobile experience          |
| Emergency type dropdown _before_ SOS                              | Asked _after_ sending, optional                        | Every pre-question delays help            |
| Jargon: "Readiness Hub", "Normal Operating State", "Rescue Orbit" | Plain verbs: "Tap once for help", "Help is on the way" | First-time and elderly users              |
| Empty "No Active Emergency Session" dead end                      | Every screen has a next action                         | No dead ends under stress                 |
| No responder movement in local mode                               | Real routes, live ETAs, family sync                    | "Live tracking" must be _seen_            |
| Name "SAATHI 30"                                                  | **Saathi**                                             | The companion is the brand, not the timer |

---

## 14. Walkthrough video script (≈ 3 min, record on `/demo`)

| Time | Show                                                                                       | Say                                                                                        |
| ---- | ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------ |
| 0:00 | Logo draws in → Home (aurora, orb)                                                         | "Meet Lakshmi, 67. In an emergency she shouldn't have to think."                           |
| 0:12 | Move cursor over the orb (light + tilt)                                                    | "One button. It even feels like a real one."                                               |
| 0:20 | Tap SOS → orb morphs into countdown                                                        | "One tap. Three seconds to cancel — and Cancel is the biggest button."                     |
| 0:30 | Sonar reveal → 3D map; Arjun's phone flips to red alert; lock screen Live Activity appears | "Her son's phone breaks through silent mode. Even her locked phone shows help coming."     |
| 0:45 | Island: "Family alerted", "Ambulance accepted"; voice + captions                           | "Calm, spoken guidance in her language."                                                   |
| 0:55 | Pledge turns green: "Help secured in 0:07"                                                 | "Location, family, responder — help secured in seven seconds."                             |
| 1:05 | Arjun taps _I'm on my way_ → island on Lakshmi's phone                                     | "And she knows he's coming."                                                               |
| 1:15 | Lock screen → _Medical ID_                                                                 | "Paramedics get her blood group and allergies without unlocking."                          |
| 1:25 | _Network: off_ → SOS → SMS card                                                            | "No internet? The SMS with her location goes anyway, and 112 works without data."          |
| 1:40 | _Simulate crash_ → "Are you OK?" countdown                                                 | "If she can't tap at all, Saathi notices the crash and calls for her."                     |
| 1:55 | Bystander → _Send ambulance here_ → No/No → CPR                                            | "Ravi sees a crash. One tap, legal protection, a CPR coach he can follow without looking." |
| 2:25 | Switch language to ಕನ್ನಡ; Simple mode                                                       | "Her language. Her pace."                                                                  |
| 2:40 | Hold _I'm safe_ → confetti, chime                                                          | "Hold to end. Everyone's told. Saathi — you're never alone."                               |

---

## 15. Honest limitations (prototype)

- Volunteer responders and their acceptance timing are simulated; ambulance/police dispatch would integrate with ERSS-112 / 108 in production.
- The family sync uses a same-origin BroadcastChannel for the demo; production uses Supabase Realtime (already wired in `services/`).
- Overpass and Nominatim are rate-limited public services; production would self-host or cache.
- Web Speech recognition availability varies by browser (best in Chrome on Android).
- Crash detection uses a simple g-force + stillness heuristic; production would use a trained model and ignore drops of the phone alone.
- Offline mode (service worker) is active in production builds (`npm run build && npm run preview`), not in the dev server.
