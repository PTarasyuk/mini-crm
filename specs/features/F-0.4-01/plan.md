# Plan F-0.4-01

Apply file changes in the order below. For an interface change, review the contract and its acceptance cases before implementation.

### T-0.4-01 Add the activity store and API

- [EDIT] contracts/http/openapi.json — Append Activities GET, POST and complete to paths. Describe the optional companyId query filter on GET /api/activities.
- [AI] apps/crm-monolith/src/activities/schema.ts and apps/crm-monolith/drizzle.config.ts — Create the Activities schema and add its path last in the schema array. Use the complete references in T-0.4-01 to review the result.
- [AI] apps/crm-monolith/src/activities/activity-service.ts, activity-routes.ts and test/activities.workerd.test.ts — Return complete files for writable NOTE and TASK and immutable SYSTEM entries.
- [AI] apps/crm-monolith/src/index.ts — Mount Activities after Deals and before export default app.
- [GENERATE] apps/crm-monolith/migrations/*_activities.sql and migrations/meta/ — Run drizzle-kit generate --name activities.
- [GENERATE] packages/crm-contracts/src/http/openapi.ts — Regenerate it from contracts/http/openapi.json using the existing OpenAPI CLI command after this HTTP change.

### T-0.4-02 Calculate the next step in batches

- [EDIT] contracts/http/openapi.json — In components.schemas.Deal, document the next-step flag before implementing its response.
- [AI] apps/crm-monolith/src/activities/next-step.ts — Return the complete batched lookup for an open TASK.
- [AI] apps/crm-monolith/src/deals/deal-service.ts — In listDeals, run one batched next-step lookup after reading the page and before returning it.
- [GENERATE] packages/crm-contracts/src/http/openapi.ts — Regenerate it from contracts/http/openapi.json using the existing OpenAPI CLI command after this HTTP change.

## Verification
- T-0.4-01: Apply the local migration, verify the companyId filter with two companies, and prove that a SYSTEM entry cannot be edited.
- T-0.4-02: Test two companies with mixed activity types and completed tasks.
