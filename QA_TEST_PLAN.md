# QA Test Plan

Status: authorization remediation added; integration plan remains unexecuted
against a data environment.

## Safety gate

The `.env.local` file is ignored and its Supabase target is not classified.
There are no migrations, RLS policies, test fixtures, or disposable test
project instructions in this repository. Do not use booking/payment/admin
write routes, uploads, or provider calls until a dedicated local or staging
environment is confirmed. Never infer that a configured endpoint is safe from
its variable name.

## Scope and priority

1. P0: authentication/authorization for every private API and page; booking
   ownership; admin payment review; room membership.
2. P0: persistence and booking/payment/slot invariants, including atomicity and
   same-slot concurrency.
3. P1: private storage, proof ownership, review audit, and status transitions.
4. P1: video signaling and room lifecycle.
5. P1: AI quota/zero-cost boundaries and candidate data isolation.
6. P2: notification retries, support/review ownership, keyboard/mobile
   accessibility, formatter and build quality.

## Test layers and proposed commands

| Layer                | Planned command/action                                                                                           | Safety                                                                                                                                   |
| -------------------- | ---------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Toolchain            | Select Node `>=24.22.1` and pnpm 9, 10, or 11 per manifest; no toolchain file is present                         | Safe after the owner chooses/approves the project toolchain                                                                              |
| Install              | `pnpm install --frozen-lockfile`                                                                                 | Safe in the local checkout after toolchain alignment                                                                                     |
| Type check           | `pnpm exec tsc --noEmit --pretty false`                                                                          | Local/read-only; passed after remediation under the current unsupported runtime                                                          |
| Format               | `pnpm exec oxfmt --check .`                                                                                      | Local/read-only; baseline reported 79 files; remediation-touched source files were formatted                                             |
| Unit/integration     | `pnpm run test:auth`                                                                                             | Four pure policy tests pass; booking, payment, storage, and other integration tests still require a disposable environment               |
| Dependency audit     | `pnpm audit --prod`                                                                                              | Registry-only metadata request; already ran and reported 6 high, 28 moderate, 7 low                                                      |
| Build                | `pnpm build`                                                                                                     | Defer until isolated output/build environment is available so the active `.next` dev server is not disturbed and platform env is correct |
| Browser journeys     | Use isolated browser contexts and fake media only after a local/staging database and test accounts are confirmed | Unsafe against the unknown configured project                                                                                            |
| Database/RLS/storage | Direct role tests and invariant queries against a disposable project only                                        | Blocked; do not query or mutate the unknown external target                                                                              |

## Fixture requirements

No fixtures or seed command currently exist. Before integration/E2E tests, add
an idempotent test-only setup with a unique run identifier and synthetic
accounts for candidate A/B, interviewer, admin, unauthorized user, and guest.
Only records created by that run ID may be cleaned. Use synthetic resume files,
payment references, and proof images. Use fake payment/AI/signaling providers.
Do not add a generic seed command that can target production.

## Exit criteria

- Each critical API returns 401/403 for unauthenticated or wrong-role requests;
  selected anonymous smoke checks are insufficient to satisfy this criterion.
- Same-slot and overlapping-slot races produce at most one active booking.
- Booking, payment, and slot state remain consistent after rejected writes and
  simulated transaction failures.
- Room access is granted only to the authenticated booking participants within
  policy; signaling checks authorization at connection time.
- Private files cannot be fetched cross-user; policy evidence is recorded.
- AI quota limits remain effective across process restarts/instances and no paid
  model is selected in zero-cost mode.
- All executed tests record environment, command, status, and cleanup scope.
