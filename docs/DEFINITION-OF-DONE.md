# Definition of Done — SAATHI 30

A task, issue, or pull request is **Done** only when every applicable criterion below is met.

## 1. Code & Architecture

- Changes strictly address the scoped requirement without unrelated edits.
- Modular structure under `src/` is preserved.
- Strict TypeScript passes with zero errors and no `any`, `@ts-ignore`, or `@ts-expect-error`.
- No hardcoded secrets, credentials, or debug statements remain.

## 2. Automated Quality Gates

All commands below must pass locally and in GitHub Actions CI:

1. `npm run lint` — zero errors and zero warnings.
2. `npm run format:check` — all tracked files match `.prettierrc`.
3. `npm run typecheck` — `tsc -b --noEmit` exits cleanly.
4. `npm run test:run` — all Vitest + React Testing Library tests pass (no skipped tests).
5. `npm run build` — production Vite build completes cleanly.

## 3. Documentation & Traceability

- `README.md` and `docs/` are updated if architecture, scripts, or workflows changed.
- PR uses `.github/PULL_REQUEST_TEMPLATE.md`, links the relevant issue (`Closes #<number>`), and passes peer review.
- Branch is merged cleanly into `main` with no unresolved review threads or merge conflicts.
