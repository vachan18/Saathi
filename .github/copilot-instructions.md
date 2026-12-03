# GitHub Copilot Instructions — SAATHI 30

Follow the canonical instructions in `AGENTS.md` and the policies in `docs/`.

## Engineering Standards

- Use React, TypeScript (strict mode), Tailwind CSS, and Lucide React.
- Write tests with Vitest and React Testing Library (`*.test.tsx` / `*.test.ts`).
- Keep code modular under `src/app`, `src/components`, `src/lib`, `src/types`, and `src/styles`.
- Never disable ESLint rules, skip tests, use `any`, or commit secrets.
- Follow Conventional Commits (`feat:`, `fix:`, `docs:`, `test:`, `chore:`) and branch prefixes (`feature/`, `fix/`, `docs/`, `test/`, `chore/`).
- Validate every change with:
  - `npm run lint`
  - `npm run format:check`
  - `npm run typecheck`
  - `npm run test:run`
  - `npm run build`
