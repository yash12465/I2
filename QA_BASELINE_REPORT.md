# QA Baseline Report

Date: 2026-11-29
Phase: 0 (audit only)
Branch: `main`, clean worktree, 6 commits ahead of `origin/main` at inspection.

## Environment and runtime

- Node: `v23.10.0`; project manifest requires `>=24.22.1`.
- pnpm: `12.16.1`; project manifest allows `^9 || ^10 || ^11`.
- Installed dependencies and `pnpm-lock.yaml` are present. No install was run.
- A Next.js dev server from this worktree answered on `localhost:3000` with
  HTTP 200. No browser-level or authenticated journey was performed.
- `.env.local` is ignored and contains configured Supabase/AI variable names.
  Values were not printed or inspected. The configured Supabase target could
  not be classified as local, staging, or production; no data operations were
  run.
- `FIGMA` and `FIGMA_PUBLIC_URL` were unset in the audit shell. The Payload
  configuration uses `buildFigmaConfig()`.

## Commands executed

| Command                                          | Exit | Result                                                                                                                                                                           |
| ------------------------------------------------ | ---: | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `node --version`                                 |    0 | `v23.10.0`; below declared project minimum                                                                                                                                       |
| `pnpm --version`                                 |    0 | `12.16.1`; outside declared supported pnpm range                                                                                                                                 |
| `pnpm exec tsc --noEmit --pretty false`          |    0 | Passed with no diagnostics                                                                                                                                                       |
| `pnpm exec oxfmt --check .`                      |    1 | Failed; formatter reported issues in 79 files. No formatting command without `--check` was run.                                                                                  |
| `pnpm audit --prod`                              |    1 | Registry audit reported 6 high, 28 moderate, 7 low advisories; 0 critical. High-severity advisories include transitive `happy-dom` and `undici` paths. No packages were changed. |
| `git diff --check`                               |    0 | Passed                                                                                                                                                                           |
| `curl -sS -I --max-time 5 http://localhost:3000` |    0 | HTTP 200 from local dev server                                                                                                                                                   |
| `git status --short --branch`                    |    0 | Clean worktree; branch is ahead of origin                                                                                                                                        |

## Checks not run and why

- `pnpm test`, `pnpm lint`, and `pnpm run typecheck`: no corresponding scripts
  exist in `package.json`.
- Unit/integration/E2E suites: no test runner configuration or test files were
  found. The `README`/local-development documentation describes commands that
  do not exist in this checkout's manifest.
- `pnpm build`: not run because the active dev server shares the `.next`
  directory and a production build could disturb the running preview. The
  declared Node/pnpm versions are also unsupported in this shell, and Figma
  lifecycle environment variables are unavailable here.
- `pnpm install --frozen-lockfile`: not run; dependencies and lockfile are
  already present.
- External database, RLS, storage, payment, AI-provider, signaling, email, and
  backup checks: blocked. The configured target/environment is unknown, and no
  isolated test database or synthetic test fixture setup is present.
- No live API mutations, uploads, AI-provider requests, payments, or cleanup
  operations were attempted.

## Baseline risks

1. Critical booking/payment/room APIs have no server-derived identity checks in
   the inspected handlers; see `QA_BUG_REGISTER.md`.
2. Core business state and AI quota logs are in process memory, not a durable
   transaction store.
3. There is no repository-provided database schema/migration or RLS/storage
   policy evidence.
4. `next.config.ts` sets `typescript.ignoreBuildErrors: true`; the standalone
   TypeScript check passed, but Next production builds are configured to ignore
   type errors.
5. Formatter baseline fails in 79 files.
6. The production dependency audit has 6 high-severity advisories. Resolve
   transitive dependency paths and compatibility before updating packages; no
   blanket upgrade was performed.

## Baseline decision

The local application starts and the root responds, but a release baseline
cannot be certified. Phase 0 found critical authorization and persistence
blockers. Automated feature tests and a production build remain unexecuted.

## Remediation verification update

The following source-level mitigation and local checks were completed after the
audit-only baseline. The environment and production limitations above still
apply.

| Check/action                                    | Result                                                                                                                             |
| ----------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| Root proxy and server authorization helpers     | Added; sensitive route handlers derive identity and enforce roles/ownership                                                        |
| Production writes to process-local API services | Fail closed with HTTP 503 until durable storage is implemented                                                                     |
| `pnpm exec tsc --noEmit --pretty false`         | Passed after source changes                                                                                                        |
| `pnpm run test:auth`                            | Passed: 4 tests, 0 failures                                                                                                        |
| Changed-source formatting                       | Formatted with `oxfmt`; full-repository check was not rerun                                                                        |
| Local HTTP smoke checks                         | `/` and `/api/v1/health`: 200; anonymous `/api/v1/bookings` and `/api/v1/admin/overview`: 401                                      |
| Production build/deploy                         | Not run; active dev preview shares `.next`, and the required supported toolchain/platform environment is unavailable in this shell |
| External database/storage/provider checks       | Not run; Supabase environment remains unclassified                                                                                 |

These are not a production certification. Durable booking/payment state,
transactional slot claims, external RLS/storage policies, authenticated
role-specific regression checks, dependency advisories, video signaling, and
the production route table remain release blockers.
