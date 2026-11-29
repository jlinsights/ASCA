-- Forward-only expansion. Keep legacy Clerk claims unchanged; all NEW claims
-- reference native auth.users UUIDs. A separate verified backfill is required
-- if another environment still has legacy claims. No email-derived admin role.
BEGIN;
ALTER TABLE public.account_profiles DROP CONSTRAINT account_profiles_role;
ALTER TABLE public.account_profiles ADD CONSTRAINT account_profiles_role
  CHECK (role IN ('member', 'admin', 'super_admin'));
ALTER TABLE public.account_profiles ADD COLUMN auto_link_disabled boolean NOT NULL DEFAULT false;

CREATE FUNCTION public.is_super_user()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT EXISTS (SELECT 1 FROM public.account_profiles p JOIN auth.users u ON u.id = p.id
    WHERE p.id = (SELECT auth.uid()) AND p.role = 'super_admin' AND p.disabled_at IS NULL
      AND u.email_confirmed_at IS NOT NULL AND (SELECT auth.jwt()->>'aal') = 'aal2'
      AND (SELECT auth.jwt()->>'is_anonymous') IS DISTINCT FROM 'true');
$$;
REVOKE ALL ON FUNCTION public.is_super_user() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_super_user() TO authenticated;

CREATE OR REPLACE FUNCTION public.get_my_artist_ids()
RETURNS TABLE (artist_id uuid) LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT a.id FROM public.artists a JOIN public.account_profiles p ON p.id = (SELECT auth.uid())
    JOIN auth.users u ON u.id = p.id
  WHERE a.claimed_by_user_id = p.id::text AND p.disabled_at IS NULL
    AND u.email_confirmed_at IS NOT NULL AND (SELECT auth.jwt()->>'email') IS NOT NULL
    AND (SELECT auth.jwt()->>'is_anonymous') IS DISTINCT FROM 'true';
$$;

-- No caller-supplied email. The auth service's verified current address is the
-- only identity source. Matching is full-address, case-insensitive, trim only.
CREATE FUNCTION public.ensure_my_artist_link()
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE account public.account_profiles; address text; candidate uuid; matches bigint;
BEGIN
  SELECT * INTO account FROM public.account_profiles WHERE id = (SELECT auth.uid()) FOR UPDATE;
  IF NOT FOUND OR account.disabled_at IS NOT NULL OR account.auto_link_disabled
    OR (SELECT auth.jwt()->>'is_anonymous') = 'true' THEN RETURN false; END IF;
  SELECT lower(btrim(email)) INTO address FROM auth.users
    WHERE id = account.id AND email_confirmed_at IS NOT NULL;
  IF address IS NULL OR address = '' THEN RETURN false; END IF;
  IF EXISTS (SELECT 1 FROM public.artists WHERE claimed_by_user_id = account.id::text)
    THEN RETURN true; END IF;
  SELECT count(*), (array_agg(artist_id))[1] INTO matches, candidate
    FROM public.artist_contacts WHERE lower(btrim(email)) = address;
  IF matches <> 1 THEN RETURN false; END IF;
  UPDATE public.artists SET claimed_by_user_id = account.id::text, updated_at = now()
    WHERE id = candidate AND claimed_by_user_id IS NULL;
  RETURN FOUND;
END;
$$;
REVOKE ALL ON FUNCTION public.ensure_my_artist_link() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.ensure_my_artist_link() TO authenticated;

-- Definer guards are deliberately narrow and never expose private contacts.
CREATE FUNCTION public.guard_native_artist_claim()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF NEW.claimed_by_user_id IS NOT NULL AND
    (TG_OP = 'INSERT' OR NEW.claimed_by_user_id IS DISTINCT FROM OLD.claimed_by_user_id) AND
    NOT EXISTS (SELECT 1 FROM public.account_profiles p JOIN auth.users u ON u.id = p.id
      WHERE p.id::text = NEW.claimed_by_user_id AND p.disabled_at IS NULL
        AND u.email_confirmed_at IS NOT NULL) THEN
    RAISE EXCEPTION 'Verified native account required' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.guard_native_artist_claim() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER artists_native_claim BEFORE INSERT OR UPDATE OF claimed_by_user_id ON public.artists
  FOR EACH ROW EXECUTE FUNCTION public.guard_native_artist_claim();

