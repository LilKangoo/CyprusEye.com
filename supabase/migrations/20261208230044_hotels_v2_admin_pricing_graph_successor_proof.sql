-- Exact successor correction: use the post-conversion lifecycle proof in
-- the protected 114493 pricing graph validator. Preserve the sealed epoch by
-- accepting only the known exact successor snapshot and reversing its one
-- reviewed definition difference before the existing normalization.
DO $patch$
DECLARE src text; norm text; old text:='hotels_lifecycle_private.predecessor_flag_exact('; new text:='hotels_post_114489_private.predecessor_flag_exact_114490('; anchor text:='v:=hotels_post_114493_private.catalog_snapshot_114493();'; current_hash text; 
 replacement text:=$body$v:=hotels_post_114493_private.catalog_snapshot_114493();
 IF hotels_published_architecture_private.digest(v)='3472cf47cca1b7af9811a5eddd6cab4c84585dc3d4f96725b5e55953ddc5d09e' THEN
  IF v#>>'{successor_functions,16,identity}' IS DISTINCT FROM 'public.hotel_v2_admin_c_validate_pricing_graph_114493(p_hotel_id uuid)'
   OR encode(sha256(convert_to(v#>>'{successor_functions,16,definition}','UTF8')),'hex') IS DISTINCT FROM 'c28ad4d5252a414042742b930b010601a1d9897a43aabcf0596e0c8a7f97b10f' THEN RETURN NULL; END IF;
  v:=jsonb_set(v,ARRAY['successor_functions','16','definition'],to_jsonb(replace(v#>>'{successor_functions,16,definition}','hotels_post_114489_private.predecessor_flag_exact_114490(','hotels_lifecycle_private.predecessor_flag_exact(')),false);
  -- The original exact hash and every original predicate below still apply.
 END IF;$body$;
BEGIN
 IF hotels_post_114493_private.catalog_epoch_is_exact_114493() IS DISTINCT FROM true THEN RAISE EXCEPTION 'pricing graph predecessor not certified'; END IF;
 current_hash:=hotels_published_architecture_private.digest(hotels_post_114493_private.catalog_snapshot_114493());
 IF current_hash IS DISTINCT FROM '60c1324825d091034a89974bfd382b63d8dcbf238d90c0b371c398f4a8a8e30f' THEN RAISE EXCEPTION 'unexpected predecessor catalog'; END IF;
 src:=pg_get_functiondef('public.hotel_v2_admin_c_validate_pricing_graph_114493(uuid)'::regprocedure);
 norm:=pg_get_functiondef('hotels_stage30r2_private.normalized_predecessor_catalog()'::regprocedure);
 IF encode(sha256(convert_to(src,'UTF8')),'hex') IS DISTINCT FROM 'd180ea0d213d11aefd44e58c3b90cd10c395d009203d783fa7fd3b6ea7015f0f'
 OR encode(sha256(convert_to(norm,'UTF8')),'hex') IS DISTINCT FROM 'f6deff43ebb55c25b294aa99d728cc76223319d858ef4bd7e1705928f59e3c70'
 OR length(src)-length(replace(src,old,''))<>length(old)
 OR length(norm)-length(replace(norm,anchor,''))<>length(anchor) THEN RAISE EXCEPTION 'unexpected exact function baseline'; END IF;
 EXECUTE replace(src,old,new);
 IF hotels_published_architecture_private.digest(hotels_post_114493_private.catalog_snapshot_114493()) IS DISTINCT FROM '3472cf47cca1b7af9811a5eddd6cab4c84585dc3d4f96725b5e55953ddc5d09e' THEN RAISE EXCEPTION 'unexpected successor catalog'; END IF;
 EXECUTE replace(norm,anchor,replacement);
 IF hotels_post_114493_private.catalog_epoch_is_exact_114493() IS DISTINCT FROM true THEN RAISE EXCEPTION 'successor certificate mismatch'; END IF;
END $patch$;