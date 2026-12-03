-- SAATHI 30 — Phase 09.1-09.3: Function Privilege Hardening (SEC-02)
-- & Concurrency-Safe Responder Passport Access (SEC-03)

-- 1. SEC-02: Explicitly revoke default PUBLIC / anon execution on all functions
--    and grant EXECUTE only to authenticated where client/RLS invocation is required.

-- Internal trigger functions: revoke from PUBLIC, anon, AND authenticated
REVOKE ALL ON FUNCTION public.set_updated_at() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.prevent_participant_role_escalation() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.log_emergency_session_event() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.log_rescue_task_created_event() FROM PUBLIC, anon, authenticated;

-- RLS membership/role helpers & client-callable RPCs: revoke PUBLIC & anon, grant authenticated only
REVOKE ALL ON FUNCTION public.is_session_participant(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_session_participant(uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.get_session_role(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_session_role(uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.accept_rescue_task(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.accept_rescue_task(uuid, text) TO authenticated;

REVOKE ALL ON FUNCTION public.transition_rescue_task(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.transition_rescue_task(uuid, text, text) TO authenticated;

REVOKE ALL ON FUNCTION public.get_responder_emergency_passport(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_responder_emergency_passport(uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.revoke_emergency_passport_sharing() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.revoke_emergency_passport_sharing() TO authenticated;

REVOKE ALL ON FUNCTION public.log_emergency_note(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.log_emergency_note(uuid, text) TO authenticated;

-- 2. SEC-03: Serialize responder passport reads with row-level FOR SHARE locks
--    to prevent race conditions during simultaneous sharing revocation,
--    emergency resolution, or participant removal.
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

  -- Lock session row FOR SHARE so concurrent resolution to resolved_safe serializes cleanly
  SELECT s.id, s.victim_id, s.status, s.version
  INTO v_session
  FROM public.emergency_sessions s
  WHERE s.id = p_session_id
  FOR SHARE;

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
    -- Lock participant row FOR SHARE so concurrent removal/deactivation serializes cleanly
    SELECT ep.role, ep.status
    INTO v_participant
    FROM public.emergency_participants ep
    WHERE ep.session_id = p_session_id
      AND ep.user_id = auth.uid()
      AND ep.active = true
    FOR SHARE;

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

  -- Lock passport row FOR SHARE so simultaneous revoke_emergency_passport_sharing() serializes cleanly
  SELECT *
  INTO v_passport
  FROM public.emergency_passports ep
  WHERE ep.user_id = v_session.victim_id
  FOR SHARE;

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

REVOKE ALL ON FUNCTION public.get_responder_emergency_passport(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_responder_emergency_passport(uuid) TO authenticated;
