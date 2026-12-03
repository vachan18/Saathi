# Security Audit — SAATHI 30

**Audit Date:** 2026-12-03
**Scope:** Frontend (`src/`), Supabase PostgreSQL Schema & RLS (`supabase/migrations/`), Dependencies (`package.json`), Environment Config (`.env.example`)

---

## 1. Security Controls Verified

| Control                            | Verification Result | Details                                                                                                                                                                                                                                                                                                                     |
| ---------------------------------- | ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Secret Exposure**                | **PASS**            | `npm audit` and static scan found `0` hardcoded secrets, API keys, or `.env` files. `readSupabaseConfig()` in `src/lib/supabaseClient.ts` explicitly decodes the JWT role and throws `SECURITY VIOLATION` if `service_role` is ever placed in `VITE_SUPABASE_ANON_KEY`.                                                     |
| **XSS Prevention**                 | **PASS**            | Static scan confirmed `0` usages of `dangerouslySetInnerHTML`, `innerHTML`, or `eval(`. All user-supplied landmarks, contact names, task titles, and notes pass through `sanitizePlainText` / `sanitizeTypingText` (stripping control characters) and render as plain text. External links use `rel="noopener noreferrer"`. |
| **PII Logging**                    | **PASS**            | Static scan confirmed `0` `console.*` calls logging coordinates, phone numbers, or medical passport data.                                                                                                                                                                                                                   |
| **Dependency Vulnerabilities**     | **PASS**            | `npm audit` and `npm audit --omit=dev` both reported **0 vulnerabilities**.                                                                                                                                                                                                                                                 |
| **Authentication & Session Guard** | **PASS**            | `supabaseEmergencyService.ts` verifies `client.auth.getUser()` before every database/RPC call and rejects missing sessions with `UNAUTHORIZED`.                                                                                                                                                                             |
| **Concurrency & Idempotency**      | **PASS**            | `accept_rescue_task` uses `SELECT ... FOR UPDATE` row-level locking in PostgreSQL; `RescueRelayService` uses per-room serialized transactions + `idempotencyKey` deduplication.                                                                                                                                             |
| **Passport Privacy**               | **PASS**            | `PassportPage.tsx` enforces an explicit lock/authorize gate (`passportAuthorized`) and `shareDuringSos` opt-in before exposing medical details.                                                                                                                                                                             |

---

## 2. Vulnerability Findings & Remediation

### [HIGH] SEC-01: Self-Role Escalation on `emergency_participants` UPDATE Policy

- **Location:** `supabase/migrations/202612030002_rls_and_atomic_rpcs.sql` (`emergency_participants_update_self_or_victim`)
- **Risk:** While `auth.uid() = user_id` was intended to let a helper update their own `status` (e.g. `en_route` / `arrived`), PostgreSQL RLS `WITH CHECK` did not prevent the same `UPDATE` from altering the `role` column (e.g. from `'helper'` to `'family'` or `'victim'`), which `get_session_role()` subsequently reads.
- **Remediation:** Added `public.prevent_participant_role_escalation()` `BEFORE UPDATE` trigger enforcing that `session_id` and `user_id` are immutable and only the session `victim` can alter `role` or `verified`. Added a regression check in `src/services/supabaseEmergencyService.test.ts`.
- **Status:** **FIXED & VERIFIED**

### [LOW] SEC-02: Local Simulator & In-Memory Relay Role Switcher

- **Location:** `src/components/relay/RescueRelayRoom.tsx`, `src/pages/SimulatorPage.tsx`
- **Risk:** Both components include local evaluation role selectors (`Acting As` / `Victim` / `Family` / `Helper`) for single-device demonstration.
- **Mitigation:** In production Supabase mode (`supabaseEmergencyService.ts`), all mutations use `auth.uid()` via RLS and `SECURITY DEFINER` RPCs; client-supplied roles are never trusted. Simulator views carry persistent `[SIMULATION — NO REAL ALERTS SENT]` banners.
