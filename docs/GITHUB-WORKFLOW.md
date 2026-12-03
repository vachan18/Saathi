# GitHub Workflow — SAATHI 30

## 1. Branching Strategy

- **`main`:** Always-deployable, stable integration branch. Direct pushes to `main` are disallowed once branch protection is enabled.
- **Short-lived topic branches** must branch from `main` and use one of these prefixes:
  - `feature/<short-description>` — new product or platform capability
  - `fix/<short-description>` — bug fix
  - `docs/<short-description>` — documentation-only changes
  - `test/<short-description>` — test additions or test-infrastructure updates
  - `chore/<short-description>` — dependency updates, CI/CD, or repository maintenance

## 2. Commit Message Convention

All commits must follow **Conventional Commits**:

```text
<type>(<optional-scope>): <concise imperative summary>
```

Allowed types: `feat`, `fix`, `docs`, `test`, `chore`, `refactor`, `ci`, `style`, `perf`, `build`.

Examples:

- `feat(sos): add one-tap emergency trigger button`
- `fix(ci): pin node version in workflow`
- `docs(architecture): document module dependency rules`
- `chore(deps): initialize react typescript vite foundation`

## 3. Pull Request Policy

- Every change to `main` must go through a Pull Request using `.github/PULL_REQUEST_TEMPLATE.md`.
- Link the corresponding GitHub issue (e.g., `Closes #12`).
- Keep PRs focused, small, and reviewable.
- All CI checks in `.github/workflows/ci.yml` must pass before merging.

## 4. Code Review & Merge Policy

- **Review requirement:** At least 1 approving review from a maintainer/peer before merging into `main`.
- **Resolution:** All review comments and requested changes must be resolved before merge.
- **Merge strategy:** Prefer **Squash and merge** with a Conventional Commit PR title so `main` history stays clean and linear.
- **Branch cleanup:** Delete topic branches after merge.
- **Recommended GitHub Branch Protection Settings for `main`:**
  - Require a pull request before merging (minimum 1 approval).
  - Require status checks to pass before merging (`Lint, Format, Typecheck, Test, and Build`).
  - Require conversation resolution before merging.
  - Block force pushes and branch deletions.
