\set ON_ERROR_STOP on
-- SYNTHETIC fixture ONLY. Does not install or pretend to certify 114493/114494.
-- No stored migration rows, no real Partner/user/customer, no Vault or network.
CREATE ROLE anon NOLOGIN;
CREATE ROLE authenticated NOLOGIN;
CREATE ROLE service_role NOLOGIN;
CREATE SCHEMA auth;
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$
 SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid;
$$;
CREATE SCHEMA hotels_post_114493_private;
CREATE TABLE hotels_post_114493_private.test_state(catalog_ok boolean,can_manage boolean,can_mutate boolean);
INSERT INTO hotels_post_114493_private.test_state VALUES(true,true,true);
CREATE FUNCTION hotels_post_114493_private.catalog_epoch_is_exact_114493()
RETURNS boolean LANGUAGE sql AS $$ SELECT catalog_ok FROM hotels_post_114493_private.test_state; $$;
CREATE FUNCTION hotels_post_114493_private.access_snapshot_114493(p uuid,h uuid,c text)
RETURNS jsonb LANGUAGE plpgsql AS $$
DECLARE v jsonb;
BEGIN
 IF auth.uid() IS DISTINCT FROM '30000000-0000-4000-8000-000000000001'::uuid
   OR p IS DISTINCT FROM '40000000-0000-4000-8000-000000000001'::uuid
   OR h IS DISTINCT FROM '9b6d99a0-923a-4fbc-be54-c066e856e6ca'::uuid OR c<>'manage_availability'
 THEN RAISE EXCEPTION USING errcode='42501',message='fixture_membership_denied'; END IF;
 SELECT jsonb_build_object('has_mutation_capability',can_mutate,
 'capabilities',jsonb_build_object('manage_availability',can_manage)) INTO v
 FROM hotels_post_114493_private.test_state;
 RETURN v;
END $$;
CREATE TABLE hotels_post_114493_private.fixture_calls(entity text,action text,has_url boolean);
CREATE FUNCTION public.hotel_v2_external_calendar_apply_common_114493(
 p_actor text,p_plan jsonb,p_corr uuid,p_key uuid,p_url text
) RETURNS jsonb LANGUAGE plpgsql AS $$
BEGIN
 IF p_actor<>'partner' THEN RAISE EXCEPTION 'fixture_actor_type'; END IF;
 IF p_plan->>'stale'='true' THEN RAISE EXCEPTION USING errcode='PT409',message='fixture_stale'; END IF;
 INSERT INTO hotels_post_114493_private.fixture_calls VALUES(
  p_plan#>>'{operations,0,entity}',p_plan#>>'{operations,0,action}',p_url IS NOT NULL);
 RETURN jsonb_build_object('fixture_delegated',true);
END $$;
-- These helpers deliberately have different bodies. They are NOT certificate doubles.
REVOKE ALL ON SCHEMA hotels_post_114493_private FROM PUBLIC,anon,authenticated,service_role;
REVOKE ALL ON FUNCTION public.hotel_v2_external_calendar_apply_common_114493(text,jsonb,uuid,uuid,text) FROM PUBLIC,anon,authenticated,service_role;
