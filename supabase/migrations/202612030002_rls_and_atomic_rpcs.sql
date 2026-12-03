-- SAATHI 30 — Phase 05 Row Level Security, Authorization Policies & Atomic RPCs

-- Enable Row Level Security on all 6 domain tables
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trusted_contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.emergency_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.emergency_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rescue_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.emergency_events ENABLE ROW LEVEL SECURITY;

-- Authoritative membership & role lookup helpers (never trust client-supplied roles)
CREATE OR REPLACE FUNCTION public.is_session_participant(p_session_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.emergency_sessions s
    WHERE s.id = p_session_id
      AND s.victim_id = auth.uid()
  )
  OR EXISTS (
    SELECT 1
    FROM public.emergency_participants ep
    WHERE ep.session_id = p_session_id
      AND ep.user_id = auth.uid()
      AND ep.active = true
  );
$$;

CREATE OR REPLACE FUNCTION public.get_session_role(p_session_id uuid)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(
    (
      SELECT ep.role
      FROM public.emergency_participants ep
      WHERE ep.session_id = p_session_id
        AND ep.user_id = auth.uid()
        AND ep.active = true
      LIMIT 1
    ),
    (
      SELECT 'victim'
      FROM public.emergency_sessions s
      WHERE s.id = p_session_id
        AND s.victim_id = auth.uid()
      LIMIT 1
    )
  );
$$;

-- 1. users policies
CREATE POLICY users_select_own ON public.users
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY users_insert_own ON public.users
  FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY users_update_own ON public.users
  FOR UPDATE USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- 2. trusted_contacts policies (strictly owner-scoped)
CREATE POLICY trusted_contacts_owner_all ON public.trusted_contacts
  FOR ALL
  USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);

-- 3. emergency_sessions policies
CREATE POLICY emergency_sessions_select_participants ON public.emergency_sessions
  FOR SELECT USING (public.is_session_participant(id));

CREATE POLICY emergency_sessions_insert_victim ON public.emergency_sessions
  FOR INSERT WITH CHECK (auth.uid() = victim_id);

CREATE POLICY emergency_sessions_update_victim ON public.emergency_sessions
  FOR UPDATE
  USING (auth.uid() = victim_id)
  WITH CHECK (auth.uid() = victim_id);

-- 4. emergency_participants policies
CREATE POLICY emergency_participants_select_members ON public.emergency_participants
  FOR SELECT USING (public.is_session_participant(session_id));

CREATE POLICY emergency_participants_insert_authorized ON public.emergency_participants
  FOR INSERT
  WITH CHECK (
    public.get_session_role(session_id) IN ('victim', 'family', 'trusted_contact')
  );

CREATE POLICY emergency_participants_update_self_or_victim ON public.emergency_participants
  FOR UPDATE
  USING (
    auth.uid() = user_id
    OR public.get_session_role(session_id) = 'victim'
  )
  WITH CHECK (
    auth.uid() = user_id
    OR public.get_session_role(session_id) = 'victim'
  );

-- Prevent non-victims from escalating their own role, user_id, or session_id on self-update
CREATE OR REPLACE FUNCTION public.prevent_participant_role_escalation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.session_id IS DISTINCT FROM OLD.session_id
     OR NEW.user_id IS DISTINCT FROM OLD.user_id THEN
    RAISE EXCEPTION 'FORBIDDEN: Participant session_id and user_id are immutable'
      USING ERRCODE = '42501';
  END IF;

  IF (NEW.role IS DISTINCT FROM OLD.role OR NEW.verified IS DISTINCT FROM OLD.verified)
     AND public.get_session_role(OLD.session_id) <> 'victim' THEN
    RAISE EXCEPTION 'FORBIDDEN: Only the session victim can change participant role or verification'
      USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_prevent_participant_role_escalation
  BEFORE UPDATE ON public.emergency_participants
  FOR EACH ROW EXECUTE FUNCTION public.prevent_participant_role_escalation();

-- 5. rescue_tasks policies
CREATE POLICY rescue_tasks_select_members ON public.rescue_tasks
  FOR SELECT USING (public.is_session_participant(session_id));

CREATE POLICY rescue_tasks_insert_organizers ON public.rescue_tasks
  FOR INSERT
  WITH CHECK (
    auth.uid() = created_by_user_id
    AND public.get_session_role(session_id) IN ('victim', 'family', 'trusted_contact')
  );

-- Direct client updates restricted; state transitions run through atomic RPCs below
CREATE POLICY rescue_tasks_update_organizer_cancel ON public.rescue_tasks
  FOR UPDATE
  USING (
    auth.uid() = created_by_user_id
    OR public.get_session_role(session_id) = 'victim'
  )
  WITH CHECK (
    status IN ('CANCELLED')
  );

-- 6. emergency_events policies (append-only audit trail for session participants)
CREATE POLICY emergency_events_select_members ON public.emergency_events
  FOR SELECT USING (public.is_session_participant(session_id));

CREATE POLICY emergency_events_insert_members ON public.emergency_events
  FOR INSERT
  WITH CHECK (
    public.is_session_participant(session_id)
    AND (actor_user_id IS NULL OR actor_user_id = auth.uid())
  );

