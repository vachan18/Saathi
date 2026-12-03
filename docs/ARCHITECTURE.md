# Architecture — SAATHI 30

**Document Status:** Aligned with Implemented Codebase (`main`)

## 1. Architectural Principles

SAATHI 30 is structured for clarity, strict type safety, offline resilience, and low-coupling evolution:

- **Single Responsibility:** Rendering (`src/pages/`, `src/components/`), domain logic (`src/lib/`), backend/service integration (`src/services/`), and type contracts (`src/types/`) are cleanly separated.
- **Strict Type Boundaries:** All modules compile under strict TypeScript (`strict`, `noUncheckedIndexedAccess`, `noUnusedLocals`, `noUnusedParameters`, `noImplicitOverride`).
- **Path Aliases:** `@/*` maps to `src/*`.
- **Zero Duplicated Config:** Vite and Vitest share `vite.config.ts`.
- **Adapter-Driven Isolation:** Browser capabilities (Geolocation, Connectivity, Speech, Notifications, Realtime) are wrapped behind typed adapters in `src/lib/adapters/` so the application runs deterministically in both live Supabase mode and local/offline/test mode.

---

## 2. Repository Directory Responsibilities & Dependency Rules

| Path                   | Responsibility                                                                                |
| ---------------------- | --------------------------------------------------------------------------------------------- |
| `src/main.tsx`         | React `StrictMode` bootstrap and root DOM mount                                               |
| `src/app/`             | Application shell, `AppRoutes`, `EmergencyContext`, and E2E/integration tests                 |
| `src/components/`      | Accessible UI primitives, Rescue Orbit, Rescue Relay, Voice, and SMS banners                  |
| `src/pages/`           | Route pages (`Landing`, `HomeHub`, `EmergencyDashboard`, `Passport`, `Contacts`, `Simulator`) |
| `src/lib/`             | Pure state machine, location/validation helpers, storage, Supabase client, adapters           |
| `src/services/`        | `supabaseEmergencyService`, `rescueRelayService`, and `rescueSimulatorEngine`                 |
| `src/types/`           | Pure TypeScript domain, relay, navigation, and Supabase `Database` types                      |
| `src/styles/`          | Tailwind CSS v4 entry (`index.css`), design tokens, and accessibility classes                 |
| `supabase/migrations/` | PostgreSQL schema, constraints, RLS policies, triggers, and atomic RPCs                       |

### Dependency Rules

- `src/components/` and `src/pages/` may import from `src/app/`, `src/lib/`, `src/services/`, `src/types/`, `lucide-react`, and `react`.
- `src/lib/` must not import from `src/app/` or `src/components/`.
- `src/types/` contains pure TypeScript types/interfaces with zero runtime imports.

---

## 3. Frontend Architecture

- **Stack:** React 19, TypeScript (strict), Vite, Tailwind CSS v4 (`@tailwindcss/vite`), Lucide React, `@supabase/supabase-js`.
- **State Management:**
  - **SOS Lifecycle State Machine (`src/lib/sosStateMachine.ts`):** Pure finite-state machine governing `idle -> countdown -> active -> resolved_safe`, duplicate session prevention, accidental activation recovery, and helper/contact participant updates.
  - **Application Context (`src/app/EmergencyContext.tsx`):** Holds `onboarding`, `contacts`, `locationState`, `isOnline`, `realtimeState`, `backendMode` (`'supabase' | 'local'`), `activeIncident`, `passport`, `accessibility`, and `history`.
  - **Local Persistence (`src/lib/storage.ts`):** Versioned `localStorage` persistence (`saathi30.v1.*`) for onboarding, contacts, active incident, Emergency Passport, accessibility preferences, and resolved history.
- **Browser & Service Adapters (`src/lib/adapters/`):**
  - `geolocationAdapter.ts`: Wraps `navigator.geolocation.getCurrentPosition` and `navigator.permissions`, computing `LocationConfidenceTier` (`high <= 15m`, `medium <= 50m`, `low > 50m | > 60s stale`).
  - `connectivityAdapter.ts`: Wraps `navigator.onLine` and `online`/`offline` window events.
  - `notificationAdapter.ts`: Dispatches alerts when online and builds `sms:` fallback messages when offline (never claiming unconfirmed SMS delivery).
  - `voiceAdapter.ts`: Wraps `SpeechRecognition` and `speechSynthesis` for `en-IN`, `hi-IN`, and `kn-IN` with strict `silentMode` audio suppression and text alternatives.
  - `rescueRealtimeAdapter.ts`: `createSupabaseRescueRealtimeAdapter` and `defaultRescueRealtimeAdapter` delegating to `supabaseEmergencyService.subscribeToSessionRealtime` when Supabase is configured, or reporting `'disconnected'` when unconfigured.

---

## 4. Backend & Coordination Architecture

SAATHI 30 uses **Supabase (PostgreSQL + Auth + Realtime + RPCs)** as its backend, with an in-memory coordination fallback and a local multi-tab simulator:

- **Supabase Client (`src/lib/supabaseClient.ts`):** Reads public `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`, rejects any `service_role` JWT in client config, and returns `null` cleanly when unconfigured (`backendMode = 'local'`).
- **Supabase Data & Realtime Service (`src/services/supabaseEmergencyService.ts`):**
  - Typed queries/mutations against all 6 PostgreSQL tables (`users`, `trusted_contacts`, `emergency_sessions`, `emergency_participants`, `rescue_tasks`, `emergency_events`).
  - Atomic task coordination via PostgreSQL RPCs (`accept_rescue_task` with `SELECT ... FOR UPDATE` row lock, and `transition_rescue_task`).
  - Live `postgres_changes` subscriptions (`subscribeToSessionRealtime`) and `reconnectSession` resynchronization.
