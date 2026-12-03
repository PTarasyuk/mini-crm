# Requirements Traceability Matrix

## v0.0

| ID | Feature | Acceptance criterion, rule or contract | Required verification | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| AC-0.0-01 | [F-0.0-01](../features/F-0.0-01/spec.md) | Show the local Worker health result. | T-0.0-02: workerd GET returns 200 and the health fixture. | Passed | `pnpm test`: `returns the health response` in `apps/crm-monolith/test/health.workerd.test.ts`. CI: https://github.com/PTarasyuk/mini-crm/actions/runs/47187770018 |
| AC-0.0-02 | [F-0.0-02](../features/F-0.0-02/spec.md) | Check the connection with a keyboard and retry after failure. | T-0.0-04: browser success, offline error and successful retry. | Passed | On main, http://localhost:8787/ shows `Worker is responding`, offline shows `Connection failed. Try again.`, and retry succeeds. The Check connection control is a focusable button. |
| CT-0.0-01 | [F-0.0-01](../features/F-0.0-01/spec.md) | Health HTTP method and response. | T-0.0-02: GET /api/health/live returns 200 with the expected JSON; POST returns 404. | Passed | `pnpm test`: GET returns 200 and `{"ok":true}`; POST returns 404. CI: https://github.com/PTarasyuk/mini-crm/actions/runs/47187770018 |
