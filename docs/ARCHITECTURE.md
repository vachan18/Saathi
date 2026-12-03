# Architecture — SAATHI 30

**Document Status:** Approved Specification Baseline

## 1. Architectural Principles

SAATHI 30 is structured for clarity, fast onboarding, strict type safety, and low-coupling evolution:

- **Single Responsibility:** Keep rendering, domain logic, side effects, and type definitions separated.
- **Strict Type Boundaries:** All modules compile under strict TypeScript (`strict`, `noUncheckedIndexedAccess`, `noUnusedLocals`, `noUnusedParameters`, `noImplicitOverride`).
- **Path Aliases:** Use `@/*` (mapped to `src/*`) for clean internal imports without fragile relative traversal.
- **Zero Duplicated Config:** Vite and Vitest share a single configuration in `vite.config.ts`.
- **Adapter-Driven Isolation:** The frontend communicates with backend/realtime/geolocation/speech services through typed adapters in `src/lib/`, enabling 100% deterministic local & Rescue Simulator execution without mocking internals.

---

## 2. Repository Directory Responsibilities & Dependency Rules

| Path              | Responsibility                                                           |
| ----------------- | ------------------------------------------------------------------------ |
| `src/main.tsx`    | React `StrictMode` bootstrap and root DOM mount                          |
| `src/app/`        | Top-level application shell, routing/layout composition, and shell tests |
| `src/components/` | Reusable, accessible, presentational and interactive UI components       |
| `src/lib/`        | Pure utility functions, state machines, validation, and service adapters |
| `src/types/`      | Shared domain interfaces and type contracts                              |
| `src/styles/`     | Tailwind CSS v4 entry (`index.css`) and design tokens                    |
| `src/test/`       | Vitest global setup (`setup.ts`) and shared test helpers                 |

### Dependency Rules

- `src/components/` may import from `src/lib/`, `src/types/`, `lucide-react`, and `react`.
- `src/lib/` must remain framework-agnostic where possible and must not import from `src/app/` or `src/components/`.
- `src/types/` must contain pure TypeScript types/interfaces with zero runtime imports.
- Circular dependencies between modules are prohibited.

---

## 3. Frontend Architecture

- **Stack:** React 19, TypeScript (strict), Vite, Tailwind CSS v4 (`@tailwindcss/vite`), Lucide React.
- **State Management:**
  - **SOS Lifecycle State Machine (`src/lib/sosStateMachine.ts`):** Pure, deterministic finite-state machine governing `idle -> countdown -> active (standard | silent) -> resolved_safe`, plus Orbit tier transitions (`orbit_1 -> orbit_2 -> orbit_3`) and Rescue Relay timeouts (`10s`).
  - **Application Store (`src/app/` Context + `useReducer`):** Holds active `Incident`, `LocationConfidence`, `RescueTimeline`, `EmergencyPassport`, `TrustedContacts`, `HelperDispatch`, and `SimulatorState`.
  - **Offline & Local Persistence (`src/lib/storage.ts`):** Persists Digital Emergency Passport, Trusted Contacts, and an offline-queued `IncidentEvent[]` buffer in `localStorage` / IndexedDB with schema versioning.
- **Browser Capability Adapters (`src/lib/adapters/`):**
  - `geolocationAdapter.ts`: Wraps `navigator.geolocation.watchPosition` and computes `LocationConfidence` (`high <= 15m`, `medium <= 50m`, `low > 50m | stale`).
  - `voiceAdapter.ts`: Wraps `SpeechRecognition` and `speechSynthesis` with strict `silentMode` suppression and graceful fallback.
  - `rescueTransportAdapter.ts`: Unified interface implemented by both `RealtimeApiTransport` (production WebSocket/REST) and `SimulatorTransport` (in-memory 30s PS-1 engine for `S-12`).

---

## 4. Backend Architecture

The backend is designed as a low-latency, event-driven coordination service:

- **API Gateway & Auth Service (HTTPS/REST):** Handles user sessions, Trusted Contacts, Digital Emergency Passport CRUD, and scoped emergency token issuance.
- **Incident & Orbit Engine:** Stateless service backed by PostgreSQL + PostGIS (spatial indexing for `250 m`, `1 km`, `2 km` Helper queries) and Redis (ephemeral active incident state, dispatch locks, and `10s`/`15s`/`25s` escalation timers).
- **Realtime Gateway (WebSockets / SSE):** Maintains per-incident rooms (`incident:{id}`) for sub-second fan-out of location updates, Orbit expansions, Helper acceptances, and Rescue Timeline events.
- **Notification & Relay Worker:** Dispatches Web Push, SMS fallback (via provider adapter), and handles `10s` Rescue Relay timeout reassignments when a Helper does not respond.

---

## 5. End-to-End Data Flow (PS-1 30-Second Path)

```mermaid
sequenceDiagram
    participant V as Victim Client (S-03/S-04)
    participant API as Incident & Orbit Engine
    participant RT as Realtime Gateway (WS)
    participant F as Trusted Contacts (S-06)
    participant H as Nearby Helpers (S-10)

    V->>V: 1. Trigger SOS (3s countdown / Send Now)
    V->>API: 2. POST /api/v1/incidents (coords, confidence, passportId, silentMode)
    API->>RT: 3. Publish SOS_TRIGGERED + ORBIT_1_DISPATCHED
    RT-->>F: 4. Push/SMS + WS Alert (deep-link token)
    RT-->>H: 5. Orbit 1 Ping (<= 250m, 10s Relay timer)
    alt Helper Accepts within 10s
        H->>API: 6a. POST /api/v1/dispatches/{id}/accept (atomic lock)
        API->>RT: 7a. Publish HELPER_ACCEPTED + ETA stream
        RT-->>V: 8a. Update Zero-Think UI (Success Green pulse)
    else Timeout / Decline
        API->>API: 6b. Rescue Relay promotes next Helper / expands Orbit 2 (1km) at T+15s
        API->>RT: 7b. Publish RELAY_REASSIGNED / ORBIT_EXPANDED
    end
```

