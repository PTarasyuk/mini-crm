# Plan F-0.6-01

Apply file changes in the order below. For an interface change, review the contract and its acceptance cases before implementation.

### T-0.6-01 Create four Worker packages and split local data

- [AI] scripts/prepare-workers.mjs — Have AI create the local scaffold generator from the complete reference in T-0.6-01. Review its generated TypeScript configuration and test setup before running the generator.
- [GENERATE] apps/crm-{gateway,directory,deals,activities}/{package.json,tsconfig.json,wrangler.jsonc,drizzle.config.ts,vitest.config.ts,test/apply-migrations.ts} — Run node scripts/prepare-workers.mjs. Review the scaffolds. If an existing TypeScript file needs adaptation, use the task prompt to update that file.
- [AI] apps/crm-{directory,deals,activities}/src/schema.ts and scripts/split-fixture.mjs — Create schemas based on the previous files and ownership boundaries. Generate a local migration script for synthetic data.
- [GENERATE] apps/crm-gateway/src/auth/schema.ts — Copy the existing Better Auth CLI output with the command in T-0.6-01. Keep the monolith copy until the switch is verified.
- [GENERATE] migrations/ in the three domain Workers and apps/crm-gateway/migrations/identity/ — Run drizzle-kit generate for each store. Run wrangler types for each Worker after configuring its bindings.
- [EDIT] docs/architecture/database-per-service.md — Append a Verification section after Migration. Record the actual reconciliation results for all four databases.

### T-0.6-02 Move the HTTP entry and configure services

- [AI] apps/storybook/src/stories/{ContactsTable,DealsBoard,ActivityTimeline}.stories.tsx — Replace moved component imports with relative paths into apps/crm-gateway/src/ui/. Preserve their synthetic fixtures and the keyboard smoke story ID.
- [EDIT] apps/storybook/package.json and pnpm-lock.yaml — Record direct npm dependencies of the Storybook import graph and verify the static build in T-0.6-02.
- [AI] apps/crm-gateway/src/index.ts and src/auth/auth.ts — Return the complete Gateway entry point and the migrated auth factory using IDENTITY_DB.
- [MOVE] apps/crm-monolith/index.html, web/main.tsx and src/ui/ — Move the files to the matching paths under apps/crm-gateway/. Use the task prompt to fix TypeScript imports after moving them.
- [AI] apps/crm-directory/src/index.ts, apps/crm-deals/src/index.ts, apps/crm-activities/src/index.ts — Return complete private entry points with RPC and without public HTTP access.
- [EDIT] apps/crm-gateway/wrangler.jsonc — Add services and assets from the T-0.6-02 block before the final closing brace.
- [MOVE] apps/crm-monolith/src/{directory,deals,activities}/* — Move each domain's contents into the corresponding Worker's src/ directory. Its schema.ts was handled separately in T-0.6-01. Use the task prompt to check and adjust the TypeScript route and service imports.
- [EDIT] stryker.config.json and tests/mutation/deal-stage-policy.test.ts — Point mutate and the source import to apps/crm-deals/src/deal-stage-policy.ts.

## Verification
- T-0.6-01: Compare stable IDs, relationships, counts and hashes before switching.
- T-0.6-02: Check that Gateway is the only HTTP entry and Identity is bound only there.
