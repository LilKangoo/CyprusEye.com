-- Use the same reviewed snapshot for both reads in the admin stay preview.
-- No data writes, ACL or booking changes. Reverse the single target substitution to roll back.
DO $repair$
DECLARE
  target regprocedure := 'public.hotel_v2_admin_preview_stay_114490(jsonb)'::regprocedure;
  src text := pg_get_functiondef(target);
  old_call text := 'v_pricing:=public.hotel_v2_admin_preview_pricing_quote(v_pricing_request);';
  new_call text := 'v_pricing:=public.hotel_v2_admin_preview_pricing_quote_114490(v_pricing_request);';
  current_rates text := pg_get_functiondef('public.hotel_v2_admin_preview_pricing_quote_114490(jsonb)'::regprocedure);
  expected_rates text := replace(replace(pg_get_functiondef('public.hotel_v2_admin_preview_pricing_quote(jsonb)'::regprocedure),
    'hotel_v2_admin_preview_pricing_quote(', 'hotel_v2_admin_preview_pricing_quote_114490('),
    'pricing_control_snapshot(', 'pricing_control_snapshot_114490(');
  prior_acl aclitem[];
  prior_owner oid;
BEGIN
  IF position(new_call in src)>0 AND position(old_call in src)=0 THEN RETURN; END IF;
  IF cardinality(string_to_array(src,old_call)) <> 2
     OR position('perform public.hotel_v2_h2a_require_admin();' in src)=0
     OR position('public.hotel_v2_admin_get_pricing_control_114490(v_hotel_id)' in src)=0
     OR expected_rates IS DISTINCT FROM current_rates
     OR position('perform public.hotel_v2_h2a_require_admin();' in current_rates)=0 THEN
    RAISE EXCEPTION 'Unexpected stay preview or pricing contract';
  END IF;
  SELECT proacl,proowner INTO STRICT prior_acl,prior_owner FROM pg_proc WHERE oid=target;
  PERFORM hotels_post_114489_private.safe_state_114490();
  EXECUTE replace(src,old_call,new_call);
  IF pg_get_functiondef(target) IS DISTINCT FROM replace(src,old_call,new_call)
     OR NOT EXISTS (SELECT 1 FROM pg_proc WHERE oid=target AND proacl IS NOT DISTINCT FROM prior_acl AND proowner=prior_owner AND prosecdef)
     OR has_function_privilege('anon',target,'EXECUTE')
     OR NOT has_function_privilege('authenticated',target,'EXECUTE') THEN
    RAISE EXCEPTION 'Unexpected admin preview permissions or definition';
  END IF;
  PERFORM hotels_post_114489_private.safe_state_114490();
END
$repair$;
