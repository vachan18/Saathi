-- SAATHI 30 — SEC-02: Emergency Event Integrity & Server-Derived Audit Trail

-- 1. Remove direct client INSERT capability on emergency_events
DROP POLICY IF EXISTS emergency_events_insert_members ON public.emergency_events;

REVOKE INSERT, UPDATE, DELETE ON public.emergency_events FROM anon, authenticated;

-- 2. Enforce strict allowlists for actor_role and event_type
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'chk_emergency_events_actor_role'
      AND conrelid = 'public.emergency_events'::regclass
  ) THEN
    ALTER TABLE public.emergency_events
      ADD CONSTRAINT chk_emergency_events_actor_role
      CHECK (actor_role IN ('victim', 'family', 'trusted_contact', 'helper', 'system'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'chk_emergency_events_event_type'
      AND conrelid = 'public.emergency_events'::regclass
  ) THEN
    ALTER TABLE public.emergency_events
      ADD CONSTRAINT chk_emergency_events_event_type
      CHECK (event_type IN (
        'SOS_TRIGGERED',
        'SOS_ACTIVATED',
        'SOS_RESOLVED_SAFE',
        'TASK_OFFERED',
        'TASK_ACCEPTED',
        'TASK_IN_PROGRESS',
        'TASK_COMPLETED',
        'TASK_CANCELLED',
        'PASSPORT_ACCESSED',
        'SILENT_RESCUE_NOTE'
      ));
  END IF;
END $$;

-- 3. Trusted server-side trigger for emergency_sessions lifecycle events
CREATE OR REPLACE FUNCTION public.log_emergency_session_event()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_event_type text;
  v_summary text;
BEGIN
  IF TG_OP = 'INSERT' THEN
    v_event_type := CASE WHEN NEW.status = 'countdown' THEN 'SOS_TRIGGERED' ELSE 'SOS_ACTIVATED' END;
    v_summary := CASE WHEN NEW.status = 'countdown' THEN 'SOS countdown started' ELSE 'SOS emergency activated' END;
  ELSIF TG_OP = 'UPDATE' AND NEW.status IS DISTINCT FROM OLD.status THEN
    IF NEW.status = 'active' THEN
      v_event_type := 'SOS_ACTIVATED';
      v_summary := 'SOS emergency activated';
    ELSIF NEW.status = 'resolved_safe' THEN
      v_event_type := 'SOS_RESOLVED_SAFE';
      v_summary := 'Victim marked safe';
    ELSE
      RETURN NEW;
    END IF;
  ELSE
    RETURN NEW;
  END IF;

  INSERT INTO public.emergency_events (
    session_id,
    room_version,
    event_type,
    actor_user_id,
    actor_role,
    summary
  ) VALUES (
    NEW.id,
    NEW.version,
    v_event_type,
    NEW.victim_id,
    'victim',
    v_summary
  );

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_emergency_sessions_audit ON public.emergency_sessions;
CREATE TRIGGER trg_emergency_sessions_audit
  AFTER INSERT OR UPDATE OF status ON public.emergency_sessions
  FOR EACH ROW EXECUTE FUNCTION public.log_emergency_session_event();

-- 4. Trusted server-side trigger for rescue_tasks creation events
CREATE OR REPLACE FUNCTION public.log_rescue_task_created_event()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_role text;
  v_session_version integer;
BEGIN
  SELECT COALESCE(
    (
      SELECT ep.role
      FROM public.emergency_participants ep
      WHERE ep.session_id = NEW.session_id
        AND ep.user_id = NEW.created_by_user_id
        AND ep.active = true
      LIMIT 1
    ),
    (
      SELECT 'victim'
      FROM public.emergency_sessions s
      WHERE s.id = NEW.session_id
        AND s.victim_id = NEW.created_by_user_id
      LIMIT 1
    ),
    'helper'
  ) INTO v_role;

  UPDATE public.emergency_sessions
  SET version = version + 1
  WHERE id = NEW.session_id
  RETURNING version INTO v_session_version;

  INSERT INTO public.emergency_events (
    session_id,
    room_version,
    event_type,
    actor_user_id,
    actor_role,
    summary,
    task_id
  ) VALUES (
    NEW.session_id,
    COALESCE(v_session_version, 1),
    'TASK_OFFERED',
    NEW.created_by_user_id,
    v_role,
    'Task offered: ' || NEW.title,
    NEW.id
  );

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_rescue_tasks_audit ON public.rescue_tasks;
CREATE TRIGGER trg_rescue_tasks_audit
  AFTER INSERT ON public.rescue_tasks
  FOR EACH ROW EXECUTE FUNCTION public.log_rescue_task_created_event();

-- 5. Validated, server-attributed RPC for participant silent rescue check-in notes
CREATE OR REPLACE FUNCTION public.log_emergency_note(
  p_session_id uuid,
  p_note text
)
RETURNS public.emergency_events
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_role text;
  v_session_status text;
  v_session_version integer;
  v_clean_note text;
  v_event public.emergency_events;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'UNAUTHORIZED: Authentication required' USING ERRCODE = '42501';
  END IF;

  v_clean_note := left(trim(regexp_replace(coalesce(p_note, ''), '[[:cntrl:]]', '', 'g')), 160);
  IF char_length(v_clean_note) = 0 THEN
    RAISE EXCEPTION 'VALIDATION_ERROR: Note must not be empty' USING ERRCODE = 'P0001';
  END IF;

  SELECT status INTO v_session_status
  FROM public.emergency_sessions
  WHERE id = p_session_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'NOT_FOUND: Emergency session does not exist' USING ERRCODE = 'P0002';
  END IF;

  IF v_session_status NOT IN ('countdown', 'active') THEN
    RAISE EXCEPTION 'INVALID_TRANSITION: Cannot log notes on a resolved emergency session' USING ERRCODE = 'P0001';
  END IF;

  v_role := public.get_session_role(p_session_id);
  IF v_role IS NULL THEN
    RAISE EXCEPTION 'FORBIDDEN: Caller is not an active session participant' USING ERRCODE = '42501';
  END IF;

  UPDATE public.emergency_sessions
  SET version = version + 1
  WHERE id = p_session_id
  RETURNING version INTO v_session_version;

  INSERT INTO public.emergency_events (
    session_id,
    room_version,
    event_type,
    actor_user_id,
    actor_role,
    summary
  ) VALUES (
    p_session_id,
    v_session_version,
    'SILENT_RESCUE_NOTE',
    auth.uid(),
    v_role,
    'Text Check-In: ' || v_clean_note
  )
  RETURNING * INTO v_event;

  RETURN v_event;
END;
$$;
