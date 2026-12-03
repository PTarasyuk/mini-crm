# Feature F-0.1-02

Scope: A company is saved in D1 and survives reload and restart.
Negative case: Duplicate normalized tax IDs return 409. Bad input returns 400.

## User Stories

<!-- Add the approved user stories before implementation. State the actor, action, and value. -->

## Acceptance
- T-0.1-03: Compare status codes and JSON responses against the running Worker.
- T-0.1-04: Create and edit a company through the form, then reload and restart to verify storage.

## Contract check

Compared the local Worker with `contracts/http/openapi.json`:

- GET `/api/directory/companies` returns 200 and a Company array.
- POST `{"name":" Contract North ","taxId":" ct-101 ","city":" Kyiv "}` returns 201. The stored name is trimmed, `taxId` is `CT-101`, `status` is `ACTIVE`, and `version` is 1.
- A second POST with `taxId` `CT-101` returns 409 `DUPLICATE_TAX_ID` with `message` and `correlationId`.
- A blank name and an unknown field each return 400 `INVALID_INPUT`. The blank name includes `fieldErrors.name`.
- PATCH of the created company returns 200, keeps `taxId`, and increments `version` to 2. GET then includes that company.
- PATCH of a missing UUID returns 404 `NOT_FOUND`. A non-UUID path returns 400 with `fieldErrors.companyId`. An empty PATCH body returns 400.
- `pnpm test` covers the 503 envelope in `returns the contract envelope when D1 is unavailable`: `STORE_UNAVAILABLE`, `Company data is unavailable`, and `correlationId`.