---

## 6. Database Relationships

```mermaid
erDiagram
    USERS ||--o| EMERGENCY_PASSPORTS : owns
    USERS ||--o{ TRUSTED_CONTACTS : configures
    USERS ||--o{ INCIDENTS : triggers
    USERS ||--o{ ORBIT_DISPATCHES : receives_as_helper
    INCIDENTS ||--o{ LOCATION_UPDATES : records
    INCIDENTS ||--o{ INCIDENT_EVENTS : logs_timeline
    INCIDENTS ||--o{ ORBIT_DISPATCHES : spawns

    USERS {
        uuid id PK
        string role "victim | family | helper"
        boolean helper_available
        geography last_known_point
        timestamp updated_at
    }
    EMERGENCY_PASSPORTS {
        uuid id PK
        uuid user_id FK
        string blood_group
        jsonb allergies
        jsonb medications
        string preferred_language
        text emergency_notes
    }
    TRUSTED_CONTACTS {
        uuid id PK
        uuid owner_id FK
        string name
        string contact_channel
        int priority_order
        string status "pending | verified"
    }
    INCIDENTS {
        uuid id PK
        uuid victim_id FK
        string status "countdown | active | resolved_safe"
        boolean silent_mode
        int current_orbit "1 | 2 | 3"
        timestamp triggered_at
        timestamp resolved_at
    }
    ORBIT_DISPATCHES {
        uuid id PK
        uuid incident_id FK
        uuid helper_id FK
        int orbit_tier
        string status "pending | accepted | declined | expired"
        timestamp expires_at
    }
    INCIDENT_EVENTS {
        uuid id PK
        uuid incident_id FK
        string event_type
        string actor_role
        jsonb metadata
        timestamp created_at
    }
    LOCATION_UPDATES {
        uuid id PK
        uuid incident_id FK
        geography point
        float accuracy_meters
        string confidence_tier "high | medium | low"
        string source
        timestamp recorded_at
    }
```

---

## 7. API Boundaries & Contracts

All endpoints are versioned under `/api/v1/` and validated at the boundary:

| Endpoint / Channel               | Method                    | Auth Scope            | Purpose                                                             |
| -------------------------------- | ------------------------- | --------------------- | ------------------------------------------------------------------- |
| `/api/v1/incidents`              | `POST`                    | Victim JWT            | Create & lock active SOS incident with initial `LocationConfidence` |
| `/api/v1/incidents/:id/resolve`  | `POST`                    | Victim JWT            | Mark incident `resolved_safe` and revoke responder tokens           |
| `/api/v1/incidents/:id/location` | `POST`                    | Victim JWT            | Stream throttled GPS fix + accuracy metadata                        |
| `/api/v1/incidents/:id/silent`   | `PATCH`                   | Victim JWT            | Toggle `silentMode` mid-incident                                    |
| `/api/v1/dispatches/:id/accept`  | `POST`                    | Helper JWT            | Atomically claim Helper dispatch (`409` if already claimed)         |
| `/api/v1/dispatches/:id/decline` | `POST`                    | Helper JWT            | Pass dispatch and trigger immediate Rescue Relay                    |
| `/api/v1/passport`               | `GET` / `PUT`             | Owner JWT             | Read/update Digital Emergency Passport                              |
| `/api/v1/contacts`               | `GET` / `POST` / `DELETE` | Owner JWT             | Manage prioritized Trusted Contacts                                 |
| `WS /ws/incidents/:id`           | `WSS`                     | Incident-scoped token | Realtime stream for `Timeline`, `Orbit`, and `Location` updates     |

---

## 8. Realtime, Auth & Security Boundaries

- **Realtime Sync & Offline Resilience:** WebSocket clients reconnect with exponential backoff (`500ms -> 1s -> 2s -> 4s`). Client events carry idempotency keys (`clientEventId`) so offline-queued updates deduplicate cleanly upon reconnect.
- **Authentication & Authorization (RBAC):**
  - Short-lived JWTs for authenticated Victim/Helper sessions.
  - **Ephemeral Scoped Incident Tokens:** Trusted Contacts and Accepted Helpers receive time-bound, incident-scoped read/write claims that **automatically expire** when `incident.status === 'resolved_safe'`.
  - **Least-Privilege Passport Exposure:** Helpers only receive the scoped medical/first-aid Passport snippet _after_ `dispatch.status === 'accepted'`.
- **Security & Privacy Controls (per `docs/SECURITY-AND-PRIVACY.md`):**
  - Zero `console.*` logging of coordinates, phone numbers, or Passport PII in production builds.
  - No `dangerouslySetInnerHTML`; all user-supplied landmarks/notes are rendered as plain text.
  - Rate limiting on SOS creation, contact invites, and dispatch endpoints to prevent abuse.
  - Only public `VITE_*` configuration in client builds; all SMS/Push provider keys remain strictly server-side.

---

## 9. Testing Strategy

- **Unit & Component Tests:** Co-located as `*.test.ts` or `*.test.tsx` alongside the module under test.
- **Test Runner:** Vitest with `jsdom` environment and `@testing-library/react`.
- **Assertions:** Prefer accessible queries (`getByRole`, `getByLabelText`, `getByText`) over implementation details or test IDs.
- **State Machine & Simulator Tests:** Verify all PS-1 timing transitions (`T+3s`, `T+5s`, `T+15s`, `T+25s`), Rescue Relay `10s` handoffs, Silent Mode audio suppression, and offline fallback payloads deterministically.
