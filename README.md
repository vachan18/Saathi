# SAATHI 30

**Your emergency. One action. A network of help.**

SAATHI 30 is an emergency-response web platform designed for rapid, reliable coordination when every second matters.

## Tech Stack

- **UI:** React + TypeScript (strict) + Vite
- **Styling:** Tailwind CSS v4 (`@tailwindcss/vite`)
- **Icons:** Lucide React
- **Testing:** Vitest + React Testing Library + `@testing-library/jest-dom`
- **Linting & Formatting:** ESLint (strict TypeScript) + Prettier
- **CI/CD:** GitHub Actions (`.github/workflows/ci.yml`)

## Repository Structure

```text
.
├── .github/
│   ├── ISSUE_TEMPLATE/
│   │   ├── bug_report.md
│   │   ├── config.yml
│   │   └── feature_request.md
│   ├── workflows/
│   │   └── ci.yml
│   ├── PULL_REQUEST_TEMPLATE.md
│   └── copilot-instructions.md
├── docs/
│   ├── ARCHITECTURE.md
│   ├── DEFINITION-OF-DONE.md
│   ├── GITHUB-WORKFLOW.md
│   └── SECURITY-AND-PRIVACY.md
├── src/
│   ├── app/                  # Application shell and root entry
│   ├── components/           # Reusable UI components (added per feature)
│   ├── lib/                  # Pure utilities and client helpers
│   ├── styles/               # Global Tailwind CSS entry
│   ├── test/                 # Vitest setup and test utilities
│   ├── types/                # Shared TypeScript domain contracts
│   └── main.tsx              # DOM mount point
├── AGENTS.md                 # Canonical AI/contributor engineering rules
├── CLAUDE.md                 # Claude agent instructions
├── GEMINI.md                 # Gemini agent instructions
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

- Node.js `>= 20.19.0` (Node 22 LTS recommended)
- npm `>= 10.0.0`

### Installation & Local Development

```bash
npm install
cp .env.example .env
npm run dev
```

### Available Scripts

| Script                 | Purpose                                            |
| ---------------------- | -------------------------------------------------- |
| `npm run dev`          | Start Vite development server                      |
| `npm run lint`         | Run ESLint across the repository                   |
| `npm run format`       | Format files with Prettier                         |
| `npm run format:check` | Verify formatting without modifying files          |
| `npm run typecheck`    | Run strict TypeScript checks (`tsc -b --noEmit`)   |
| `npm run test`         | Run Vitest in watch mode                           |
| `npm run test:run`     | Run Vitest once (CI mode)                          |
| `npm run build`        | Typecheck and build production bundle into `dist/` |
| `npm run preview`      | Preview the production build locally               |

## Engineering Documentation

- [AGENTS.md](AGENTS.md) — Canonical engineering standards for all contributors and agents
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — Modular architecture and dependency boundaries
- [docs/GITHUB-WORKFLOW.md](docs/GITHUB-WORKFLOW.md) — Branching, commits, PRs, code review, and merge policy
- [docs/DEFINITION-OF-DONE.md](docs/DEFINITION-OF-DONE.md) — Quality gates and completion criteria
- [docs/SECURITY-AND-PRIVACY.md](docs/SECURITY-AND-PRIVACY.md) — Security, secrets, and emergency PII handling
