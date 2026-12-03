# Contract-driven development {#contracts}

A contract describes what one component may pass to another and which result it may rely on. Agree it before you implement a route, an RPC, an event, or a widget's public interface.

1. In `specs/features/F-…/spec.md`, describe the behavior and the invariants. Choose one successful example and one negative example that matters to the user or the consumer. For repeats, concurrent changes, and storage errors, also record the data state after the operation.
2. Save the contract in the file from the table below. Compare your edit with the previous release. If a field, status, or behavior changes, review dependent clients, tests, and fixtures. Agree the change and the order of updating consumers before implementation.
3. Give the AI the task prompt and the agreed file. Ask it to write the check first, then implement the side that provides the interface, and update the consumer when that is needed. If the AI finds a conflict in the requirements, stop that part of the implementation until you agree the rule.
4. Run the checks for the step. In `specs/verification/rtm.md`, add a link from the existing Feature ID to the check and the actual run. For an internal refactor, repeat the check of the current contracts.

| Boundary | Where to agree the contract | What to check |
| :---- | :---- | :---- |
| Health and public HTTP routes | In v0.0, the health fixture and test. From v0.1, `contracts/http/openapi.json`. | Call the Worker and compare the status, the success body, and the error body. For a conflict, also check the D1 state. |
| Domain modules and private Workers | The module's public TypeScript interface and the feature specification. From v0.6, `contracts/rpc/contract.md` and the shared types in `packages/crm-contracts/src/rpc/`. | Call the provider through a binding. Check present and missing references, batch limits, and errors seen by the consumer. |
| Events and repeat delivery | `contracts/events/contract.md` and the Zod registry in `packages/crm-contracts/src/events/`. | Validate the producer message, then pass the same sample to the consumer. Check rejection of an incompatible payload and a repeat of the same `eventId`. |
| Widgets and browser events | The feature specification for the manifest and lifecycle. `packages/crm-contracts/src/ui-events/index.ts` for the payload. | Check mounting and unmounting a widget, the effect of one widget's error, event validation, and updates only for the selected Company. |
| Sessions, roles, and operator operations | `specs/security/rbac.md` and the feature specifications for sessions, private operations, and isolation. | Check an allowed action, denial without a session or permission, private operations unreachable from the public origin, and write data left intact after a demo reset. |

Starting at `T-0.3-03`, after every OpenAPI change regenerate `packages/crm-contracts/src/http/openapi.ts` with the command from that step and commit both files in one pull request. CI checks that the types are reproducible. Worker tests check the actual HTTP behavior.

Sources. [OpenAPI 3.1](https://spec.openapis.org/oas/v3.1.0) · [openapi-typescript](https://openapi-ts.dev/introduction) · [Cloudflare Workers tests](https://developers.cloudflare.com/workers/testing/vitest-integration/write-your-first-test/)
