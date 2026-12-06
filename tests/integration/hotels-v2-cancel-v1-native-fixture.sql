-- Synthetic extensions ONLY to model fields of the actual catalog.
BEGIN;
ALTER TABLE public.hotel_bookings ADD COLUMN cancelled_at timestamptz, ADD COLUMN deposit_paid_at timestamptz, ADD COLUMN deposit_amount numeric, ADD COLUMN deposit_currency text;
ALTER TABLE public.hotel_booking_room_allocations ADD COLUMN unit_ids uuid[] NOT NULL DEFAULT '{}', ADD COLUMN released_at timestamptz, ADD COLUMN release_reason text, ADD COLUMN version bigint NOT NULL DEFAULT 1, ADD COLUMN updated_at timestamptz NOT NULL DEFAULT clock_timestamp();
ALTER TABLE public.hotel_inventory_commitments ADD COLUMN unit_id uuid;
ALTER TABLE public.partner_service_fulfillments ADD COLUMN updated_at timestamptz NOT NULL DEFAULT clock_timestamp();
CREATE FUNCTION public.is_current_user_admin() RETURNS boolean LANGUAGE sql STABLE AS $f$ SELECT auth.uid()='30000000-0000-4000-8000-000000000099'::uuid $f$;
-- Simulated release guard, not a substitute for real ADMIN-D trigger acceptance.
CREATE FUNCTION public.fixture_cancel_release_guard() RETURNS trigger LANGUAGE plpgsql AS $f$
BEGIN
 IF OLD.status<>'active' OR NEW.status<>'released' OR NEW.version<>OLD.version+1 OR NEW.updated_at<=OLD.updated_at THEN RAISE EXCEPTION 'fixture_release_transition'; END IF;
 IF TG_TABLE_NAME='hotel_booking_room_allocations' THEN
  IF NEW.released_at IS NULL OR NEW.release_reason IS NULL OR EXISTS(SELECT 1 FROM public.hotel_inventory_commitments c WHERE c.booking_allocation_id=OLD.id AND c.status='active') THEN RAISE EXCEPTION 'fixture_allocation_release_order'; END IF;
 END IF;
 RETURN NEW;
END $f$;
CREATE TRIGGER fixture_release_alloc BEFORE UPDATE ON public.hotel_booking_room_allocations FOR EACH ROW EXECUTE FUNCTION public.fixture_cancel_release_guard();
-- For commitments only enforce the release transition for confirmed allocations,
-- not the authentic payment core's hold consumption/release operation.
CREATE TRIGGER fixture_release_commitment BEFORE UPDATE ON public.hotel_inventory_commitments FOR EACH ROW WHEN(OLD.booking_allocation_id IS NOT NULL) EXECUTE FUNCTION public.fixture_cancel_release_guard();
COMMIT;
