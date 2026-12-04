# Plan F-0.5b-02

Apply file changes in the order below. For an interface change, review the contract and its acceptance cases before implementation.

### T-0.5b-03 Enforce role checks and protect the last active Admin

- [EDIT] specs/security/rbac.md — Fill in the actual routes in the table, then document 401, 403, and 409 responses below it.
- [AI] apps/crm-monolith/src/auth/authorize.ts, users-admin.ts and test/rbac.workerd.test.ts — Return complete authorization middleware, user administration, and atomic last-Admin checks.
- [AI] apps/crm-monolith/src/index.ts — Add session validation between the auth handler and registration of protected routes. Check each command's permission before writing.

### T-0.5b-04 Show session states in the browser

- [AI] apps/crm-monolith/src/ui/auth/SessionGuard.tsx, SignInScreen.tsx, session-api.ts — Return complete files with a safe return path.
- [AI] apps/crm-monolith/web/main.tsx — Inside QueryClientProvider, wrap the private routes in SessionGuard.
- [AI] apps/crm-monolith/src/ui/query/client.ts — After the client export, add a function that cancels private queries and clears the private cache when the session changes.

## Verification
- T-0.5b-03: Verify Viewer write is 403 and concurrent Admin changes leave one active Admin.
- T-0.5b-04: Switch users and verify that the previous session's query data is cleared.
