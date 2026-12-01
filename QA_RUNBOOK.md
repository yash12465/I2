# QA Runbook

This runbook reflects the current checkout. It does not create test data or
reset external services.

## Current safe checks

1. Confirm toolchain first: the manifest requires Node `>=24.22.1` and pnpm
   `^9 || ^10 || ^11`; the audit shell had Node 23.10.0 and pnpm 12.16.1.
2. In the repo root, run:
   - `pnpm exec tsc --noEmit --pretty false`
   - `pnpm run test:auth`
   - `pnpm exec oxfmt --check .`
   - `pnpm audit --prod`
3. Do not use `pnpm build` while the active development server shares `.next`.
   Use an isolated build workspace and the correct Make lifecycle environment
   before attempting it.
4. `package.json` has a focused `test:auth` script only. There are no
   integration/E2E fixtures or lint/typecheck scripts. Do not assume commands
   in older README text are available.

## Safe environment requirements before integration/E2E

- Confirm in writing that the Supabase project is disposable local/staging,
  never production; do not reveal secret values in chat or reports.
- Obtain schema and RLS/storage policy evidence for that environment.
- Create synthetic test accounts and records with a unique run ID.
- Use fake AI/payment/email providers; do not call real payment APIs or send
  candidate data to AI providers.
- Keep independent browser contexts for guest, candidate A/B, interviewer, and
  admin.
- Capture only redacted logs/screenshots.

## Test data cleanup

- There is no seed or cleanup tool in this checkout.
- Do not run broad deletes, reset commands, or cleanup scripts.
- Once a test harness is approved and added, cleanup may remove only records and
  files carrying that test run's unique identifier.
- Never clean user-created or pre-existing data.

## Incident handling

- Stop tests if a configured service appears to be production or if a request
  could affect a real user, payment, booking, or uploaded file.
- Do not paste secrets into tickets, reports, screenshots, or chat.
- Record the route, synthetic identity, status code, and sanitized error only.
- Record blocked tests as `BLOCKED`, not `PASS`.
