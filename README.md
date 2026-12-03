# SAATHI 30

**Your emergency. One action. A network of help.**

SAATHI 30 is an emergency-response web application built around a single connected coordination model: **one emergency, three perspectives** — the person in distress, their trusted circle, and nearby helpers.

## Core Features & Routes

| Route        | Screen                         | What It Provides                                                                                                                                                                                                                                                                                                                                                    |
| ------------ | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/`          | **Onboarding**                 | Split-screen guided setup for language selection, GPS permission explanation/testing, and Trusted Contact onboarding with an interactive Rescue Orbit preview and derived progress (`Language`, `Location`, `Contacts`).                                                                                                                                            |
| `/hub`       | **Readiness Hub**              | One-action SOS trigger with a 3-second cancelable countdown (plus immediate **Send Now**), Emergency Type selector, **Bystander Mode**, **Silent Rescue Mode**, GPS + manual landmark capture, Voice Guard with 1-tap text alternatives, accessibility controls (large text, high contrast, reduced motion), and emergency history.                                 |
| `/emergency` | **Emergency Command Center**   | Full-width 12-column dark command center featuring the **Rescue Orbit** spatial visualization, **Rescue Relay** coordination room (participants, task creation, assignment, lifecycle), **Location Capture**, **Trusted Contact Status**, **Silent Rescue** text updates, live **Rescue Timeline**, `112` calling, and a **Hold 2s: I Am Safe** resolution control. |
| `/passport`  | **Digital Emergency Passport** | Optional medical identity card (full name, blood group, allergies, medical notes, emergency contact, preferred language) protected by explicit view authorization (`Lock Passport` / `Authorize View`) and SOS responder sharing controls.                                                                                                                          |
| `/contacts`  | **Trusted Circle**             | Add, manage, and remove Trusted Contacts (1–5 contacts) alerted first in the Inner Orbit.                                                                                                                                                                                                                                                                           |
| `/simulator` | **Rescue Simulator**           | Multi-role rehearsal environment (**Victim**, **Family**, **Helper**) synchronized across tabs on the same browser origin via `BroadcastChannel` and `localStorage`.                                                                                                                                                                                                |

## Tech Stack

- **Framework:** React 19 + TypeScript (strict mode) + Vite 8
- **Routing:** React Router v7 (`react-router-dom`)
- **Styling:** Tailwind CSS v4 (`@tailwindcss/vite`)
- **Animation:** Motion (`motion/react` via `LazyMotion` + `<MotionConfig reducedMotion="user">`) and centralized CSS motion tokens (`src/styles/index.css`, `src/lib/motion.ts`)
- **Icons:** Lucide React (`lucide-react`)
- **Backend Client & Schema:** `@supabase/supabase-js` + PostgreSQL migrations in `supabase/migrations/`
- **Testing:** Vitest + React Testing Library + `@testing-library/jest-dom` (`jsdom`)
- **Linting & Formatting:** ESLint (strict TypeScript rules) + Prettier
- **CI/CD:** GitHub Actions (`.github/workflows/ci.yml`)

## Repository Structure

```text
.
├── .github/
│   ├── ISSUE_TEMPLATE/             # Bug report and feature request templates
│   ├── workflows/ci.yml            # Automated lint, format, typecheck, test, build
│   ├── PULL_REQUEST_TEMPLATE.md
│   └── copilot-instructions.md
├── docs/                           # Product, architecture, security, QA & motion system docs
│   ├── ACCEPTANCE-CRITERIA.md
│   ├── ARCHITECTURE.md             # Modular architecture, Supabase & adapter boundaries
│   ├── DEFINITION-OF-DONE.md       # Release & PR quality gates
│   ├── DESIGN-SYSTEM.md            # Brand palette, typography, tokens, components
│   ├── FRONTEND-AUDIT.md           # Frontend audit findings and polish record
│   ├── GITHUB-WORKFLOW.md          # Branching, commits, review, and merge policy
│   ├── KNOWN-LIMITATIONS.md        # Honest runtime & integration scope
│   ├── MOTION-DESIGN-SYSTEM.md     # Motion tokens, presets, and emergency safety rules
│   ├── MOTION-FINAL-INVENTORY.md
│   ├── MOTION-FINAL-QA-REPORT.md
│   ├── MOTION-PERFORMANCE-REPORT.md
│   ├── MOTION-ACCESSIBILITY-REPORT.md
│   ├── PRODUCT-REQUIREMENTS.md
│   ├── QA-REPORT.md
│   ├── SECURITY-AND-PRIVACY.md     # PII handling and secret hygiene
│   ├── SECURITY-AUDIT.md
│   ├── TEST-RESULTS.md
│   ├── USER-JOURNEYS.md
│   └── UX-ARCHITECTURE.md
├── src/
│   ├── app/                        # App shell, router, EmergencyContext & E2E tests
│   ├── components/
│   │   ├── emergency/              # RescueOrbit, SosCountdownOverlay, LocationStatusCard, VoiceGuardCard, etc.
│   │   ├── feedback/               # ErrorBoundary, EmptyState, LoadingState
│   │   ├── motion/                 # MotionPrimitives (PageTransition, FadeIn, SlideIn, StaggerContainer)
│   │   ├── navigation/             # AppNavigation (desktop & mobile bottom bar)
│   │   ├── onboarding/             # OnboardingOrbitPreview
│   │   ├── relay/                  # RescueRelayRoom
│   │   └── ui/                     # Badge, Button, Card, Dialog, FormField, Toast
│   ├── hooks/                      # Custom hooks (e.g. useDocumentTitle)
│   ├── layouts/                    # AppLayout & FocusedShellLayout
│   ├── lib/                        # State machines, i18n, location, validation, storage, Supabase client, adapters
│   ├── pages/                      # LandingPage, HomeHubPage, EmergencyDashboardPage, PassportPage, ContactsPage, SimulatorPage, NotFoundPage
│   ├── services/                   # supabaseEmergencyService, rescueRelayService, rescueSimulatorEngine
│   ├── styles/                     # Tailwind CSS v4 theme & accessibility utility styles
│   ├── test/                       # Vitest setup
│   └── types/                      # Shared TypeScript domain & Supabase contracts
├── supabase/
│   └── migrations/
│       ├── 202612030001_initial_schema.sql
│       └── 202612030002_rls_and_atomic_rpcs.sql
├── AGENTS.md                       # Canonical engineering standards
├── CLAUDE.md                       # Claude agent instructions
├── GEMINI.md                       # Gemini agent instructions
├── .env.example                    # Public VITE_* environment template
├── eslint.config.js
├── index.html
├── package.json
├── tsconfig.json
├── tsconfig.app.json
├── tsconfig.node.json
└── vite.config.ts
```

## Getting Started

### Prerequisites

- Node.js `>= 20.19.0`
- npm `>= 10.0.0`

### Installation & Local Development

```bash
npm install
cp .env.example .env
npm run dev
```

### Environment Variables

`.env.example` defines only public client-side variables:

```dotenv
VITE_APP_NAME=SAATHI 30
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
```

- When `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are configured and the SQL migrations in `supabase/migrations/` are applied to your Supabase project, `EmergencyContext` persists active SOS sessions via `SupabaseEmergencyService` and subscribes to Supabase Realtime updates.
- Without Supabase credentials, the frontend runs in client-only mode using local state/storage and offline SMS fallback (`sms:` composer).

