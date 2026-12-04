# Feature F-0.5b-01

Scope: Invited users sign in and can perform only role-allowed operations.
Negative case: Revoked sessions fail, and the final active Admin cannot be removed.

## User Stories

As an Admin, I want to invite an account and end its session, so only invited people can enter Mini-CRM.

- An invitation creates an account. Open self-registration is rejected.
- The invited user can sign in and sign out. After the session expires, is revoked, or the account is deactivated, that session no longer authorizes a request.

## Acceptance
- T-0.5b-01: Record exact package versions and confirm the initial typecheck.
- T-0.5b-02: Verify login, logout, expiry, revocation and invitation-only registration in workerd.
