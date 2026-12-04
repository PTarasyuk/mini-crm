# Mini-CRM Product Specification

## v0.0 Local startup

- The application opens at http://localhost:8787/.
- GET /api/health/live returns HTTP 200 and {"ok":true}.
- POST /api/health/live returns HTTP 404.
- Check connection works with a keyboard.
- The screen shows loading, success, and error states.
- The user can retry after a failed request.

## v0.1

Result: A company is saved in D1 and survives reload and restart.
Negative: Duplicate normalized tax IDs return 409. Bad input returns 400.

## v0.2

Result: The contact list supports one primary contact per company.
Negative: A contact from another company cannot displace the existing primary.

## v0.3

Result: A deal follows allowed stages and the pipeline restores filters from its URL.
Negative: A repeated transition or a change to a closed amount returns 409.

## v0.4

Result: Company 360 shows activities, open tasks and next-step compliance.
Negative: The API rejects edits to SYSTEM audit entries with 403.

## v0.5a

Result: The monolith has explicit Directory, Deals and Activities ownership boundaries.
Negative: A forbidden import fails the boundary check and moved use cases remain compatible.

## v0.5b

Result: Invited users sign in and can perform only role-allowed operations.
Negative: Revoked sessions fail, and the final active Admin cannot be removed.

## v0.6

Result: Gateway routes to three private domain Workers and owns a separate Identity D1.
Negative: A failed dependency changes readiness without making unaffected panels unusable.

## v0.7

Result: Archiving a company closes open deals asynchronously and records its audit.
Negative: Repeating the archive returns 200 without new events or SYSTEM entries.
