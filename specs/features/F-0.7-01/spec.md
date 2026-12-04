# Feature F-0.7-01

Scope: Archiving a company closes open deals asynchronously and records its audit.
Negative case: Repeating the archive returns 200 without new events or SYSTEM entries.

## User Stories

<!-- Add the approved user stories before implementation. State the actor, action, and value. -->

## Acceptance
- T-0.7-01: Validate canonical event fixtures and reject unsupported schema versions.
- T-0.7-02: Verify first archive, repeated archive, and atomic rollback after a failed batch.
