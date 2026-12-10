# Hotels V2 customer account — Stage 2 candidate

**Do not apply to production or merge yet.** The SQL in this folder is intentionally not an automatic migration. Base revision: 03ba66ac3963b207976d1d0bf9f8e1a8a333362b.

## Authorization contract
- Public submission continues to work for guests (all modes, including initial checkout when required). No login requirement on any quote/begin endpoint. The account requirement applies to subsequent management and persistent tracking, not initial submission or its immediate transaction recovery.
- Persistent customer order management requires a non-anonymous authenticated account, current confirmed email matching the booking email, a valid session, and no conflicting permanent owner or explicit booking owner/creator.
- The submitter's actor_id is not sufficient proof of recipient ownership. The existing two V2 orders were confirmed to have a different submitter and matching verified recipient accounts.
- The first successful account list read permanently binds the V2 order in a separate private authorization table. An account deletion or email change must not release an existing binding. An unclaimed historical booking is necessarily matched to current verified email ownership; there is no historic proof of mailbox ownership before the initial claim. Confirm production email verification policy before activating this flow. Investigate verified-owner backfill/claim-at-create as a further hardening step without overriding conflicting identities.
- No direct table privileges for customer roles. The authenticated list RPC `customer_list_hotel_v2_orders(integer)` is a narrow invoker wrapper around a private definer function. The existing production `customer_get_hotel_v2_orders(uuid[])` payment/status contract is preserved and requires the same verified email plus permanent owner binding. No raw order, quote, lookup token, payment ID, checkout URL, commission, Stripe account or internal pricing authority is returned. A payment timestamp does not imply the whole booking is paid.
- Room labels use the current room catalogue where there is no saved label; the exact historical monetary values are from the immutable quote.

## Gates before activation
1. Exact synthetic PostgreSQL contract must compile and pass (script in scripts/). Test fixture is synthetic; it does not certify the full live schema.
2. Confirm database migration lineage, exposed schemas, live Auth email-confirmation settings and actual real-account session behavior. Run isolated staging tests with owner/non-owner accounts and rollback; verify no overlap with existing privileges.
3. The candidate now excludes V2 from the legacy customer_get_hotel_bookings RPC and direct customer SELECT policy; verify in isolated and live-account tests so those paths cannot bypass the new authorization rules. Preserve legacy non-V2 and admin/partner use. Review other existing public order status and receipt paths (including both public V2 booking modules): the existing opaque lookup token is still required during a just-submitted guest transaction and checkout recovery. Remove persistent guest tracking/details and private TXT only together with the replacement signed-in workflow. Do not remove checkout capability or weaken idempotency before replacement is proven. Coordinate authorization migration with frontend cutover and keep existing order/Stripe engine unchanged.
4. Integrate saved quote, account-only status and customer PDF; expose Pay now only via a fresh server-authorized status with an active hold and safe existing Stripe checkout. The list candidate intentionally does not expose checkout URL; the existing UUID-array projection uses the original status helper, safety gate and active-hold check. Do not equate paid_at with payment of the entire stay.
5. Run all CI, real browser/auth regression, staged role matrix, security/performance advisors, and approved LIVE acceptance before claiming completion.

## Rollback
Before rollout, use the staged rollback to revoke execution access (fail closed). Preserve any existing owner bindings rather than dropping the table and allowing re-claim. Never delete or rewrite hotel bookings, orders, quotes, holds or payment data. Re-grant only after the security defect is repaired and approved. A complete final migration and rollback must be generated and tracked consistently with the actual Supabase migration ledger.

## Production read-only findings
Two V2 orders, both joined to valid booking and quote rows; both map to a unique eligible verified email and saved room allocation; one request_pending, one expired. No production writes were made. Nine boolean policy cases passed as a preflight only; the actual RPC test and full 28 acceptance checks remain separate.

## Production migration reconciliation
The three already-applied migrations `20261210135815`, `20261210140237`, `20261210141117` were recovered verbatim from the Supabase ledger and added to this draft branch. Do not run them manually again on production. No new production migration has been applied. The account-only cutover is still a manual staging candidate. The existing public lookup-token paths remain operational until replacement recovery and guest checkout behavior have been verified; the candidate is not a complete account-only cutover by itself.

## Coordinated cutover package
- `stage2-candidate.sql`: verified account list, durable ownership, existing UUID-array payment/status RPC, legacy read isolation.
- `stage2-guest-recovery-candidate.sql`: preserve anonymous initial submission in A/B/C, allow only a 15-minute transaction-recovery capability, and deny Mode A token replay/status once partner acceptance changes the state. The original quote and payment engines remain unchanged. The guard is a deliberate exception for immediate recovery, not a public order tracker.
- `stage2-production-preflight.sql`: eight exact deployed RPC hashes, no candidate installed, no active payment or broken order/quote joins.
- `stage2-disable.sql`: fail-closed account disable preserving bindings and non-V2 reads; do not casually revert public authorization after the coordinated cutover.

The dashboard is `achievements.html?section=reservations`, not /account/. The updated browser frontend has a shared public receipt (including account CTA and an approved fixed auth return target), localized customer orders, fresh server reauthorization before opening exact Stripe Checkout, and a printable A4 HTML confirmation via the browser's Save as PDF function. No standalone binary PDF generator is included. Normal verified guest receipts no longer download the private TXT; ambiguous-write recovery retains the existing safe exception.

Release gates: latest exact commit CI 9/9; production Auth email-confirmation and actual session/verification flow; verify built customer JS/receipt assets on the deployment; coordinated migration of both manual candidates only after exact source preflight; verify real owner/non-owner and guest flows without real payment or notification side effects unless explicitly approved; record applied migration ledger in GitHub; final live acceptance. Do not mark the draft as deployed merely because isolated SQL and mocked browser tests pass.

## Additive release installed
- Production migration `20261210183152_hotels_v2_verified_customer_account_additive` has been applied and recovered verbatim into GitHub.
- The new list RPC, private ownership table and auth helper are live. Existing legacy list, existing payment/status RPC and guest status wrappers were left unchanged.
- Transactional production-schema acceptance with existing account/session rows: owner list succeeds, foreign account receives no orders, anonymous RPC is denied; all test claims rolled back. This is a role/claims simulation in SQL, not browser login or an actual email-confirmation test.
- The public live Auth settings preflight confirmed email provider enabled, signup enabled and email confirmation required. No test accounts were created.
- Do NOT apply the full stage2 candidate again. Only its tail beginning at the cutover marker remains to be installed after compatible frontend deployment. The guest recovery candidate remains uninstalled.
- PDF now downloads a locally generated A4 PDF directly; Unicode and RTL are rasterized via the browser canvas (not selectable PDF text). No external PDF service.
