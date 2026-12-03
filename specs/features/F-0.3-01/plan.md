# Plan F-0.3-01

Apply file changes in the order below. For an interface change, review the contract and its acceptance cases before implementation.

### T-0.3-01 Add the Deal schema and its Directory validation

- [AI] apps/crm-monolith/src/deals/schema.ts and apps/crm-monolith/drizzle.config.ts — Create the Deals schema and update the schema array to include Directory and Deals. Review both against the complete references in T-0.3-01.
- [AI] apps/crm-monolith/src/directory/public-port.ts and apps/crm-monolith/src/deals/deal-references.ts — Return complete files for validating ACTIVE status and contact ownership.
- [GENERATE] apps/crm-monolith/migrations/*_deals.sql and migrations/meta/ — Run drizzle-kit generate --name deals.

### T-0.3-02 Enforce stage transitions

- [EDIT] contracts/http/openapi.json — Append /api/deals and /api/deals/{dealId}/stage to paths. Append Deal, CreateDeal, and ChangeStage to components.schemas.
- [AI] apps/crm-monolith/src/deals/deal-service.ts, deal-routes.ts and test/deals.workerd.test.ts — Return complete state-transition files and tests for 409, 422, and repeated requests.
- [AI] apps/crm-monolith/src/index.ts — Import the Deal routes after Directory. Mount them after the contact routes and before export default app.
- [AI] apps/crm-monolith/src/deals/deal-stage-policy.ts and tests/mutation/deal-stage-policy.test.ts — Return the complete stage graph and its 25 cases. Review both against the full references in T-0.3-02.
- [EDIT] apps/crm-monolith/src/deals/deal-service.ts — Import isStageEdgeAllowed near the Deals imports and use it in the existing stage check. Preserve other validations and errors.
- [COPY] vitest.mutation.config.mts, stryker.config.json and .github/workflows/mutation.yml — Save the full files in T-0.3-02.
- [EDIT] .github/workflows/ci.yml — Immediately after pnpm test in jobs.verify.steps, run the Node unit tests with the separate Vitest config.
- [EDIT] .gitignore — Append .stryker-tmp/ at the end. Keep the existing coverage/ rule.
- [GENERATE] package.json, pnpm-lock.yaml and coverage/mutation/ — Install the exact dev dependencies and run the two documented commands. Keep mutation reports out of Git.

## Verification
- T-0.3-01: Apply migration and map absent or archived company to 422.
- T-0.3-02: Run positive tests and prove that WON remains terminal.
