# PR #191 — rzeczywista wycena 7 Kamares, 26.11.2026

**Status:** read-only evidence / no booking activation. Source: direct SELECT/DO against installed Supabase PostgreSQL 17.6 project `daoohnbnnowmmcizgvrq`, wrapped in read-only transactions; no data was written.

- 320 / 320 valid scenarios: mode A, zero due now, correct 1- or 2-apartment allocation and consistent stay totals.
- 320 / 320 had `available=true` for the tested snapshot (10 April and 10 June 2027). This is not a guarantee of later availability.
- 440 / 440 individual room pricing components: actual `hotel_v2_admin_c_resolve_price_product` agreed with `114494.quote_core` on amounts and `nightly_breakdown`.
- 2 / 2 negative scenarios: one-night stay rejected as `hotels_114494_invalid_stay`; child aged 14 rejected as `hotels_114494_child_policy`.
- All cases: 1–8 guests, nights 2/6/7/13/14, two arrival dates, child variants 15/17 where permitted; one-person case without children.
- Actual production state verified separately: catalog epoch exact, global public booking OFF, 114497/114496 absent, 2 active hotel rooms, 2 minimum nights, minimum child age 15.

**Reproduction:** `tests/integration/hotels-v2-114497-live-quote-readonly-320.sql`, executed only by an authorized operator via read-only database access. It requires existing installed `_114494` and independent rate-product resolver; it does not depend on `_114497`. Do not log private customer records or secrets. Do not copy production data into a test database as part of this check.

**Explicit limitation:** This verifies authentic pricing and room allocation reads, not authenticated PostgREST, create_quote/insert/order effects, partner permission checks, or concurrent commits on an authentic full-schema clone. Do **not** mark the PR or pilot release certified based on this evidence alone.
