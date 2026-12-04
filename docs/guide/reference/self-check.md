# Self-check by version {#self-check}

Write your own prediction first. Then compare it with the explanation and run the named check. Confirmation is an observable response, a data state, or a test result in a specific task.

## v0.0 · The first health check {#self-check-v0-0}

- **Prediction.** Before the route exists, `GET /api/health/live` returns `404`. After it exists, the same request returns `200` and `{"ok":true}`. `POST` on that path is expected to return `404`.
- **Reason.** Hono first finds no handler, and after the change it finds one for `GET`. Offline in the browser means the network request failed, while `404` is a response from the server.
- **Evidence.** In `T-0.0-02`, show that the test first fails because of the status and passes after the implementation. In `T-0.0-04`, reproduce the offline message and a successful check afterward.

## v0.1 · Concurrent taxId {#self-check-v0-1}

- **Prediction.** Both `SELECT` queries can see that the row does not exist yet. For identical normalized IDs, the database keeps one row. The clients receive one `201` and one `409` regardless of which request wins.
- **Reason.** There is a gap between the read and the write where another request can pass. The unique index is applied at the write. Blank values are normalized to `NULL`, and this index allows several rows for it.
- **Evidence.** In `T-0.1-02`, compare both statuses and the row count for the normalized ID. Separately check that two Companies without a taxId are created.

## v0.2 · Primary contact and switching Company {#self-check-v0-2}

- **Prediction.** A Contact of another Company returns `404`. The current primary is kept. If the clear and the assignment run separately, a failure between them can leave the Company without a primary.
- **Reason.** The ownership check rejects a foreign Contact before the write. An atomic batch protects both changes from partial application, and the index limits how many primary contacts there are. Cache keys that include `companyId` separate the data sets in the browser.
- **Evidence.** In `T-0.2-02`, compare the `404` and the `isPrimary` value in D1. In `T-0.2-03`, switch during a request and check that a late response stays in its own Company's cache or is cancelled, and that the screen shows the contacts of the selected Company.

## v0.3 · Deal graph and concurrent write {#self-check-v0-3}

- **Prediction.** The graph rule rejects `WON → QUALIFICATION`. Of two identical concurrent transitions from the same starting state, only one write changes the deal, and a repeat or a conflict returns `409`.
- **Reason.** A pure function can check a pair of states without D1. The concurrent write also depends on a conditional operation on the current row.
- **Evidence.** In `T-0.3-02`, run the forbidden-pair test and the Worker check. For the race, compare the responses and the final `stage` and `version`. Check that the version increased once.

## v0.4 · Next action and immutable audit {#self-check-v0-4}

- **Prediction.** An open `TASK` without `dueAt` is a next action. A completed `TASK` with a date is not an open next action. An attempt to change `SYSTEM` returns `403`.
- **Reason.** The invariant depends on the Activity type and state. The audit protection runs on the server route.
- **Evidence.** In `T-0.4-02`, compare the indicator for both `TASK` cases. In `T-0.4-01`, check the `403` and the previous `SYSTEM` content after the request.

## v0.5a · Module boundaries {#self-check-v0-5a}

- **Prediction.** A direct import of the Directory schema ties Deals to Directory's internal tables and structure. A schema change can require a change in Deals.
- **Reason.** The public port records the operations and results that are needed. Directory decides how to store its own data.
- **Evidence.** In `T-0.5a-01`, compare an allowed port import with the refusal for a direct import. In `T-0.5a-02`, repeat the same HTTP scenario before and after the move and record the actual result in the pull request.

## v0.5b · Server-side role check {#self-check-v0-5b}

- **Prediction.** A Viewer with a valid session can try to send a command directly, even when the UI has no button. The server returns `403`. After the session is revoked, a protected request returns `401`. After two concurrent changes, at least one active Admin remains.
- **Reason.** The server checks identity and permission separately for every command. An atomic condition during the write protects the last Admin.
- **Evidence.** In `T-0.5b-03`, run a protected write as Viewer directly and check that the data keeps its state. Separately check the concurrent Admin changes. In `T-0.5b-02`, repeat the request with a revoked session.

## v0.6 · Batch RPC and readiness {#self-check-v0-6}

- **Prediction.** An RPC call for every deal increases the number of calls together with the page size. When a required database fails, Gateway can still be alive, while readiness reports that it is not ready.
- **Reason.** A batch removes duplicate IDs and splits the rest by the parameter limit. Liveness answers for Gateway itself, and readiness checks its dependencies.
- **Evidence.** In `T-0.6-03`, check an empty batch, duplicates, and a batch that exceeds one batch's limit. In `T-0.6-04`, compare `/api/health/live` and `/api/health/ready` when a dependency fails.

## v0.7 · Acknowledge after commit {#self-check-v0-7}

- **Prediction.** If the Worker calls `ack` and then stops before the write, the archive can be visible without the matching audit in Timeline. If the failure happens after commit and before `ack`, a repeat delivery should leave the same one `SYSTEM` record.
- **Reason.** Acknowledgement finishes delivery of the message. The audit and the processed `eventId` marker are written together, so a repeat after commit can be recognized.
- **Evidence.** In `T-0.7-04`, simulate a failure before commit, repeat delivery of the same ID, and count the `SYSTEM` records for that event after a successful run.
