-- SAATHI 30 — SEC-01: Authenticated Emergency Passport Persistence, RLS & Revocation

CREATE TABLE IF NOT EXISTS public.emergency_passports (
  user_id uuid PRIMARY KEY REFERENCES public.users(id) ON DELETE CASCADE,
  full_name text NOT NULL CHECK (char_length(trim(full_name)) >= 1 AND char_length(full_name) <= 60),
  blood_group text NOT NULL DEFAULT ''
    CHECK (blood_group IN ('', 'O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-')),
  emergency_contact_name text NOT NULL DEFAULT '' CHECK (char_length(emergency_contact_name) <= 60),
  emergency_contact_phone text NOT NULL DEFAULT '' CHECK (char_length(emergency_contact_phone) <= 20),
  allergies text NOT NULL DEFAULT '' CHECK (char_length(allergies) <= 140),
  medical_info text NOT NULL DEFAULT '' CHECK (char_length(medical_info) <= 240),
  preferred_language text NOT NULL DEFAULT 'en'
    CHECK (preferred_language IN ('en', 'hi', 'kn', 'ta', 'bn', 'mr')),
  share_during_sos boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_emergency_passports_updated_at
  BEFORE UPDATE ON public.emergency_passports
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.emergency_passports ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.emergency_passports FROM anon;

-- Strict owner-only access: no direct cross-user or responder SELECT/INSERT/UPDATE/DELETE
CREATE POLICY emergency_passports_select_own ON public.emergency_passports
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY emergency_passports_insert_own ON public.emergency_passports
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY emergency_passports_update_own ON public.emergency_passports
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY emergency_passports_delete_own ON public.emergency_passports
  FOR DELETE USING (auth.uid() = user_id);

-- Controlled, audited responder read access during an active SOS session only
CREATE OR REPLACE FUNCTION public.get_responder_emergency_passport(
  p_session_id uuid
)
RETURNS TABLE (
  full_name text,
  blood_group text,
  emergency_contact_name text,
  emergency_contact_phone text,
  allergies text,
  medical_info text,
  preferred_language text,
  updated_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_session record;
  v_participant record;
  v_passport public.emergency_passports;
  v_actor_role text;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'UNAUTHORIZED: Authentication required' USING ERRCODE = '42501';
  END IF;

  SELECT s.id, s.victim_id, s.status, s.version
  INTO v_session
  FROM public.emergency_sessions s
  WHERE s.id = p_session_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'NOT_FOUND: Emergency session does not exist' USING ERRCODE = 'P0002';
  END IF;

  IF v_session.status <> 'active' AND v_session.victim_id <> auth.uid() THEN
    RAISE EXCEPTION 'FORBIDDEN: Emergency passport is only accessible during an active SOS session'
      USING ERRCODE = '42501';
  END IF;

  IF v_session.victim_id = auth.uid() THEN
    v_actor_role := 'victim';
  ELSE
    SELECT ep.role, ep.status
    INTO v_participant
    FROM public.emergency_participants ep
    WHERE ep.session_id = p_session_id
      AND ep.user_id = auth.uid()
      AND ep.active = true;

    IF NOT FOUND OR (
      v_participant.role NOT IN ('family', 'trusted_contact')
      AND NOT (
        v_participant.role = 'helper'
        AND v_participant.status IN ('accepted', 'en_route', 'arrived')
      )
    ) THEN
      RAISE EXCEPTION 'FORBIDDEN: Only active accepted responders can access emergency passport'
        USING ERRCODE = '42501';
    END IF;

    v_actor_role := v_participant.role;
  END IF;

  SELECT *
  INTO v_passport
  FROM public.emergency_passports ep
  WHERE ep.user_id = v_session.victim_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'NOT_FOUND: No emergency passport saved for this user' USING ERRCODE = 'P0002';
  END IF;

  IF NOT v_passport.share_during_sos AND v_session.victim_id <> auth.uid() THEN
    RAISE EXCEPTION 'FORBIDDEN: Victim has revoked SOS medical passport sharing'
      USING ERRCODE = '42501';
  END IF;

  INSERT INTO public.emergency_events (
    session_id,
    room_version,
    event_type,
    actor_user_id,
    actor_role,
    summary
  ) VALUES (
    p_session_id,
    v_session.version,
    'PASSPORT_ACCESSED',
    auth.uid(),
    v_actor_role,
    'Emergency medical passport accessed by authorized participant'
  );

  RETURN QUERY
  SELECT
    v_passport.full_name,
    v_passport.blood_group,
    v_passport.emergency_contact_name,
    v_passport.emergency_contact_phone,
    v_passport.allergies,
    v_passport.medical_info,
    v_passport.preferred_language,
    v_passport.updated_at;
END;
$$;

-- Explicit server-side sharing revocation for the authenticated owner
CREATE OR REPLACE FUNCTION public.revoke_emergency_passport_sharing()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'UNAUTHORIZED: Authentication required' USING ERRCODE = '42501';
  END IF;

  UPDATE public.emergency_passports
  SET share_during_sos = false
  WHERE user_id = auth.uid();

  RETURN FOUND;
END;
$$;
