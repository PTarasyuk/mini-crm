# Product requirements and how to check them {#requirements}

A user story says who does something and what value they get. Acceptance criteria say which result makes you accept the change. For each criterion, state the starting conditions, the action, and the expected result. For errors, also check the state after the request. For example, after `409`, another request with the same `taxId` has to leave one row in D1.

The examples below come from the current tasks. `CRM user` in the early versions means the person in the scenario. The server roles `Viewer`, `Manager`, and `Admin` appear in `v0.5b`. When you move a requirement into a repository file, write it in English.

## Where to store user stories

Store user stories in English in `specs/features/F-…/spec.md` for that feature. In `## User Stories`, describe the role, the action, and the value. In `## Acceptance`, record the criteria you can check. If there are several stories, group the criteria by story.

In `v0.0`, add the stories while you create the feature files in `T-0.0-03`. From [`v0.1`](../v0.1.md#v0-1), after you run the generator, fill in the section in `spec.md` before you give the AI the implementation prompt. A ready example for creating a Company is in `specs/features/F-0.1-01/spec.md` in task [`T-0.1-02`](../v0.1.md#t-0-1-02).

Save `spec.md` in Git together with the feature documents. In the GitHub Issue, state a short goal, the `Task ID`, and a link to this file. In the RTM, bind the requirement to a check, and after the run add the actual evidence.

## User stories and acceptance criteria

**[`v0.1`](../v0.1.md#v0-1) · Company and `taxId` · [`T-0.1-01`](../v0.1.md#t-0-1-01), [`T-0.1-02`](../v0.1.md#t-0-1-02)**

As a CRM user, I want to add a Company with a unique `taxId`, so the directory does not grow duplicates.

- A valid request creates a Company and returns `201`. The row is still there after the local Worker restarts.
- A request without a valid `name` returns `400`. Changing a missing Company returns `404`.
- Two concurrent requests with the same `taxId` after normalization return one `201` and one `409`. D1 keeps one row with that `taxId`.

**[`v0.2`](../v0.2.md#v0-2) · Primary Contact · [`T-0.2-01`](../v0.2.md#t-0-2-01), [`T-0.2-02`](../v0.2.md#t-0-2-02)**

As a CRM user, I want to choose a primary Contact for a Company, so I know whom to reach first.

- Choosing a new primary Contact clears the previous mark in the same transaction.
- A Contact of another Company returns `404`. The current primary Contact stays.
- After two concurrent requests, a Company has at most one row with `isPrimary = 1`. A partial unique index in D1 keeps that constraint.

**[`v0.3`](../v0.3.md#v0-3) · Deal transition · [`T-0.3-01`](../v0.3.md#t-0-3-01), [`T-0.3-02`](../v0.3.md#t-0-3-02)**

As a CRM user, I want to move a Deal only to an allowed state, so the pipeline shows the actual course of the deal.

- A Deal in `QUALIFICATION` with a positive amount moves to `PROPOSAL`, and its `version` increases.
- A repeated or forbidden transition returns `409`. `WON` stays a terminal state.
- Creating a Deal with an invalid Company reference returns `422`.

**[`v0.4`](../v0.4.md#v0-4) · Activity and Timeline · [`T-0.4-01`](../v0.4.md#t-0-4-01)–[`T-0.4-03`](../v0.4.md#t-0-4-03)**

As a CRM user, I want to see Activity history and complete a `TASK`, so I know which action a Company still needs.

- A created `NOTE` appears on the Timeline. After the last open `TASK` is completed, the next-action indicator updates for that Company.
- A user's attempt to change a `SYSTEM` record returns `403`. The audit record keeps its previous content.

**[`v0.5b`](../v0.5b.md#v0-5b) · Roles and sessions · [`T-0.5b-02`](../v0.5b.md#t-0-5b-02)–[`T-0.5b-04`](../v0.5b.md#t-0-5b-04)**

As an Admin, I want to invite users and revoke their sessions, so I can manage access to Mini-CRM.

- An invited user with a valid session can perform an operation their role allows. After the session is revoked, a protected request returns `401`.
- A `Viewer` attempt at a protected write returns `403`. When the Identity store is unavailable, the access check returns `503`.
- Deactivating the last active `Admin` returns `409`. Two concurrent requests leave at least one active `Admin`.

**`v0.7` · Asynchronous Company archive · `T-0.7-02`–`T-0.7-04`**

As a Manager, I want to archive a Company, so its open Deals are closed and the change appears in the audit.

- The first request returns `202/PENDING`. The Company change, one event, and the delivery rows are stored atomically.
- A repeat request returns `200` and keeps the previous number of events and delivery rows. Repeat delivery of the event leaves one `SYSTEM` row per `eventId`.
- In a check with 21 open Deals, processing goes in batches of up to 20. A Deal in `WON` keeps its state.

**`v1.0` · Isolation of `demo` and `write` · `T-1.0-02`**

As a demo visitor, I want to browse synthetic data, so I can look at the application. As an invited Manager, I want to work in `write`, so I can perform the operations I am allowed in my own environment.

- Allowed `GET` and `HEAD` work in `demo`. `POST` to an existing read route returns `405`. Public authentication, reset, and internal paths return `404`.
- An allowed change in `write` appears only in its data. During a private reset, reads and readiness in `demo` return `503`. `write` data does not change.

## Mini-SRS

An SRS, or software requirements specification, describes system behavior and the constraints used to check it. Below is a shortened example for archive and environment isolation. The labels `FR` and `NFR` are example identifiers. In the guide, bind requirements and evidence to the current `Feature ID` and `Task ID`.

```markdown
### Mini-SRS — Company archive and isolated environments

Scope — Company archive, Deal closure, SYSTEM audit, and demo/write isolation.

#### Functional requirements

- FR-01 — An authorized Manager or Admin can archive an ACTIVE Company.
  The first request returns 202/PENDING. A repeat returns 200 and creates
  no additional event or delivery records. Verify in T-0.7-02.
- FR-02 — Deals closes open deals in chunks of at most 20. WON remains unchanged.
  Activities records one SYSTEM entry per eventId. Verify in T-0.7-03 and T-0.7-04.
- FR-03 — Public demo serves approved reads. Write access requires an invitation,
  a valid session, and permission for the operation. Verify in T-1.0-02.

#### Non-functional requirements

- NFR-01 — Reliability. Archive and outbox records commit atomically.
  Consumers acknowledge delivery after a successful commit. Verify rollback
  and duplicate delivery in T-0.7-02 through T-0.7-04.
- NFR-02 — Security. Gateway alone binds Identity D1. Demo reset runs privately
  for an authorized operator. Verify in T-0.6-02 and T-1.0-02.
- NFR-03 — Limits. Deduplicate lookup IDs and use at most 90 bound parameters
  per batched lookup. Verify in T-0.6-03.
- NFR-04 — Isolation. Demo and write use separate resources. Demo reset cannot
  mutate write data. Verify in T-1.0-02.
```

Keep each requirement where you will maintain it.

- In `docs/specification.md`, record the expected product behavior and the general constraints. In `specs/features/F-…/spec.md`, state the feature boundary and the scenarios you can check.
- In `contracts/http/openapi.json`, keep HTTP routes, statuses, and schemas. In `contracts/rpc/contract.md`, keep internal operations and call boundaries. In `contracts/events/contract.md`, keep the event format and purpose.
- In a test, check the observable result. In `specs/verification/rtm.md`, bind the current `Feature ID` to the check and the actual evidence. For example, for `F-0.7-01` and `T-0.7-02`, bind the repeat-archive rule to OpenAPI, to the test of `202 → 200` with no new rows, and to a link to the matching CI run.