-- Atomic RPC: Accept rescue task with row-level lock (prevents concurrent double-assignment)
CREATE OR REPLACE FUNCTION public.accept_rescue_task(
  p_task_id uuid,
  p_idempotency_key text DEFAULT NULL
)
RETURNS public.rescue_tasks
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_task public.rescue_tasks;
  v_role text;
  v_session_version integer;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'UNAUTHORIZED: Authentication required' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_task
  FROM public.rescue_tasks
  WHERE id = p_task_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'NOT_FOUND: Rescue task does not exist' USING ERRCODE = 'P0002';
  END IF;

  v_role := public.get_session_role(v_task.session_id);
  IF v_role IS NULL OR v_role NOT IN ('helper', 'family', 'trusted_contact') THEN
    RAISE EXCEPTION 'FORBIDDEN: Role is not permitted to accept tasks' USING ERRCODE = '42501';
  END IF;

  -- Idempotent retry by the same assigned responder
  IF v_task.status = 'ACCEPTED' AND v_task.assigned_to_user_id = auth.uid() THEN
    RETURN v_task;
  END IF;

  IF v_task.expires_at IS NOT NULL AND now() > v_task.expires_at AND v_task.status = 'OFFERED' THEN
    RAISE EXCEPTION 'INVALID_TRANSITION: Task has expired' USING ERRCODE = 'P0001';
  END IF;

  IF v_task.status <> 'OFFERED' OR v_task.assigned_to_user_id IS NOT NULL THEN
    RAISE EXCEPTION 'CONFLICT: Task has already been accepted by another responder' USING ERRCODE = '23505';
  END IF;

  UPDATE public.rescue_tasks
  SET
    status = 'ACCEPTED',
    assigned_to_user_id = auth.uid(),
    version = version + 1,
    idempotency_key = COALESCE(p_idempotency_key, idempotency_key)
  WHERE id = p_task_id
  RETURNING * INTO v_task;

  UPDATE public.emergency_sessions
  SET version = version + 1
  WHERE id = v_task.session_id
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
    v_task.session_id,
    v_session_version,
    'TASK_ACCEPTED',
    auth.uid(),
    v_role,
    'Task accepted: ' || v_task.title,
    v_task.id
  );

  RETURN v_task;
END;
$$;

-- Atomic RPC: Transition task status (IN_PROGRESS, COMPLETED, CANCELLED)
CREATE OR REPLACE FUNCTION public.transition_rescue_task(
  p_task_id uuid,
  p_next_status text,
  p_note text DEFAULT NULL
)
RETURNS public.rescue_tasks
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_task public.rescue_tasks;
  v_role text;
  v_session_version integer;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'UNAUTHORIZED: Authentication required' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_task
  FROM public.rescue_tasks
  WHERE id = p_task_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'NOT_FOUND: Rescue task does not exist' USING ERRCODE = 'P0002';
  END IF;

  v_role := public.get_session_role(v_task.session_id);
  IF v_role IS NULL THEN
    RAISE EXCEPTION 'FORBIDDEN: Caller is not a session participant' USING ERRCODE = '42501';
  END IF;

  IF p_next_status = 'IN_PROGRESS' THEN
    IF v_task.assigned_to_user_id <> auth.uid() THEN
      RAISE EXCEPTION 'FORBIDDEN: Only the assigned responder can start progress' USING ERRCODE = '42501';
    END IF;
    IF v_task.status <> 'ACCEPTED' THEN
      RAISE EXCEPTION 'INVALID_TRANSITION: Must be ACCEPTED before IN_PROGRESS' USING ERRCODE = 'P0001';
    END IF;
  ELSIF p_next_status = 'COMPLETED' THEN
    IF v_task.assigned_to_user_id <> auth.uid() AND v_role <> 'victim' THEN
      RAISE EXCEPTION 'FORBIDDEN: Only assigned responder or victim can complete task' USING ERRCODE = '42501';
    END IF;
    IF v_task.status <> 'IN_PROGRESS' THEN
      RAISE EXCEPTION 'INVALID_TRANSITION: Must be IN_PROGRESS before COMPLETED' USING ERRCODE = 'P0001';
    END IF;
  ELSIF p_next_status = 'CANCELLED' THEN
    IF v_task.created_by_user_id <> auth.uid() AND v_role <> 'victim' THEN
      RAISE EXCEPTION 'FORBIDDEN: Only creator or victim can cancel task' USING ERRCODE = '42501';
    END IF;
    IF v_task.status NOT IN ('OFFERED', 'ACCEPTED', 'IN_PROGRESS') THEN
      RAISE EXCEPTION 'INVALID_TRANSITION: Terminal task cannot be cancelled' USING ERRCODE = 'P0001';
    END IF;
  ELSE
    RAISE EXCEPTION 'INVALID_TRANSITION: Unsupported target status' USING ERRCODE = 'P0001';
  END IF;

  UPDATE public.rescue_tasks
  SET
    status = p_next_status,
    progress_note = COALESCE(p_note, progress_note),
    completed_at = CASE WHEN p_next_status = 'COMPLETED' THEN now() ELSE completed_at END,
    version = version + 1
  WHERE id = p_task_id
  RETURNING * INTO v_task;

  UPDATE public.emergency_sessions
  SET version = version + 1
  WHERE id = v_task.session_id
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
    v_task.session_id,
    v_session_version,
    'TASK_' || p_next_status,
    auth.uid(),
    v_role,
    'Task ' || p_next_status || ': ' || v_task.title,
    v_task.id
  );

  RETURN v_task;
END;
$$;

-- Enable Supabase Realtime replication for live emergency coordination
ALTER PUBLICATION supabase_realtime ADD TABLE
  public.emergency_sessions,
  public.emergency_participants,
  public.rescue_tasks,
  public.emergency_events;
