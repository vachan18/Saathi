# Architecture — SAATHI 30

## 1. Architectural Principles

SAATHI 30 is structured for clarity, fast onboarding, strict type safety, and low-coupling evolution:

- **Single Responsibility:** Keep rendering, domain logic, side effects, and type definitions separated.
- **Strict Type Boundaries:** All modules compile under strict TypeScript (`strict`, `noUncheckedIndexedAccess`, `noUnusedLocals`, `noUnusedParameters`, `noImplicitOverride`).
- **Path Aliases:** Use `@/*` (mapped to `src/*`) for clean internal imports without fragile relative traversal.
- **Zero Duplicated Config:** Vite and Vitest share a single configuration in `vite.config.ts`.

## 2. Directory Responsibilities

| Path              | Responsibility                                                           |
| ----------------- | ------------------------------------------------------------------------ |
| `src/main.tsx`    | React `StrictMode` bootstrap and root DOM mount                          |
| `src/app/`        | Top-level application shell, routing/layout composition, and shell tests |
| `src/components/` | Reusable, accessible, presentational and interactive UI components       |
| `src/lib/`        | Pure utility functions, validation, formatting, and service adapters     |
| `src/types/`      | Shared domain interfaces and type contracts                              |
| `src/styles/`     | Tailwind CSS v4 entry (`index.css`) and design tokens                    |
| `src/test/`       | Vitest global setup (`setup.ts`) and shared test helpers                 |

## 3. Dependency Rules

- `src/components/` may import from `src/lib/`, `src/types/`, `lucide-react`, and `react`.
- `src/lib/` must remain framework-agnostic where possible and must not import from `src/app/` or `src/components/`.
- `src/types/` must contain pure TypeScript types/interfaces with zero runtime imports.
- Circular dependencies between modules are prohibited.

## 4. Testing Strategy

- **Unit & Component Tests:** Co-located as `*.test.ts` or `*.test.tsx` alongside the module under test.
- **Test Runner:** Vitest with `jsdom` environment and `@testing-library/react`.
- **Assertions:** Prefer accessible queries (`getByRole`, `getByLabelText`, `getByText`) over implementation details or test IDs.
