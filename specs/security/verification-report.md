# Auth Runtime Verification

Checked revision: Pending
Installed versions: better-auth@1.7.29, auth@1.7.29, drizzle-orm@0.45.4, hono@4.13.23, wrangler@4.170.0. `pnpm --dir apps/crm-monolith exec auth --version` printed 1.7.29.
Runtime: local workerd and protected preview if available.
Typecheck: Passed. `pnpm typecheck` completed for @crm/monolith.
CLI schema generation and SQL review: Pending
Local D1 migrations (apply and list): Pending
First local Admin and Worker login: Pending
Invitation, logout, expiry, revocation and deactivation: Pending
Session and cookie behavior: Pending
Evidence: `pnpm typecheck` passed after installing better-auth@1.7.29 and auth@1.7.29 with --save-exact.
Remaining findings: Pending
