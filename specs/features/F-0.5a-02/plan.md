# Plan F-0.5a-02

Apply file changes in the order below. For an interface change, review the contract and its acceptance cases before implementation.

### T-0.5a-03 Record the project workflow decision and optionally evaluate Spec Kit

- [COPY] docs/decisions/0003-spec-kit-adoption.md — Use the complete decision record in T-0.5a-03. Record observed pilot results if you run it.
- [GENERATE] ../mini-crm-spec-kit/.specify/ — Optional. Initialize the pinned Specify CLI in an isolated pilot worktree using the chosen integration.
- [EDIT] specs/features/F-0.5a-02/{spec,plan,tasks}.md — Apply any approved clarifications found during the pilot.

### T-0.5a-04 Rehearse moving the data stores

- [COPY] docs/architecture/database-per-service.md and specs/features/F-0.5a-02/design.md — Use the complete files in T-0.5a-04.
- [EDIT] docs/releases/v0.5a.md — Record the observed rehearsal result under Demo and Migration and recovery. Add the test URL after the test runs.

## Verification
- T-0.5a-03: Confirm that the accepted workflow uses the project generator and task prompts through v1.0.
- T-0.5a-04: Validate the migration and rollback plan on synthetic records.
