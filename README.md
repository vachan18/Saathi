# Saathi

**Emergency help in one tap — for anyone.**

Saathi (_companion_ in Hindi and Kannada) is a mobile-first emergency app built for Pixelcraft 2026, PS-1 _"Emergency help in 30 seconds"_. It is designed for the people most emergency apps forget: the first-time smartphone user, the elderly, and the stressed bystander.

📐 **Design rationale, brand and demo script:** [docs/DESIGN-RATIONALE.md](docs/DESIGN-RATIONALE.md) · 🎨 **Design language:** [docs/DESIGN-LANGUAGE.md](docs/DESIGN-LANGUAGE.md) · 🎨 **Logo files:** [docs/brand/](docs/brand/)

## What it does

| Brief requirement                                            | Saathi                                                                                                                                                        |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| One-tap SOS sharing live location with family & nearest help | One tap → 3 s cancellable countdown → family + nearest ER ambulance, police patrol and a volunteer, with live location                                        |
| Low-network fallback                                         | Real network detection; SMS with map link prepared to every contact; Call 112 promoted; auto-retry on reconnect; offline Bengaluru data                       |
| Live tracking of help                                        | Responders move along real Bengaluru road routes with real-world ETAs; family sees the same live map                                                          |
| Bystander mode                                               | One tap _Send ambulance here_, 2-question triage, CPR coach (110 bpm, sound + haptics), Good Samaritan law reassurance                                        |
| Large, voice-first controls                                  | 214 px SOS orb, "Help / Bachao / Sahaya" voice trigger, calm neural voice guidance in 6 Indian languages with captions, Simple mode, hold-to-confirm          |
| _Beyond the brief_                                           | Crash & fall detection, Dynamic Island live events, lock-screen Live Activity, 3D night map, offline mode (service worker), WhatsApp share, golden-hour timer |

## Run it

```bash
npm install
cp .env.example .env     # Supabase keys optional — the app runs fully client-side without them
npm run dev              # http://localhost:5173
```

On a laptop the app renders inside a phone frame (it is a mobile-only product). On a phone it runs full-screen.

### Screens

| Route           | Screen                                                                                                                          |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `/welcome`      | Onboarding (language, permissions, circle) — "Emergency? SOS now" on every step                                                 |
| `/`             | Home — SOS, voice trigger, bystander entry, nearest ER                                                                          |
| `/sos`          | Live rescue — 30-second promise, live map, responders, SMS fallback, Silent mode, Breathe                                       |
| `/help-someone` | Bystander mode — triage, CPR coach, first-aid steps                                                                             |
| `/nearby`       | Live hospitals / police / fire (OpenStreetMap) + helplines                                                                      |
| `/circle`       | Trusted contacts + exact SMS preview                                                                                            |
| `/medical`      | Medical ID with QR                                                                                                              |
| `/family`       | What a family member's phone shows                                                                                              |
| `/lock`         | Lock-screen Live Activity + Emergency Medical ID (no unlock needed)                                                             |
| **`/demo`**     | **Three-phone stage for the walkthrough video** — person, her lock screen, her son; _Simulate crash_, _Network on/off_, _Reset_ |

### Demo controls

Settings (top-right on Home) → **Demo controls**:

- **Bengaluru demo location** — pins GPS to Koramangala 4th Block (on by default).
- **Network** — Real / Weak 2G / Offline, to show the SMS fallback on cue.
- **Responder playback** — Real time / 6× / 12×. ETAs always show real-world minutes.

On `/demo`, use **Network: on/off** and **Reset** in the header.

## Real data & free APIs

MapLibre GL + OpenFreeMap tiles · Overpass API (OSM facilities) · OSRM (road routes) · Nominatim (addresses) · Battery Status & Network Information APIs · Web Speech API. No API keys. Each has an offline fallback, including a bundled snapshot of real Koramangala-area facilities.

## Tech

React 19 · TypeScript (strict) · Vite 8 · Tailwind CSS v4 · Motion · MapLibre GL · Phosphor Icons · Supabase (optional) · Vitest + Testing Library · ESLint + Prettier.

```text
src/
  app/          EmergencyContext (SOS state, adapters, Supabase), routes
  brand/        Saathi logo (mark + wordmark)
  components/   MapView, ErrorBoundary
  features/     rescue (live responder network, live share, SMS), voice, first aid, device
  lib/          geo (Bengaluru data, Overpass, OSRM, Nominatim), copy (i18n), prefs, state machine, adapters
  screens/      home, sos, live, bystander, nearby, circle, medical, onboarding, family, demo, settings
  shell/        DeviceFrame, AppShell, TabBar, status bar
  ui/           primitives (Button, HoldButton, Sheet, Toggle…), motion
```

## Quality gates

```bash
npm run lint && npm run format:check && npm run typecheck && npm run test:run && npm run build
```

See [AGENTS.md](AGENTS.md) for engineering rules and [docs/KNOWN-LIMITATIONS.md](docs/KNOWN-LIMITATIONS.md) / §15 of the design rationale for prototype limitations.
