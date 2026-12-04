# Feature F-0.7-02

Scope: Archiving a company closes open deals asynchronously and records its audit.
Negative case: Repeating the archive returns 200 without new events or SYSTEM entries.

## User Stories

<!-- Add the approved user stories before implementation. State the actor, action, and value. -->

## Acceptance
- T-0.7-03: Verify a fixture with 21 open deals and one WON deal.
- T-0.7-04: Verify duplicate delivery leaves one audit record and no premature ack.
