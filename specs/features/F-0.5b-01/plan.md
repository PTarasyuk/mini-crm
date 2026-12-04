# Plan F-0.5b-01

Apply file changes in the order below. For an interface change, review the contract and its acceptance cases before implementation.

### T-0.5b-01 Check auth dependencies and start the verification report

- [GENERATE] apps/crm-monolith/package.json and pnpm-lock.yaml — Install better-auth and the auth CLI in the monolith workspace with --save-exact as shown in T-0.5b-01.
- [COPY] specs/security/verification-report.md — Use the complete initial report in T-0.5b-01. Record pnpm list output under Installed versions and the completed test under Evidence.

### T-0.5b-02 Add Better Auth and Identity schema to the monolith

- [AI] apps/crm-monolith/src/auth/{options,auth,cli-config,invitations}.ts, apps/crm-monolith/scripts/bootstrap-local-admin.ts and apps/crm-monolith/test/auth.workerd.test.ts — Return complete files. Use the task references for the shared options, runtime factory and local bootstrap.
- [GENERATE] apps/crm-monolith/package.json and pnpm-lock.yaml — Install tsx with the task command.
- [GENERATE] apps/crm-monolith/src/auth/schema.ts — Run the installed auth CLI with pnpm exec auth generate and the documented output path. Review the schema and generate SQL with Drizzle Kit.
- [AI] apps/crm-monolith/drizzle.config.ts — Append ./src/auth/schema.ts to the schema array after Activities.
- [AI] apps/crm-monolith/src/index.ts — Import the factory after Hono. Mount GET and POST /api/auth/* after health and before the domain routes.
- [EDIT] apps/crm-monolith/wrangler.jsonc — Add nodejs_compat after compatibility_date; keep the existing date and DB binding.
- [EDIT] apps/crm-monolith/tsconfig.json — Append scripts/bootstrap-local-admin.ts to include.
- [COPY] apps/crm-monolith/.dev.vars.example — Use the complete file in T-0.5b-02. Create the local .dev.vars with the actual secret and keep it out of Git.

## Verification
- T-0.5b-01: Record exact package versions and confirm the initial typecheck.
- T-0.5b-02: Verify login, logout, expiry, revocation and invitation-only registration in workerd.