CREATE FUNCTION public.can_edit_artist(p_artist_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT public.is_super_user() OR EXISTS (
    SELECT 1 FROM public.get_my_artist_ids() a WHERE a.artist_id = p_artist_id);
$$;
REVOKE ALL ON FUNCTION public.can_edit_artist(uuid) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.can_edit_artist(uuid) TO authenticated;
CREATE POLICY artists_member_read ON public.artists FOR SELECT TO authenticated
  USING ((SELECT public.can_edit_artist(id)));
CREATE POLICY artists_member_update ON public.artists FOR UPDATE TO authenticated
  USING ((SELECT public.can_edit_artist(id))) WITH CHECK ((SELECT public.can_edit_artist(id)));
-- The private owner and dues columns remain unreadable. Protected columns are
-- also unwritable even when the row policy authorizes a member.
GRANT UPDATE (name_en, bio, bio_en, birth_year, specialties) ON public.artists TO authenticated;

CREATE FUNCTION public.admin_find_accounts(p_email text)
RETURNS TABLE (account_id uuid, email text, display_name text)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF NOT public.is_super_user() THEN RAISE EXCEPTION 'Forbidden' USING ERRCODE = '42501'; END IF;
  RETURN QUERY SELECT p.id, u.email::text, p.display_name FROM public.account_profiles p
    JOIN auth.users u ON u.id = p.id WHERE p.disabled_at IS NULL AND u.email_confirmed_at IS NOT NULL
    AND lower(btrim(u.email)) = lower(btrim(p_email)) LIMIT 10;
END;
$$;
CREATE FUNCTION public.admin_artist_link(p_artist_id uuid)
RETURNS TABLE (account_id text) LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF NOT public.is_super_user() THEN RAISE EXCEPTION 'Forbidden' USING ERRCODE = '42501'; END IF;
  RETURN QUERY SELECT a.claimed_by_user_id FROM public.artists a WHERE a.id = p_artist_id;
END;
$$;
CREATE FUNCTION public.admin_set_artist_link(p_artist_id uuid, p_account_id uuid, p_expected_account_id text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE previous_id text;
BEGIN
  IF NOT public.is_super_user() THEN RAISE EXCEPTION 'Forbidden' USING ERRCODE = '42501'; END IF;
  -- Lock accounts before artists, matching automatic linking's lock order.
  PERFORM p.id FROM public.account_profiles p WHERE p.id = p_account_id
    OR p.id::text = (SELECT claimed_by_user_id FROM public.artists WHERE id=p_artist_id)
    ORDER BY p.id FOR UPDATE;
  SELECT claimed_by_user_id INTO previous_id FROM public.artists WHERE id = p_artist_id FOR UPDATE;
  IF NOT FOUND OR previous_id IS DISTINCT FROM p_expected_account_id THEN RETURN false; END IF;
  IF p_account_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.account_profiles p JOIN auth.users u ON u.id=p.id
    WHERE p.id=p_account_id AND p.disabled_at IS NULL AND u.email_confirmed_at IS NOT NULL)
    THEN RAISE EXCEPTION 'Invalid account' USING ERRCODE='22023'; END IF;
  UPDATE public.artists SET claimed_by_user_id = p_account_id::text, updated_at = now()
    WHERE id = p_artist_id AND claimed_by_user_id IS NOT DISTINCT FROM p_expected_account_id;
  -- Explicit unlink/move wins over future automatic matching.
  IF previous_id IS DISTINCT FROM p_account_id::text THEN
    UPDATE public.account_profiles SET auto_link_disabled=true
      WHERE id::text=previous_id AND auto_link_disabled=false;
  END IF;
  RETURN true;
END;
$$;
REVOKE ALL ON FUNCTION public.admin_find_accounts(text), public.admin_artist_link(uuid),
  public.admin_set_artist_link(uuid,uuid,text) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.admin_find_accounts(text), public.admin_artist_link(uuid),
  public.admin_set_artist_link(uuid,uuid,text) TO authenticated;
COMMIT;
