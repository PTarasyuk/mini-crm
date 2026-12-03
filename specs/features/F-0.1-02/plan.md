# Plan F-0.1-02

Apply file changes in the order below. For an interface change, review the contract and its acceptance cases before implementation.

### T-0.1-03 Verify the Company HTTP contract

- [EDIT] specs/features/F-0.1-02/spec.md — Record the local HTTP conformance check after the Acceptance section.
- [EDIT] specs/verification/rtm.md — In v0.1, update Company HTTP evidence after CI and browser evidence after T-0.1-04.

### T-0.1-04 Build the Company list and form

- [AI] apps/crm-monolith/src/ui/directory/CompanyDirectory.tsx and apps/crm-monolith/src/ui/directory/company-api.ts — Create the list, form, and fetch client from the actual Company API contract.
- [AI] apps/crm-monolith/web/main.tsx — Import CompanyDirectory after HealthScreen. In createRoot(...).render(...), replace the single element with a fragment containing both components.
- [EDIT] README.md — In Run locally, add the local migration command and company creation step before Verify. In docs/releases/v0.1.md, replace the Demo line with the restart result.

## Verification
- T-0.1-03: Compare status codes and JSON responses against the running Worker.
- T-0.1-04: Create and edit a company through the form, then reload and restart to verify storage.