### Available Scripts

| Script                 | Purpose                                            |
| ---------------------- | -------------------------------------------------- |
| `npm run dev`          | Start Vite development server                      |
| `npm run lint`         | Run ESLint across the repository                   |
| `npm run format`       | Format files with Prettier                         |
| `npm run format:check` | Verify formatting without modifying files          |
| `npm run typecheck`    | Run strict TypeScript checks (`tsc -b --noEmit`)   |
| `npm run test`         | Run Vitest in watch mode                           |
| `npm run test:run`     | Run Vitest once (CI mode — 20 files, 87 tests)     |
| `npm run build`        | Typecheck and build production bundle into `dist/` |
| `npm run preview`      | Preview the production build locally               |

## Known Limitations

See [docs/KNOWN-LIMITATIONS.md](docs/KNOWN-LIMITATIONS.md) for the complete list, including:

- **Hosted Backend Credentials:** Live multi-device persistence and Supabase Realtime require configuring `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` and applying `supabase/migrations/`.
- **Simulator Scope:** `RescueSimulatorEngine` synchronizes across tabs within the **same browser origin** using `BroadcastChannel` and `localStorage` (not across separate physical devices).
- **SMS & Push Gateway:** Automated server-side SMS/push delivery requires a backend notification worker; browser mode uses simulated online delivery and the device `sms:` URI fallback offline.

## Motion System & Accessibility

SAATHI 30 uses a centralized, reduced-motion-safe motion system designed specifically for emergency reliability:

- **Non-blocking emergency actions:** SOS trigger, countdown `Send Now` / `Cancel`, `Call 112`, and `Hold 2s: I Am Safe` execute immediately without waiting for animations.
- **State-backed feedback only:** Animations reflect verified application, GPS, and realtime state—never fabricating delivery, location, or responder presence.
- **Reduced motion & Silent Mode:** Honors OS `prefers-reduced-motion: reduce`, in-app `Reduced Motion` (`html.saathi-reduced-motion`), and `Silent Rescue Mode`.
- **Docs:** [docs/MOTION-DESIGN-SYSTEM.md](docs/MOTION-DESIGN-SYSTEM.md), [docs/MOTION-FINAL-INVENTORY.md](docs/MOTION-FINAL-INVENTORY.md), [docs/MOTION-ACCESSIBILITY-REPORT.md](docs/MOTION-ACCESSIBILITY-REPORT.md), [docs/MOTION-PERFORMANCE-REPORT.md](docs/MOTION-PERFORMANCE-REPORT.md), and [docs/MOTION-FINAL-QA-REPORT.md](docs/MOTION-FINAL-QA-REPORT.md).

## Engineering Documentation

- [AGENTS.md](AGENTS.md) — Canonical engineering standards for all contributors and agents
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — Modular architecture, Supabase integration, and adapter boundaries
- [docs/DESIGN-SYSTEM.md](docs/DESIGN-SYSTEM.md) — Official color palette, typography, and UI component rules
- [docs/GITHUB-WORKFLOW.md](docs/GITHUB-WORKFLOW.md) — Branching, Conventional Commits, PRs, and merge policy
- [docs/DEFINITION-OF-DONE.md](docs/DEFINITION-OF-DONE.md) — Quality gates and completion criteria
- [docs/SECURITY-AND-PRIVACY.md](docs/SECURITY-AND-PRIVACY.md) — Security, secrets hygiene, and emergency PII handling
- [docs/KNOWN-LIMITATIONS.md](docs/KNOWN-LIMITATIONS.md) — Honest scope and current runtime limitations
