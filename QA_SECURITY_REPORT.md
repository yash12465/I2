# QA Security Report

Date: 2026-11-29
Method: source review and local anonymous HTTP smoke checks; no exploit payloads
or mutations were sent to the configured external services.

## Remediation status

The initial findings below are retained for traceability. Subsequent changes
added a Next 16 root proxy, server-derived actor/role helpers, direct checks in
sensitive routes, and a production fail-closed gate for writes backed only by
process memory. Local anonymous requests to bookings and admin overview return 401. These changes have not been validated with authenticated test accounts,
an isolated Supabase project, or a production build.

## Critical findings

1. **Booking integrity and durable storage remain unresolved (P0).** The route
   now derives candidate identity from a verified actor, but price, slot
   availability, and exclusive claims are not authoritatively validated in a
   durable transaction. Production writes return 503 until persistence is
   implemented. Refer to `BUG-BOOK-001` and `BUG-DATA-001`.
2. **Authorization controls need isolated role/RLS verification (P0).** The
   root proxy and selected route-level guards now deny anonymous private API
   requests. Not every authenticated role/ownership path has been exercised,
   and the external Supabase profile/RLS configuration is unknown. Refer to
   `BUG-AUTH-001`.
3. **Room access uses session identity (mitigation added).** The room access
   handler no longer accepts identity from query parameters and checks booking
   membership against the verified actor. Guest/cross-user authenticated
   regression tests remain blocked. Refer to `BUG-ROOM-001`.
4. **Payment review has an admin boundary (mitigation added).** Review handlers
   require an admin actor, but payment operations remain unavailable in
   production because state is in-memory. Admin/candidate regression tests
   remain unrun. Refer to `BUG-PAY-001`.

## Other material risks

- **Durability and isolation:** booking/payment/support/review/notification and
  AI usage state is primarily in-memory. No database migration or transaction
  implementation was found. Multi-instance behavior and restart recovery are
  not established.
- **Storage privacy:** the app references private Supabase buckets and signed
  URLs, but storage policies are external to this repo. Do not treat privacy as
  verified until owner/non-owner tests run in an isolated project.
- **AI limits:** usage counters are process-local. Zero-cost mode/model guards
  exist in provider code, but durable quota enforcement across instances is
  absent from this checkout. No provider request was made.
- **Video:** client uses WebRTC and connects signaling to `/ws`; no signaling
  server implementation was found. Health metadata claims provider capabilities
  not substantiated by repository code. External deployment was not examined.
- **Dependency audit:** 6 high, 28 moderate, 7 low production dependency
  advisories reported by `pnpm audit --prod`. No dependency was upgraded.
- **Build gate:** `typescript.ignoreBuildErrors` was removed from
  `next.config.ts`; standalone TypeScript passes, but production build remains
  unverified.

## Unverified controls

- Supabase Auth configuration, database schema, RLS, storage access rules,
  backup/restore, secret manager, provider billing settings, email delivery,
  signaling deployment, and production logs.
- No credentials or private values were printed or added to reports. The
  ignored `.env.local` file was not read for values.

## Security disposition

**NOT READY.** Authorization mitigations are in place, but booking/payment writes
are disabled in production pending durable storage; RLS/storage policies,
authenticated role behavior, and video signaling remain unverified. Run isolated
regression tests and a supported production build before release.
