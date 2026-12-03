# GEMINI.md

Read [AGENTS.md](AGENTS.md) first — it is the canonical engineering instruction set for **SAATHI 30**.

## Key Reminders

- **Stack:** React, TypeScript (strict), Vite, Tailwind CSS, Lucide React, Vitest, React Testing Library, ESLint, Prettier.
- **Branches & Commits:** Use `feature/`, `fix/`, `docs/`, `test/`, or `chore/` branches and Conventional Commits targeting `main`.
- **Non-negotiables:** No `any`, no disabled lint/tests, no hardcoded secrets, no unnecessary dependencies.
- **Verification before finishing:** Always run and verify:
  - `npm run lint`
  - `npm run format:check`
  - `npm run typecheck`
  - `npm run test:run`
  - `npm run build`
- **Reference Docs:**
  - [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
  - [docs/SECURITY-AND-PRIVACY.md](docs/SECURITY-AND-PRIVACY.md)
  - [docs/DEFINITION-OF-DONE.md](docs/DEFINITION-OF-DONE.md)
  - [docs/GITHUB-WORKFLOW.md](docs/GITHUB-WORKFLOW.md)
