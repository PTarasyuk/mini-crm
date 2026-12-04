# Auth Runtime Verification

Checked revision: 41d0078620524577430f1a80c63825faad6a36bd
Installed versions: better-auth@1.7.29, auth@1.7.29, drizzle-orm@0.45.4, hono@4.13.23, wrangler@4.170.0, tsx@^4.23.15. `pnpm --dir apps/crm-monolith exec auth --version` printed 1.7.29.
Runtime: local workerd and local Worker at http://localhost:8787/. Protected preview was not run.
Typecheck: Passed. `pnpm typecheck` completed for @crm/monolith.
CLI schema generation and SQL review: `auth generate` required `--yes` in non-interactive mode and wrote `src/auth/schema.ts`. `drizzle-kit generate --name identity` wrote `migrations/0004_identity.sql`. The SQL adds `user`, `session`, `account`, and `verification` only. `email` is unique and not null. `session.user_id` and `account.user_id` reference `user.id` with `ON DELETE cascade`. Token, image, role, ban reason, and ban expiry columns are nullable. `banned` is nullable with default false.
Local D1 migrations (apply and list): `0004_identity.sql` applied locally, 10 commands. The following list reported no migrations to apply. `PRAGMA table_info("user")` matches the generated columns: id, name, email, email_verified, image, created_at, updated_at, role, banned, ban_reason, ban_expires.
First local Admin and Worker login: Bootstrap created admin@example.test. Sign-in returned 200. `get-session` returned role admin. Sign-out returned 200. The same cookie then had no active session.
Invitation, logout, expiry, revocation and deactivation: `pnpm test` auth workerd tests invited an account, signed in, signed out, expired the session, deleted the session, and deactivated the account. Self-registration and `/api/auth/admin/create-user` returned 403. The local sign-up and admin plugin requests also returned 403.
Session and cookie behavior: The local sign-in `Set-Cookie` included HttpOnly and SameSite. It did not include Secure on http://localhost:8787/. The cookie value was not stored.
Evidence: `pnpm typecheck` passed. `pnpm test` passed 28 tests. Local sign-in 200, role admin, sign-out 200, no active session afterward.
Role checks: `pnpm test` covers a missing session (`401`), a Viewer company write (`403`, stored companies unchanged), a Manager company create (`201`), `SYSTEM` writes for Manager and Admin (`403`), a revoked session (`401`), and unavailable Identity (`503`). Two concurrent Admin self-demotions returned `200` and `409`. D1 kept one of those Admins active and one `auth-audit` row for the successful change. Deactivating the last active Admin returned `409` and left that account active.
Remaining findings: The session UI is not part of the role-check commit.
