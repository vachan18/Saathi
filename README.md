<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/brand/saathi-lockup-dark.png" />
    <source media="(prefers-color-scheme: light)" srcset="docs/brand/saathi-lockup-light.png" />
    <img alt="Saathi — Emergency help in one tap" src="docs/brand/saathi-lockup-light.png" width="300" />
  </picture>
</p>

<h1 align="center">Saathi</h1>

<p align="center">
  <strong>Emergency help in one tap — for anyone.</strong><br />
  Built for <strong>Pixelcraft 2026 — PS-1: "Emergency help in 30 seconds"</strong>
</p>

<p align="center">
  <a href="https://saathi-vachanus-4552s-projects.vercel.app"><strong>Live App (Vercel)</strong></a> ·
  <a href="https://saathi-vachanus-4552s-projects.vercel.app/demo"><strong>3-Phone Judge Stage (/demo)</strong></a> ·
  <a href="docs/DESIGN-RATIONALE.md"><strong>Design Rationale</strong></a> ·
  <a href="docs/DESIGN-LANGUAGE.md"><strong>Design Language</strong></a> ·
  <a href="docs/brand/"><strong>Brand Assets</strong></a>
</p>

---

## Why Saathi?

Most emergency apps fail at the exact moment they are needed: they assume calm reading, strong data, and multi-step forms. **Saathi** (_companion_ in Hindi and Kannada) is built for the people emergency apps usually forget — **first-time smartphone users, elderly family members, and stressed bystanders** — using familiar Indian mobile patterns (map + bottom sheet + thumb-zone tab bar) and strict **degrade-never-fail** engineering:

1. **Send first, ask later:** One tap triggers a 3-second cancellable countdown before alerting family, nearest ambulance/police, and a nearby volunteer.
2. **One decision per screen:** Eliminates choice overload under panic.
3. **Show, don't promise:** Every status (`Family alerted`, `Ambulance 3 min`, `Offline SMS ready`) reflects real underlying application/network state.
4. **Degrade, never fail:** No data → prefilled SMS with coordinates + `Call 112`. No GPS → manual landmark. No voice → 1-tap text triggers.
5. **Calm by default, loud only for SOS:** Light everyday readiness UI; high-contrast charcoal + signal yellow + SOS red strictly during active emergencies.

---

## Interactive Walkthrough

