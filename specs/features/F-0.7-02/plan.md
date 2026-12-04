# Plan F-0.7-02

Apply file changes in the order below. For an interface change, review the contract and its acceptance cases before implementation.

### T-0.7-03 Cascade archives in bounded Deal chunks

- [AI] apps/crm-deals/src/events/company-consumer.ts, company-projection.ts and test/company-archive.workerd.test.ts — Return complete files for version checks, chunks, and replay.
- [AI] apps/crm-deals/src/deal-service.ts — In the conditional SQL for create and reopen, check for the absence of an ARCHIVED snapshot before committing.
- [AI] apps/crm-deals/src/index.ts — In the default export, add the Deals queue handler after fetch. Keep the named DealsRpc export.
- [AI] apps/crm-deals/src/events/company-projection-schema.ts and apps/crm-deals/drizzle.config.ts — Define the projection and append its path to the schema array.
- [GENERATE] apps/crm-deals/migrations/*_deals_company_projection.sql and its Drizzle metadata — Run the generate and local apply commands shown in T-0.7-03.

### T-0.7-04 Persist SYSTEM audit events and refresh Timeline

- [AI] apps/crm-activities/src/events/audit-consumer.ts and test/audit.workerd.test.ts — Return complete files covering the guard, commit, and ack.
- [AI] apps/crm-activities/src/index.ts — Register the queue handler after fetch in the default export.
- [AI] apps/crm-gateway/src/ui/activities/ActivityTimeline.tsx — Between the start of the request and the final result, add PENDING and bounded polling.
- [AI] apps/crm-activities/src/events/audit-schema.ts and apps/crm-activities/drizzle.config.ts — Define the dedupe table, adapt the existing activity audit schema as needed, and append the new path to the schema array.
- [GENERATE] apps/crm-activities/migrations/*_activities_event_audit.sql and its Drizzle metadata — Run the generate, local apply, and migration checks shown in T-0.7-04.

## Verification
- T-0.7-03: Verify a fixture with 21 open deals and one WON deal.
- T-0.7-04: Verify duplicate delivery leaves one audit record and no premature ack.
