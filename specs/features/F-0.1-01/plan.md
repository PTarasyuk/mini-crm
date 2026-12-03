# Plan F-0.1-01

Apply file changes in the order below. For an interface change, review the contract and its acceptance cases before implementation.

### T-0.1-01 Create the Company schema and first migration

- [AI] apps/crm-monolith/drizzle.config.ts and apps/crm-monolith/src/directory/schema.ts — Create both files before SQL generation. Use the complete reference in T-0.1-01 to review the schema and configuration.
- [GENERATE] apps/crm-monolith/migrations/*_companies.sql and migrations/meta/ — Run Drizzle Kit generate --name companies. Apply the generated SQL through Wrangler.
- [EDIT] apps/crm-monolith/package.json and pnpm-lock.yaml — Use pnpm add to record runtime and development dependencies in the appropriate sections.

### T-0.1-02 Implement Company API and conflict handling

- [COPY] contracts/http/openapi.json — Save the complete OpenAPI file in T-0.1-02 before implementing Company routes.
- [AI] apps/crm-monolith/src/directory/company-input.ts — Create Zod input schemas for name, nullable taxId and city, and normalize the tax ID.
- [AI] apps/crm-monolith/src/directory/company-service.ts and apps/crm-monolith/src/directory/company-routes.ts — Implement GET, POST, and PATCH for D1 with validation, missing-record, conflict, and concurrent-write handling.
- [AI] apps/crm-monolith/src/index.ts — Import createCompanyRoutes after Hono. Mount it after the health route and before export default app.
- [AI] apps/crm-monolith/test/companies.workerd.test.ts — Cover creation, reading, editing, and two concurrent create requests.
- [AI] apps/crm-monolith/vitest.config.ts and apps/crm-monolith/test/apply-migrations.ts — Configure the test runner to load and apply the SQL migrations to test D1.
- [EDIT] apps/crm-monolith/tsconfig.json — Use the complete JSON replacement to include the Node types and Drizzle config.
- [GENERATE] apps/crm-monolith/package.json and pnpm-lock.yaml — Run pnpm --dir apps/crm-monolith add -D @types/node@24 before running the tests.

## Verification
- T-0.1-01: Apply the migration twice to local DB. The second apply finds no pending migration.
- T-0.1-02: Use curl against /api/directory/companies and rerun workerd tests.
