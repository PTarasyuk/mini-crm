# Plan F-0.5a-01

Apply file changes in the order below. For an interface change, review the contract and its acceptance cases before implementation.

### T-0.5a-01 Add ownership documentation and an import check

- [COPY] docs/architecture/bounded-contexts.md — Use the complete file in T-0.5a-01.
- [COPY] scripts/check-module-boundaries.mjs — Use the complete script in T-0.5a-01.
- [EDIT] .github/workflows/ci.yml — Add node scripts/check-module-boundaries.mjs after pnpm typecheck and before pnpm test.
- [COPY] docs/decisions/0002-module-boundaries.md — Use the complete ADR documenting one Worker and three domain ports.
- [AI] specs/fixtures/forbidden-import/deals/bad.ts — Create a synthetic TypeScript fixture that imports the private Directory schema. The boundary check must reject it with exit code 1.

### T-0.5a-02 Move use cases individually

- [AI] apps/crm-monolith/src/directory/public-port.ts — Add the required Directory public port after the existing lookup exports.
- [AI] apps/crm-monolith/src/deals/public-port.ts and apps/crm-monolith/src/activities/public-port.ts — Return complete public export files for both modules.
- [AI] apps/crm-monolith/src/deals/deal-service.ts and apps/crm-monolith/src/activities/activity-service.ts — In the import sections, replace direct imports of other modules with public-port imports. Move one use case per PR.

## Verification
- T-0.5a-01: Run the script on the repo and on the provided forbidden-import fixture.
- T-0.5a-02: Run module-boundary checks alongside the previous release smoke tests.
