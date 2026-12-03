# Plan F-0.2-01

Apply file changes in the order below. For an interface change, review the contract and its acceptance cases before implementation.

### T-0.2-01 Add contacts and its database invariant

- [AI] apps/crm-monolith/src/directory/schema.ts — After companies, add the complete contacts export with its foreign key and partial unique index. Add the required imports at the top.
- [GENERATE] apps/crm-monolith/migrations/*_contacts.sql and migrations/meta/ — Run drizzle-kit generate --name contacts. Keep the already applied companies SQL migration unchanged.

### T-0.2-02 Add contact API and primary selection

- [EDIT] contracts/http/openapi.json — In paths, add contacts GET, POST, and primary PATCH after the individual company path. In components.schemas, add Contact and CreateContact after Company.
- [AI] apps/crm-monolith/src/directory/contact-service.ts, contact-routes.ts — Return complete files for contacts, atomic primary selection, and companyId validation.
- [AI] apps/crm-monolith/src/index.ts — Import contact routes alongside the Company routes. Mount them after the Company routes and before export default app.
- [AI] apps/crm-monolith/test/contacts.workerd.test.ts — Return a complete test covering two concurrent primary requests and a contact belonging to a different company.

## Verification
- T-0.2-01: Apply the migration to seeded v0.1 local D1 and reject orphan contacts.
- T-0.2-02: Run the contact tests and compare resulting primary flags per company.
