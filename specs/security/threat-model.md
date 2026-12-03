# Mini-CRM Threat Model

Assets: user sessions, identity records, CRM records, and audit entries.
Actors: anonymous visitor, Viewer, Manager, Admin, and operator.
Trust boundaries: browser to HTTP API, Worker to D1.
After v0.6: Gateway to private bindings, with a separate Identity D1.

Controls below stay planned until the release that implements them. The v0.4 Timeline check is recorded separately: a `SYSTEM` row is shown without a change control, and a client request that creates or completes a `SYSTEM` activity already returns `403` `FORBIDDEN` without changing the stored row.

Archive flow review:

| Boundary | Asset or risk | Owner | Planned verification |
| --- | --- | --- | --- |
| Browser to HTTP API | Session cookie and a cross-site write | Identity owner | Verify cookie and request origin behavior in T-0.5b-01 and T-0.5b-02. |
| HTTP API to archive command | Unauthorized actor changes Company state | RBAC owner | In v0.7, compare anonymous, Viewer, Manager and Admin outcomes and inspect denied writes. |
| Directory to D1 | Untrusted values and partial domain/outbox write | Directory owner | Review parameter binding and verify rollback and repeated archive in T-0.7-02. |
| Queues to Deals and Activities | Invalid or duplicate events alter state or duplicate audit | Consumer owners | Verify schema handling, commit before acknowledgement and deduplication in T-0.7-03 and T-0.7-04. |

| Scenario | Protection | Check |
| --- | --- | --- |
| Missing or revoked session | Reject protected actions | 401 |
| Viewer attempts a write | Check role on the server | 403 |
| Edit a SYSTEM audit entry | Refuse at the API boundary | 403 |
| Deactivate the last Admin | Atomic store condition | 409 |

Test with synthetic data. Record each finding and its owner. Logs keep request and event identifiers, a status, or an error code. Leave cookies, tokens, contact data, and full request bodies out of the evidence.

| Boundary and owner | Risk and check | Evidence |
| --- | --- | --- |
| Browser to session and API · session owner | The browser can send a cookie with a request started by another site. In v0.5b, compare the cookie attributes and the way the server checks the request origin or the CSRF protection. Check an allowed request and a third-party request separately. CORS decides who can read the response in the browser. Treat CSRF according to whether the record changed. | Planned. Test-session behavior and the data state before and after. |
| API to the archive command · RBAC owner | In v0.5b, check server authorization on an available write. In v0.7, repeat the check for archive: a missing or revoked session returns 401, a Viewer returns 403, and Manager and Admin have the allowed action. | Planned. Statuses and confirmation that after a refusal the Company and the outbox are unchanged. |
| Directory to D1 · Directory owner | Use bound parameters for values from the request. SQL then receives the value separately from the statement structure. For an allowed archive, check the atomic write of the Company and the outbox, and a repeat that does not create a second event. | Planned. Query review and the T-0.7-02 result with the row count. |
| Queue to Deals / Activities · consumer owners | Check the message schema and handle a repeat with the same eventId. After the repeat, the deal state WON is kept, the SYSTEM audit remains one record, and delivery is acknowledged after the write. | Planned. Results of T-0.7-03 and T-0.7-04 and diagnostics with correlationId and eventId. |
