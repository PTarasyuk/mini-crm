# Requirements Traceability Matrix

## v0.0

| ID | Feature | Acceptance criterion, rule or contract | Required verification | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| AC-0.0-01 | [F-0.0-01](../features/F-0.0-01/spec.md) | Show the local Worker health result. | T-0.0-02: workerd GET returns 200 and the health fixture. | Passed | `pnpm test`: `returns the health response` in `apps/crm-monolith/test/health.workerd.test.ts`. CI: https://github.com/PTarasyuk/mini-crm/actions/runs/47187770018 |
| AC-0.0-02 | [F-0.0-02](../features/F-0.0-02/spec.md) | Check the connection with a keyboard and retry after failure. | T-0.0-04: browser success, offline error and successful retry. | Passed | On main, http://localhost:8787/ shows `Worker is responding`, offline shows `Connection failed. Try again.`, and retry succeeds. The Check connection control is a focusable button. |
| CT-0.0-01 | [F-0.0-01](../features/F-0.0-01/spec.md) | Health HTTP method and response. | T-0.0-02: GET /api/health/live returns 200 with the expected JSON; POST returns 404. | Passed | `pnpm test`: GET returns 200 and `{"ok":true}`; POST returns 404. CI: https://github.com/PTarasyuk/mini-crm/actions/runs/47187770018 |

## v0.1

| ID | Feature | Acceptance criterion, rule or contract | Required verification | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| AC-0.1-01 | [F-0.1-01](../features/F-0.1-01/spec.md) | Create and update a company that survives restart. | T-0.1-02: create, list and patch; T-0.1-04: check persistence after restart. | Passed | Browser at http://localhost:8787/: created Form North with tax ID `form-220`, renamed it to Form East, reloaded the page, and restarted the Worker. Form East remained in the list. CI: https://github.com/PTarasyuk/mini-crm/actions/runs/47194036302 |
| AC-0.1-02 | [F-0.1-02](../features/F-0.1-02/spec.md) | Use the Company form with a keyboard and recover from a duplicate. | T-0.1-04: save succeeds; on 409 the form retains input and shows a tax ID error. | Passed | The form kept Name `Form Duplicate`, Tax ID `FORM-220`, and City `Odesa` after 409 and showed `Tax ID already exists` on the tax ID field. Add company was disabled while the request was in progress. A blocked company request showed `Could not load companies`, and the next reload listed the companies again. CI: https://github.com/PTarasyuk/mini-crm/actions/runs/47194036302 |
| BR-0.1-01 | [F-0.1-01](../features/F-0.1-01/spec.md) | Normalized nonblank tax IDs are unique; blank values stay NULL. | T-0.1-02: concurrent duplicate yields one 201 and one 409; two blank values persist as NULL. | Passed | `pnpm test`: concurrent `same-2` returns 201 and 409 with one saved row; omitted and blank tax IDs persist as NULL. `curl`: POST Demo Company `DEMO-001` returns 201, the repeat returns 409, and GET lists the company. |
| CT-0.1-01 | [F-0.1-01](../features/F-0.1-01/spec.md) | Company HTTP routes and error envelope. | T-0.1-02/03: compare GET, POST and PATCH statuses and JSON with OpenAPI, including documented errors. | Passed | Local Worker versus `contracts/http/openapi.json`: GET 200, POST 201, duplicate taxId 409, blank name 400, PATCH 200 with version 2, missing UUID 404, non-UUID 400. `pnpm test`: `returns the contract envelope when D1 is unavailable` returns 503 with `code`, `message`, and `correlationId`. CI: https://github.com/PTarasyuk/mini-crm/actions/runs/47194036302 |

## v0.2

| ID | Feature | Acceptance criterion, rule or contract | Required verification | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| AC-0.2-01 | [F-0.2-01](../features/F-0.2-01/spec.md) | Add a Contact and select its primary status. | T-0.2-01/02: apply the contact migration; create, list and select a primary Contact. | Passed | Local D1 applied `0001_contacts.sql` and rejected an orphan `company_id`. `pnpm test`: `creates, lists, and selects one primary contact` returns POST 201 and PATCH 200. CI: https://github.com/PTarasyuk/mini-crm/actions/runs/47199723538 |
| AC-0.2-02 | [F-0.2-02](../features/F-0.2-02/spec.md) | Keep the contact table scoped to the selected Company. | T-0.2-03/04: switch companies during an in-flight read and check that the old list is absent. | Pending | Pending |
| BR-0.2-01 | [F-0.2-01](../features/F-0.2-01/spec.md) | At most one primary Contact belongs to a Company. | T-0.2-02: concurrent selection and foreign Contact rejection; verify stored flags. | Passed | `pnpm test`: two concurrent primary requests leave one `is_primary = 1` row. A foreign contact returns 404 and the stored primary stays unchanged. CI: https://github.com/PTarasyuk/mini-crm/actions/runs/47199723538 |
| CT-0.2-01 | [F-0.2-01](../features/F-0.2-01/spec.md) | Contact HTTP routes and primary selection. | T-0.2-02: compare success responses with OpenAPI; foreign Contact returns 404 and keeps the previous primary. | Passed | `pnpm test` versus `contracts/http/openapi.json`: GET 200, POST 201, PATCH primary 200 with `isPrimary: true`, invalid input 400, missing company and foreign contact 404, unique-index conflict 409 `PRIMARY_CONFLICT`. CI: https://github.com/PTarasyuk/mini-crm/actions/runs/47199723538 |
