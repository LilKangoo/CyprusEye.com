-- Scope PostgREST timeouts to request-only 7 Arches operations.
-- Preserve the existing checks, payment policy and role defaults.
ALTER FUNCTION public.hotel_v2_public_create_request_quote_114497(jsonb) SET statement_timeout = '15s';
ALTER FUNCTION public.hotel_v2_public_begin_request_114497(uuid,text,jsonb) SET statement_timeout = '20s';
NOTIFY pgrst, 'reload schema';
