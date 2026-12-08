# Automatic Mode B — candidate

Owner requirement: usable external calendar and no usable Partner Stripe -> automatically confirm available stay without compulsory platform online payment. Mode B existing 114494/paid-v1 code requires a Stripe commission checkout; this candidate adds an independently OFF-by-default route. It reuses original quote authority, exact inventory locking, booking context and allocation writes; no artificial paid_at, hold or Stripe job. Customer projection shows zero online due and full gross payable directly to the Partner. Private immutable quote retains existing commission and partner net; does not introduce a new settlement collection method.

No existing paid routes or historical functions are changed by this candidate. Before release, integrate the browser route, explicitly prevent the old paid-B route for new quotes, reconcile legacy partner actions/cancellation, customer/partner notification semantics, and commission settlement. The independently controlled gate must remain OFF until native tests and signed browser/provider checks pass. No changes to Mode A/C payment authority or any other service. Original native quote price/calendars are not simulated on production.

The candidate uses exact installed begin_core and confirm_core body pins, scope and row locks. Do not apply outside a transaction or alter catalog safety predicates. This is not a certified release; it requires genuine isolated SQL/concurrency tests and review of real trigger effects.

## Production deployment 2026-12-08
- Exact core and integration SQL applied as migrations 20261208001633 and 20261208001640. The new automatic release gate remains OFF; paid/request/global gates remain OFF. Eleven production post-checks PASS, no orders or payment jobs.
- Notification sender v78 deployed with only the Hotels stay-notice module changed; exact source and JWT settings verified.
- Isolated CI job 147092045439 passed full automatic B booking/notice/cancel lifecycle, old B quote rejection, A/C route isolation, no payment jobs. Production iCal and real delivery/browser tests remain required.
- Existing legacy hotel deposit is €10 per day with no property override; it is not the approved 50% payable to partner in Mode A. Do not alter the shared rule or infer settlement routing.
