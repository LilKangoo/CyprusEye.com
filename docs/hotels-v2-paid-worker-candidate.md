# Hotels V2 sandbox payment transport candidate

Stage 7 is NOT a deployed or live payment integration. The 114494 service queue and signed-event RPC remain the authority. The new core has no HTTP endpoint, scheduler, keys or SDK bootstrap. Unit tests use fake provider and RPC objects.

## Scope
- B: exact server-defined fee, no transfer. C: exact server-defined destination and net amount. Use platform Checkout; no application fee parameter in combination with the explicitly set transfer amount.
- Only sandbox adapters that independently verify credentials/account environment may call the core. `testOnly` is an additional gate, not a credential verifier. The future adapter must bind Stripe SDK and raw signature verification to the dedicated sandbox, not merely return true.
- Checkout expiry is at least 30 minutes at Stripe. Existing inventory hold remains 15 minutes. A scheduler must explicitly expire provider sessions; late payment must enter the existing compensation flow. The stable provider expiry is hold end + 30 minutes. Never extend inventory based on the Checkout session.
- Reconcile refund/reversal using exact original payment/transfer and metadata. Pending provider operations are not successes. No repeat mutation in a single invocation after uncertainty; the lease is left for reconciliation. Manual/partial/unrelated refunds or incomplete provider lists require review.
- Webhook handler requires provider signature verification plus re-retrieval of the session/payment/transfer. Final SQL validates exact amounts, mode, provider identities and event hash. Event creation time is conservatively used for payment timing; provider timestamp semantics and late-payment behavior need actual sandbox verification.
- A pilot legacy action must pass both the existing request guard and the new paid guard. No impact on other product types or hotels. Install both candidate SQL interfaces OFF before deploying any changed guard.

## Remaining before real release
1. Rehearse native SQL in the disposable fixture, then in the authentic local schema with actual signed roles.
2. Implement/configure the concrete sandbox SDK adapter, verified webhook endpoint and scheduler; verify API contract against a real Stripe sandbox (including Connect readiness and payment-method configuration). No live key allowed.
3. Resolve expiry without registered provider session and queue retries/escalation/ordering (an unresolved expiry job must not starve checkout or other orders). Test timeout/lease races, delayed payment, refund and reversal on a real sandbox.
4. Review Admin/direct legacy writes and public webhook routing so no other workflow can confirm/cancel or charge managed orders.
5. Confirmed-stay cancellation/policy-aware refunds are separate; compensation here is ONLY failed promotion of a paid unconfirmed stay. Validate partner fulfillment and notification side effects, actual delivery and reconciliation.
6. Certify full database, Auth/PostgREST, iCal coverage, all integrations and global CI before enabling gates. Do not edit historical migrations or bypass safety predicates.