- **In-Memory Rescue Relay Service (`src/services/rescueRelayService.ts`):** Serialized per-room transaction queue (`OFFERED -> ACCEPTED -> IN_PROGRESS -> COMPLETED`, `CANCELLED`, `EXPIRED`) with server-authoritative RBAC and `idempotencyKey` deduplication for local/test execution.
- **Local Rescue Simulator Engine (`src/services/rescueSimulatorEngine.ts`):** 3-role (`victim`, `family`, `helper`) demonstration engine synchronized across browser tabs via `BroadcastChannel('saathi30.simulator.v1')` and `localStorage`.

---

## 5. End-to-End SOS & Realtime Data Flow

```mermaid
sequenceDiagram
    participant V as Victim Client (HomeHub / EmergencyDashboard)
    participant Ctx as EmergencyContext & State Machine
    participant Supa as Supabase (Postgres + RPC + Realtime)
    participant H as Helper / Family Clients

    V->>Ctx: 1. Trigger SOS (3s countdown / Send Alert Now)
    Ctx->>Ctx: 2. Lock activeIncident & check duplicate session
    alt Supabase Configured & Online
        Ctx->>Supa: 3a. createEmergencySession() -> remoteSessionId
        Ctx->>Supa: 4a. subscribeToSessionRealtime(remoteSessionId)
        Supa-->>H: 5a. postgres_changes push (session, participants, tasks, events)
        H->>Supa: 6a. accept_rescue_task() (FOR UPDATE row lock)
        Supa-->>Ctx: 7a. Realtime participant update -> Rescue Orbit updates
    else Offline or Local Mode
        Ctx->>V: 3b. Show Offline / Local Mode + 112 & SMS fallback (prepared -> handed_off)
    end
```

---

## 6. Database Schema (`supabase/migrations/`)

Defined in `supabase/migrations/202612030001_initial_schema.sql` and `supabase/migrations/202612030002_rls_and_atomic_rpcs.sql`:

```mermaid
erDiagram
    USERS ||--o{ TRUSTED_CONTACTS : owns
    USERS ||--o{ EMERGENCY_SESSIONS : triggers
    EMERGENCY_SESSIONS ||--o{ EMERGENCY_PARTICIPANTS : includes
    EMERGENCY_SESSIONS ||--o{ RESCUE_TASKS : coordinates
    EMERGENCY_SESSIONS ||--o{ EMERGENCY_EVENTS : logs

    USERS {
        uuid id PK
        text display_name
        text phone
        text preferred_language
        boolean helper_available
    }
    TRUSTED_CONTACTS {
        uuid id PK
        uuid owner_id FK
        text name
        text phone
        text relationship
        int priority_order
        text status
    }
    EMERGENCY_SESSIONS {
        uuid id PK
        uuid victim_id FK
        text status "countdown | active | resolved_safe"
        text emergency_type
        smallint current_orbit "1 | 2 | 3"
        float latitude
        float longitude
        float accuracy_meters
        text location_confidence
        int version
    }
    EMERGENCY_PARTICIPANTS {
        uuid id PK
        uuid session_id FK
        uuid user_id FK
        text role "victim | family | trusted_contact | helper"
        text status
        smallint orbit_tier
        boolean verified
        boolean active
    }
    RESCUE_TASKS {
        uuid id PK
        uuid session_id FK
        text title
        text status "OFFERED | ACCEPTED | IN_PROGRESS | COMPLETED | CANCELLED | EXPIRED"
        uuid created_by_user_id FK
        uuid assigned_to_user_id FK
        text idempotency_key
        int version
    }
    EMERGENCY_EVENTS {
        uuid id PK
        uuid session_id FK
        int room_version
        text event_type
        uuid actor_user_id FK
        text actor_role
        text summary
        uuid task_id FK
    }
```

---

## 7. Security & Privacy Boundaries

- **Row Level Security (RLS):** Enabled on all 6 tables. Helper functions `is_session_participant(p_session_id)` and `get_session_role(p_session_id)` use `auth.uid()` (`SECURITY DEFINER`) so client-supplied roles are never trusted.
- **Role-Escalation Prevention:** `trg_prevent_participant_role_escalation` (`BEFORE UPDATE` on `emergency_participants`) prevents non-victims from modifying `role`, `verified`, `user_id`, or `session_id`.
- **Single Active Session Constraint:** Partial unique index `idx_one_active_session_per_victim` prevents duplicate active/countdown sessions per victim at the database level.
- **Client Key Guard:** `readSupabaseConfig()` rejects any `service_role` JWT in `VITE_SUPABASE_ANON_KEY`.
- **XSS & PII Hygiene:** Zero `dangerouslySetInnerHTML`, zero `console.*` logging of PII, and explicit Passport lock/authorization controls.

---

## 8. Testing Strategy

- **Unit, Component, Service & E2E Tests:** Co-located `*.test.ts` / `*.test.tsx` files executed with Vitest (`jsdom`) and React Testing Library (`17` test files, `58` tests).
- **CI Quality Gates (`.github/workflows/ci.yml`):** Enforces `npm run lint`, `npm run format:check`, `npm run typecheck`, `npm run test:run`, `npm run build`, and `npm audit --omit=dev`.
