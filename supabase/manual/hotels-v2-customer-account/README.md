# Hotels V2 customer account — Stage 2 candidate

**Do not apply to production or merge yet.** The SQL in this folder is intentionally not an automatic migration. Base revision: 03ba66ac3963b207976d1d0bf9f8e1a8a333362b.

## Authorization contract
- Public submission continues to work for guests.
- Persistent customer order management requires a non-anonymous authenticated account, current confirmed email matching the booking email, a valid session, and no conflicting permanent owner or explicit booking owner/creator.
- The submitter's actor_id is not sufficient proof of recipient ownership. The existing two V2 orders were confirmed to have a different submitter and matching verified recipient accounts.
- The first successful account read permanently binds the V2 order in a separate private authorization table. An account deletion or email change must not release an existing binding. An unclaimed historical booking is necessarily matched to current verified email ownership; there is no historic proof of mailbox ownership before the initial claim. Confirm production email verification policy before activating this flow. Investigate verified-owner backfill/claim-at-create as a further hardening step without overriding conflicting identities.
- No direct table privileges for customer roles. The authenticated public RPC is a narrow invoker wrapper around a private definer function. No raw order, quote, lookup token, payment ID, checkout URL, commission, Stripe account or internal pricing authority is returned. A payment timestamp does not imply the whole booking is paid.
- Room labels use the current room catalogue where there is no saved label; the exact historical monetary values are from the immutable quote.

## Gates before activation
1. Exact synthetic PostgreSQL contract must compile and pass (script in scripts/). Test fixture is synthetic; it does not certify the full live schema.
2. Confirm database migration lineage, exposed schemas, live Auth email-confirmation settings and actual real-account session behavior. Run isolated staging tests with owner/non-owner accounts and rollback; verify no overlap with existing privileges.
3. Before any customer cutover, harden the legacy customer_get_hotel_bookings RPC and direct hotel_bookings access for V2 so those paths cannot bypass the new authorization rules. Preserve legacy non-V2 and admin/partner use. Review other existing public order status and receipt paths (including both public V2 booking modules): the existing opaque lookup token is still required during a just-submitted guest transaction and checkout recovery. Remove persistent guest tracking/details and private TXT only together with the replacement signed-in workflow. Do not remove checkout capability or weaken idempotency before replacement is proven. Coordinate authorization migration with frontend cutover and keep existing order/Stripe engine unchanged.
4. Integrate saved quote, account-only status and customer PDF; expose Pay now only via a fresh server-authorized status with an active hold and safe existing Stripe checkout. Current candidate intentionally does not expose checkout URL or compute amount due from a pending request.
5. Run all CI, real browser/auth regression, staged role matrix, security/performance advisors, and approved LIVE acceptance before claiming completion.

## Rollback
Before rollout, use the staged rollback to revoke execution access (fail closed). Preserve any existing owner bindings rather than dropping the table and allowing re-claim. Never delete or rewrite hotel bookings, orders, quotes, holds or payment data. Re-grant only after the security defect is repaired and approved. A complete final migration and rollback must be generated and tracked consistently with the actual Supabase migration ledger.

## Production read-only findings
Two V2 orders, both joined to valid booking and quote rows; both map to a unique eligible verified email and saved room allocation; one request_pending, one expired. No production writes were made. Nine boolean policy cases passed as a preflight only; the actual RPC test and full 28 acceptance checks remain separate.
