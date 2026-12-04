# Plan F-0.7-01

Apply file changes in the order below. For an interface change, review the contract and its acceptance cases before implementation.

### T-0.7-01 Name the events and queue topology

- [COPY] contracts/events/contract.md — Use the complete contract in T-0.7-01.
- [AI] packages/crm-contracts/src/events/envelope.ts, registry.ts and test/events.test.ts — Return complete files for the v1 schemas, UUID, and schemaVersion validation.
- [EDIT] apps/crm-{directory,deals,activities}/wrangler.jsonc — Add queues after d1_databases and before the final closing brace. Configure the producers, consumers, and DLQ pairs for each owner.
- [GENERATE] apps/crm-{directory,deals,activities}/worker-configuration.d.ts — Refresh the Wrangler declarations after adding the local queue bindings.
- [AI] packages/crm-contracts/src/events/index.ts — Export the public envelope and registry API.
- [EDIT] packages/crm-contracts/package.json, the three domain Worker manifests, and pnpm-lock.yaml — Add the ./events export and direct dependencies as shown in T-0.7-01.

### T-0.7-02 Commit domain changes and outbox rows atomically

- [COPY] docs/decisions/0004-outbox.md — Save the full ADR before implementing the outbox.
- [EDIT] contracts/http/openapi.json — Add the archive route to paths after the Company routes.
- [AI] apps/crm-directory/src/outbox/schema.ts, outbox/store.ts and apps/crm-deals/src/outbox/schema.ts, outbox/store.ts — Return complete files with unique eventId and transitionKey and one delivery per destination queue.
- [AI] apps/crm-directory/drizzle.config.ts and apps/crm-deals/drizzle.config.ts — Append ./src/outbox/schema.ts to the schema arrays.
- [GENERATE] apps/crm-directory/migrations/*_directory_outbox.sql and apps/crm-deals/migrations/*_deals_outbox.sql — Run the drizzle-kit --name commands shown in this task.
- [AI] apps/crm-directory/src/company-routes.ts — Add the archive operation after PATCH with 202 and 200 responses.
- [GENERATE] packages/crm-contracts/src/http/openapi.ts — Regenerate it from contracts/http/openapi.json using the existing OpenAPI CLI command after this HTTP change.

## Verification
- T-0.7-01: Validate canonical event fixtures and reject unsupported schema versions.
- T-0.7-02: Verify first archive, repeated archive, and atomic rollback after a failed batch.
