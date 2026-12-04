# Feature F-0.5b-02

Scope: Invited users sign in and can perform only role-allowed operations.
Negative case: Revoked sessions fail, and the final active Admin cannot be removed.

## User Stories

As an Admin, I want role changes and deactivation to keep one active Admin, so Mini-CRM cannot lock out its administrators.

- Only an Admin can invite accounts, change roles, and deactivate accounts.
- Two concurrent demotions of the last two active Admins leave one active Admin and record one audit row for the successful change.

As a Viewer, I want the server to refuse my writes, so I can read CRM records without changing them.

- A missing or revoked session returns 401. A valid session without permission returns 403.
- After sign-out or a switch to another user, the previous session's private query data is cleared, and the return path stays on this origin.

## Acceptance
- T-0.5b-03: Verify Viewer write is 403 and concurrent Admin changes leave one active Admin.
- T-0.5b-04: Switch users and verify that the previous session's query data is cleared.
