# Phase 03 Implementation — Global Navigation & Page Transitions

**Branch:** `feat/phase-03-navigation-transitions`

---

## 1. Routes Inspected

- `/` (`LandingPage`) — `AppLayout` (eager, zero entrance delay to preserve 100/100 Mobile Lighthouse)
- `/hub` (`HomeHubPage`) — `AppLayout` (`Readiness`, `S-02`, lazy)
- `/passport` (`PassportPage`) — `AppLayout` (`Passport`, `S-08`, lazy)
- `/contacts` (`ContactsPage`) — `AppLayout` (`Circle`, `S-09`, lazy)
- `/simulator` (`SimulatorPage`) — `FocusedShellLayout` (`Simulator`, `S-12`, lazy)
- `/emergency` (`EmergencyDashboardPage`) — Standalone dark command center (no `AppLayout`, lazy)
- `*` (`NotFoundPage`) — `AppLayout` fallback (lazy)

## 2. Components Modified

- `src/layouts/AppLayout.tsx`:
  - Added persistent **SOS Active** return link (`to={APP_ROUTES.emergency}`) in the global header whenever `activeIncident?.status` is `'active'` or `'countdown'`.
  - Wrapped `<Outlet />` in a route-keyed container (`key={location.pathname}`) applying `.animate-saathi-fade-up` on non-landing routes (`/hub`, `/passport`, `/contacts`, `*`) while keeping `/` immediate.
  - Added `transition-colors duration-[var(--motion-duration-fast)]` to the connectivity status badge.
- `src/layouts/FocusedShellLayout.tsx`:
  - Added `transition-[background-color,color,transform] duration-[var(--motion-duration-fast)] ease-[var(--motion-ease-standard)] active:scale-[0.98]` to the `Exit to Readiness Hub` back link.
- `src/components/navigation/AppNavigation.tsx`:
  - Desktop horizontal nav: added `active:scale-[0.98]` and `transition-[background-color,color,transform] duration-[var(--motion-duration-fast)] ease-[var(--motion-ease-standard)]`.
  - Mobile bottom bar: added top active indicator bar (`scale-x-100` / `scale-x-0` with `duration-[var(--motion-duration-fast)]`) and `active:scale-[0.97]` press feedback.
- `src/app/AppRoutes.tsx`:
  - Centered the `Suspense` fallback inside `min-h-[50dvh]` to prevent layout jump during lazy chunk resolution, while keeping `/emergency` free of blocking route animations.

## 3. Responsive & Emergency Priority Behavior

- Desktop (`md+`) renders horizontal top navigation; mobile (`< md`) renders the fixed 4-tab bottom bar with top active indicator bar.
- Active SOS status (`SOS Active` link) remains visible in `AppLayout` across all non-emergency routes and navigates directly to `/emergency` without waiting for animations.
