# Security and Privacy — SAATHI 30

SAATHI 30 is an emergency-response platform. Mishandling user location, medical context, or emergency contacts carries real-world safety risks.

## 1. Secrets & Credentials

- **Never commit secrets:** API keys, private tokens, signing secrets, or `.env` files must never be committed to Git.
- **Environment variables:** Only non-secret, public client configuration may use the `VITE_` prefix and be documented in `.env.example`.
- **CI/CD permissions:** GitHub Actions workflows must use least-privilege permissions (`permissions: contents: read` by default) and pin major action versions.

## 2. Personal & Emergency Data (PII)

- **Data minimization:** Collect and retain only the minimum data needed to coordinate emergency help.
- **No sensitive logging:** Never log coordinates, phone numbers, emergency contacts, or user identifiers to `console.*` in production builds or CI logs.
- **Consent & transparency:** Location, microphone, camera, or notification permissions must only be requested with clear user intent and graceful fallback when denied.

### Device Retention & Cleanup Rules (SEC-03)

- **Active incident & exact coordinates (`saathi30.v1.active_incident`):**
  - Stored **only** in tab-scoped `sessionStorage` (never `localStorage`) so exact GPS coordinates do not persist across browser restarts or shared-device sessions.
  - Enforces a strict **2-hour TTL** (`ACTIVE_INCIDENT_TTL_MS`); expired, idle, or resolved (`resolved_safe`) incidents are purged immediately from storage.
- **Emergency history (`saathi30.v1.history`):**
  - Stores non-coordinate metadata only (incident type, timestamps, mode flags, resolution summary).
  - Retained for a maximum of **30 days** and **25 records** (`EMERGENCY_HISTORY_RETENTION_MS`, `EMERGENCY_HISTORY_MAX_RECORDS`).
- **Logout & shared-device cleanup:**
  - Signing out (`SIGNED_OUT` auth event) or calling `clearDeviceData()` / `clearSensitiveDeviceData()` immediately purges active incidents, contacts, history, and passport entries from both `sessionStorage` and `localStorage`, and clears in-memory location snapshots.

## 3. Frontend Security Baseline

- **XSS prevention:** Never use `dangerouslySetInnerHTML` with untrusted or user-supplied content.
- **External links:** Any external link opened in a new tab must include `rel="noopener noreferrer"`.
- **Input validation:** Validate and sanitize all user inputs and external API payloads at the boundary before rendering or persisting.
- **Dependency hygiene:** Avoid unnecessary third-party packages; audit dependencies regularly with `npm audit`.
