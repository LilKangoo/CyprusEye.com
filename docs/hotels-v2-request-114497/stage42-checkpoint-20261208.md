# Stage 42 checkpoint — 2026-12-08

Scope: 7 Kamares only. Stage41 PR #204 merged at 404aa18116d32c0ac9831904af16bc48bad65978. Hosting publication and real signed-user browser/provider delivery not certified.

## Actual production read-only evidence
- Existing tracked 320-case quote parity script: 320 cases, 320 mode A with zero due, 320 allocation matches, 320 total matches, 440 price components, 440 resolver successes, 440 total matches, 440 nightly breakdown matches; all 320 available in this snapshot. One-night and age-14 refusals both PASS.
- Current public context: two rooms, 1–4 guests choose one, 5–8 bundle both, 2–365 nights, minimum child age 15.
- One reviewed manual hotel-wide source; no usable external calendar coverage. Request-only, paid and global booking gates OFF. No request orders or payment jobs observed.
- Existing native fixture docs require an isolated authentic database and signed user/browser/provider tests. Do not enable public bookings based on this evidence.

## New release candidate
The request-only guard previously read the gate without a row lock, whereas paid mutations serialize with gate disabling. The candidate holds a shared lock in write-capable transactions, preserving the original ACL, errors, global booking OFF checks and read-only compatibility. The existing hard gate intentionally stops partner decisions as well as new requests; this is not a soft pause. No gate values changed on production. A future separate intake pause must preserve processing of already accepted requests and must not weaken the hard emergency stop.

Candidate under supabase/manual is not an applied migration. Concurrency regression uses the existing network-isolated synthetic fixture. No new public API or non-Hotels code. Full authentic fixture and real browser/provider testing remain release gates.

## Production migration applied
- Dedicated isolated CI run 47945451769, job 147069636099: REQUEST_GATE_PAUSE_SERIALIZATION=PASS and REQUEST_GATE_READ_ONLY_COMPATIBILITY=PASS.
- Applied exact candidate SQL as production migration 20261207233433. Nine post-deployment checks PASS, including unchanged historical catalog and all three booking gates OFF. No request orders created.
- Candidate is now the tracked migration; the same isolated test harness applies the exact file in a single transaction.
