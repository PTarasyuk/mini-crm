# Bounded Contexts

| Module | Owns | Public port |
| --- | --- | --- |
| Directory | Companies and contacts | Lookup and reference validation |
| Deals | Deals and stage history | Pipeline queries and transitions |
| Activities | Notes, calls, tasks, and audit | Timeline and next-step lookup |

Import another module through its public port.
Keep the monolith HTTP routes stable in v0.5a.
Test each move of a use case independently.
