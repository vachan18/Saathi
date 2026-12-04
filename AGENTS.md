# AGENTS.md — Saathi Engineering Instructions

This file is the canonical engineering guide for AI coding agents and contributors working in **Saathi** (_"Your emergency. One action. A network of help."_).

## 1. Project Overview

Saathi is an emergency-response web application built with a strict, maintainable frontend foundation:

- **Framework:** React + TypeScript + Vite
- **Styling:** Tailwind CSS (`@tailwindcss/vite`)
- **Icons:** Phosphor Icons (`@phosphor-icons/react`), duotone by default, imported via `src/ui/icons.ts`
- **Testing:** Vitest + React Testing Library + `@testing-library/jest-dom`
- **Code Quality:** ESLint (strict TypeScript rules) + Prettier

## 2. Mandatory Workflow

Follow this SDLC sequence for every change:

1. **Analyse:** Read relevant files, `AGENTS.md`, and `docs/` before editing.
2. **Plan:** Define scope, affected modules, and verification criteria.
3. **Build:** Implement minimal, modular, well-typed changes.
4. **Fix:** Resolve any lint, format, type, or test failures.
5. **Test & Verify:** Run all required quality gates locally before committing or opening a PR.
6. **Report:** Summarize exact changes, files modified, and verified command results.

## 3. Repository & Git Conventions

- **Stable branch:** `main` (never commit directly to `main` for feature/fix work once remote protection is active).
- **Branch prefixes:** `feature/`, `fix/`, `docs/`, `test/`, `chore/`.
- **Commits:** Conventional Commits (`feat:`, `fix:`, `docs:`, `test:`, `chore:`, `refactor:`, `ci:`).
- See [docs/GITHUB-WORKFLOW.md](docs/GITHUB-WORKFLOW.md) for full branch, commit, review, and merge policies.

## 4. Quality & Safety Rules

- **Strict TypeScript:** Never use `any`, `@ts-ignore`, or `@ts-expect-error` to silence compiler errors.
- **No disabled checks:** Never disable ESLint rules, Prettier checks, or tests to pass CI.
- **No hardcoded secrets:** Never commit API keys, tokens, credentials, or `.env` files. Only public `VITE_*` variables belong in `.env.example`.
- **No unnecessary dependencies:** Reuse existing libraries and utilities before adding packages.
- **Modular architecture:** Keep UI components, domain logic, types, and tests cleanly separated under `src/` (see [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)).
- **Security & Privacy:** Treat emergency location, contact, and incident data as high-sensitivity PII (see [docs/SECURITY-AND-PRIVACY.md](docs/SECURITY-AND-PRIVACY.md)).

## 5. Required Local Verification Commands

All of the following commands must exit with code `0` before any PR is considered ready:

```bash
npm run lint
npm run format:check
npm run typecheck
npm run test:run
npm run build
```

See [docs/DEFINITION-OF-DONE.md](docs/DEFINITION-OF-DONE.md) for the complete release and PR checklist.
