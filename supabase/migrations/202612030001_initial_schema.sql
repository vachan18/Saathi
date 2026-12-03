-- SAATHI 30 — Phase 05 Initial PostgreSQL Schema
-- Entities: users, trusted_contacts, emergency_sessions,
--           emergency_participants, rescue_tasks, emergency_events

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Shared updated_at trigger function
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- 1. users
CREATE TABLE IF NOT EXISTS public.users (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL CHECK (char_length(trim(display_name)) >= 2),
  phone text,
  preferred_language text NOT NULL DEFAULT 'en'
    CHECK (preferred_language IN ('en', 'hi', 'kn', 'ta', 'bn', 'mr')),
  helper_available boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_users_updated_at
  BEFORE UPDATE ON public.users
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 2. trusted_contacts
CREATE TABLE IF NOT EXISTS public.trusted_contacts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  contact_user_id uuid REFERENCES public.users(id) ON DELETE SET NULL,
  name text NOT NULL CHECK (char_length(trim(name)) >= 2),
  phone text NOT NULL
    CHECK (char_length(regexp_replace(phone, '\D', '', 'g')) BETWEEN 7 AND 15),
  relationship text NOT NULL DEFAULT 'Family',
  priority_order integer NOT NULL CHECK (priority_order BETWEEN 1 AND 10),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'verified')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (owner_id, phone)
);

CREATE INDEX IF NOT EXISTS idx_trusted_contacts_owner_priority
  ON public.trusted_contacts (owner_id, priority_order);

CREATE TRIGGER trg_trusted_contacts_updated_at
  BEFORE UPDATE ON public.trusted_contacts
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 3. emergency_sessions
CREATE TABLE IF NOT EXISTS public.emergency_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  victim_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  client_session_key text NOT NULL,
  status text NOT NULL DEFAULT 'active'
    CHECK (status IN ('countdown', 'active', 'resolved_safe')),
  emergency_type text NOT NULL DEFAULT 'medical'
    CHECK (emergency_type IN ('medical', 'safety', 'accident', 'fire', 'natural_disaster', 'other')),
  bystander_mode boolean NOT NULL DEFAULT false,
  silent_mode boolean NOT NULL DEFAULT false,
  current_orbit smallint NOT NULL DEFAULT 1 CHECK (current_orbit IN (1, 2, 3)),
  latitude double precision,
  longitude double precision,
  accuracy_meters double precision CHECK (accuracy_meters IS NULL OR accuracy_meters >= 0),
  location_confidence text NOT NULL DEFAULT 'unavailable'
    CHECK (location_confidence IN ('high', 'medium', 'low', 'unavailable')),
  location_updated_at timestamptz,
  manual_landmark text,
  version integer NOT NULL DEFAULT 1 CHECK (version >= 1),
  triggered_at timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Enforce at most one active/countdown emergency session per victim at DB level
CREATE UNIQUE INDEX IF NOT EXISTS idx_one_active_session_per_victim
  ON public.emergency_sessions (victim_id)
  WHERE status IN ('countdown', 'active');

CREATE INDEX IF NOT EXISTS idx_emergency_sessions_victim_status
  ON public.emergency_sessions (victim_id, status);

CREATE TRIGGER trg_emergency_sessions_updated_at
  BEFORE UPDATE ON public.emergency_sessions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 4. emergency_participants
CREATE TABLE IF NOT EXISTS public.emergency_participants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES public.emergency_sessions(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  display_name text NOT NULL CHECK (char_length(trim(display_name)) >= 2),
  role text NOT NULL
    CHECK (role IN ('victim', 'family', 'trusted_contact', 'helper')),
  status text NOT NULL DEFAULT 'notified'
    CHECK (status IN (
      'pending',
      'notified',
      'accepted',
      'en_route',
      'arrived',
      'completed',
      'inactive',
      'failed',
      'queued_offline'
    )),
  orbit_tier smallint NOT NULL DEFAULT 1 CHECK (orbit_tier IN (1, 2, 3)),
  distance_meters integer CHECK (distance_meters IS NULL OR distance_meters >= 0),
  eta_seconds integer CHECK (eta_seconds IS NULL OR eta_seconds >= 0),
  verified boolean NOT NULL DEFAULT false,
  active boolean NOT NULL DEFAULT true,
  joined_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (session_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_emergency_participants_session_user
  ON public.emergency_participants (session_id, user_id);

CREATE TRIGGER trg_emergency_participants_updated_at
  BEFORE UPDATE ON public.emergency_participants
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 5. rescue_tasks
CREATE TABLE IF NOT EXISTS public.rescue_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES public.emergency_sessions(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(trim(title)) >= 3),
  description text NOT NULL DEFAULT '',
  category text NOT NULL DEFAULT 'other'
    CHECK (category IN ('medical_aid', 'transport', 'shelter', 'family_comms', 'emergency_services', 'other')),
  priority text NOT NULL DEFAULT 'high'
    CHECK (priority IN ('critical', 'high', 'normal')),
  status text NOT NULL DEFAULT 'OFFERED'
    CHECK (status IN ('OFFERED', 'ACCEPTED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'EXPIRED')),
  created_by_user_id uuid NOT NULL REFERENCES public.users(id),
  assigned_to_user_id uuid REFERENCES public.users(id),
  idempotency_key text,
  version integer NOT NULL DEFAULT 1 CHECK (version >= 1),
  progress_note text,
  expires_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (session_id, created_by_user_id, idempotency_key)
);

CREATE INDEX IF NOT EXISTS idx_rescue_tasks_session_status
  ON public.rescue_tasks (session_id, status);

CREATE TRIGGER trg_rescue_tasks_updated_at
  BEFORE UPDATE ON public.rescue_tasks
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 6. emergency_events
CREATE TABLE IF NOT EXISTS public.emergency_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES public.emergency_sessions(id) ON DELETE CASCADE,
  room_version integer NOT NULL DEFAULT 1 CHECK (room_version >= 1),
  event_type text NOT NULL,
  actor_user_id uuid REFERENCES public.users(id) ON DELETE SET NULL,
  actor_role text NOT NULL,
  summary text NOT NULL,
  task_id uuid REFERENCES public.rescue_tasks(id) ON DELETE SET NULL,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_emergency_events_session_created
  ON public.emergency_events (session_id, created_at);