Open **[https://saathi-vachanus-4552s-projects.vercel.app](https://saathi-vachanus-4552s-projects.vercel.app)** (renders inside a realistic mobile frame on desktop, or full-screen on mobile):

1. **3-Phone Synchronized Demo (`/demo`):** Open [https://saathi-vachanus-4552s-projects.vercel.app/demo](https://saathi-vachanus-4552s-projects.vercel.app/demo) to watch **Person in Distress**, **Lock-Screen Live Activity**, and **Family Member's Phone** side by side — with one-click **Simulate Crash**, **Network: on/off**, and **Reset**.
2. **One-Tap SOS & Live Rescue (`/` → `/sos`):** Tap the 214 px SOS orb (or say _"Help" / "Bachao" / "Sahaya"_), let the 3 s countdown lock, watch live road-routed responders and golden-hour timer, toggle **Silent Mode** or **Breathe**, then **Hold to Mark Safe**.
3. **Bystander Mode (`/help-someone`):** Tap **Help someone else** → _Send ambulance here_ → 2-question triage → interactive **110 bpm CPR Coach** (audio + haptics) and Good Samaritan legal reassurance.
4. **Offline & Low-Network Resilience:** Open **Settings** (top-right on Home) → switch **Network** to `Weak 2G` or `Offline` → trigger SOS to inspect the prefilled SMS fallback with map link, promoted `Call 112`, and automatic retry on reconnect.
5. **Lock-Screen & Medical ID (`/lock`, `/medical`):** View scannable Medical ID QR and zero-unlock lock-screen emergency card.

### Demo Controls (Top-Right Settings on Home)

- **Bengaluru Demo Location:** Pins GPS to Koramangala 4th Block (enabled by default for consistent evaluation).
- **Network Mode:** `Real` / `Weak 2G` / `Offline` to demonstrate graceful degradation on cue.
- **Responder Playback:** `Real time` / `6×` / `12×` (displayed ETAs always preserve real-world minutes).

---

## What Saathi Delivers

| Brief Requirement                  | Implementation in Saathi                                                                                                                                                                                                  |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **One-tap SOS with live location** | 1 tap → 3 s cancellable countdown → shares live location with Trusted Circle + nearest ER ambulance, police patrol, and volunteer.                                                                                        |
| **Low-network & offline fallback** | Live network detection, prefilled `sms:` fallback with coordinates/map link, WhatsApp share, promoted `Call 112`, auto-retry on reconnect, service worker (`public/sw.js`), and bundled Koramangala offline facilities.   |
| **Live tracking of help**          | Responders route along real Bengaluru roads (OSRM) with real-world ETAs; `/family` and `/demo` show the synchronized family view.                                                                                         |
| **Bystander mode**                 | One-tap _Send ambulance here_, 2-question triage, 110 bpm CPR metronome/coach with audio + haptics, and Good Samaritan law reassurance.                                                                                   |
| **Large, voice-first controls**    | 214 px SOS orb, _"Help / Bachao / Sahaya"_ voice trigger, calm voice guidance in **6 languages** (`en`, `hi`, `kn`, `ta`, `bn`, `mr` in `public/voice/`) with captions, Simple mode, and hold-to-confirm safe resolution. |
| **Beyond the brief**               | Crash & fall impact detection, Dynamic Island live status, Lock-Screen Live Activity (`/lock`), 3D night map, Medical ID QR (`/medical`), Practice Drill, and Golden-Hour timer.                                          |

---

## Application Routes

| Route           | Screen             | Purpose                                                                                    |
| --------------- | ------------------ | ------------------------------------------------------------------------------------------ |
| `/welcome`      | **Onboarding**     | Language, permissions, and Trusted Circle setup (`"Emergency? SOS now"` always accessible) |
| `/`             | **Home**           | Map-first readiness hub, SOS orb, voice trigger, bystander entry, nearest ER               |
| `/sos`          | **Live Rescue**    | 30-second promise, live routed map, responder cards, SMS fallback, Silent mode, Breathe    |
| `/help-someone` | **Bystander Mode** | Triage, 110 bpm CPR coach, first-aid steps, Good Samaritan reassurance                     |
| `/nearby`       | **Nearby Help**    | Live hospitals, police, fire stations (OpenStreetMap) + national helplines                 |
| `/circle`       | **Trusted Circle** | Emergency contacts + live SMS preview                                                      |
| `/medical`      | **Medical ID**     | Scannable emergency Medical ID with QR                                                     |
| `/family`       | **Family View**    | Synchronized view of what a family member sees during an active SOS                        |
| `/lock`         | **Lock Screen**    | Lock-screen Live Activity + Medical ID without unlocking                                   |
| `/demo`         | **Judge Stage**    | Three-phone walkthrough stage (Victim, Lock Screen, Family) with crash & network toggles   |

---

## Real Data, Free APIs & Tech Stack

- **Mapping & Routing (Zero API Keys Required):** MapLibre GL + OpenFreeMap tiles, Overpass API (OSM emergency facilities), OSRM (road routing), Nominatim (reverse geocoding), with bundled offline Koramangala fallback data.
- **Browser Capabilities:** Geolocation API, Web Speech API + bundled multi-language MP3 voice guidance (`public/voice/`), Battery Status & Network Information APIs, Service Worker (`public/sw.js`).
- **Frontend Stack:** React 19, TypeScript (strict), Vite 8, Tailwind CSS v4, Motion (`motion/react`), Phosphor Icons (`@phosphor-icons/react`), Supabase (optional), Vitest + Testing Library, ESLint + Prettier.

```text
src/
├── app/          # EmergencyContext (SOS state machine, adapters, optional Supabase), AppRoutes
├── brand/        # SaathiLogo & brand mark components
├── components/   # MapView, ErrorBoundary
├── features/     # rescue (network, liveShare, SMS), voice, firstaid (CPR metronome), safety, impact, drill
├── lib/          # geo (Bengaluru dataset, Overpass, OSRM, Nominatim), copy (i18n), prefs, state machine, adapters
├── screens/      # home, sos, live, bystander, nearby, circle, medical, onboarding, family, lock, demo, settings
├── shell/        # DeviceFrame, AppShell, TabBar, DynamicIsland
└── ui/           # Shared primitives (Button, HoldButton, Sheet, Toggle, Toaster, icons, motion)
```

---

## Local Development & Verification

### Prerequisites

- Node.js `>= 20.19.0`
- npm `>= 10.0.0`

### Run Locally

```bash
npm install
cp .env.example .env     # Optional: app runs fully client-side without Supabase credentials
npm run dev              # http://localhost:5173
```

### Quality Gates

```bash
npm run lint             # ESLint (strict TypeScript rules)
npm run format:check     # Prettier formatting check
npm run typecheck        # tsc -b --noEmit
npm run test:run         # Vitest suite (18 test files, 71 tests)
npm run build            # Production build into dist/
```

See [AGENTS.md](AGENTS.md) for engineering standards, [docs/KNOWN-LIMITATIONS.md](docs/KNOWN-LIMITATIONS.md) for prototype scope, and [docs/DESIGN-RATIONALE.md](docs/DESIGN-RATIONALE.md) for full product and UX rationale.
