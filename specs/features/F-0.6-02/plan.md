# Plan F-0.6-02

Apply file changes in the order below. For an interface change, review the contract and its acceptance cases before implementation.

### T-0.6-03 Implement private RPC contracts

- [COPY] contracts/rpc/contract.md — Use the complete file in this task.
- [AI] packages/crm-contracts/src/rpc/index.ts and apps/crm-{directory,deals,activities}/src/rpc.ts — Return complete RPC types and WorkerEntrypoint implementations.
- [AI] apps/crm-{directory,deals,activities}/src/index.ts — After the imports and before the default export, add the corresponding named RPC export.
- [GENERATE] apps/crm-{directory,deals,activities,gateway}/worker-configuration.d.ts — Run Wrangler types after declaring the entry points and bindings, using the commands in T-0.6-03.
- [AI] apps/crm-{directory,deals,activities}/test/rpc.workerd.test.ts — Return complete tests for each RPC. Include a ping test in each package.
- [EDIT] docs/releases/v0.6.md — In Test quality, copy the post-move score, updated path and run link from PR M-0.6-01.
- [EDIT] packages/crm-contracts/package.json, importing Workers’ package.json files and pnpm-lock.yaml — Add the ./rpc export and direct workspace dependencies as shown in the task.

### T-0.6-04 Check health and retire the monolith after migration

- [EDIT] pnpm-lock.yaml — Run pnpm install after retiring the monolith. Check the frozen install and force a static Storybook rebuild after removal.
- [EDIT] apps/crm-gateway/package.json — Add the dev script at the start of scripts to expose the multi-Worker launcher in the root menu.
- [AI] apps/crm-gateway/src/health.ts and test/health.workerd.test.ts — Return complete liveness and readiness handlers and tests.
- [AI] apps/crm-gateway/src/index.ts — Mount health after the correlation ID middleware and before auth.
- [REMOVE] apps/crm-monolith/ — Remove the monolith from the active workspace after transferring the code, reconciling the data, and verifying the v0.5b tag.
- [EDIT] README.md — In Run locally, keep pnpm dev and replace the Monolith startup and check with migrations, the Gateway menu selection, and the new smoke check.
- [EDIT] .github/workflows/ci.yml — After removing the monolith, delete only node scripts/check-module-boundaries.mjs between pnpm typecheck and pnpm test.

## Verification
- T-0.6-03: Run batch reference tests and verify a group never exceeds 90 binding parameters.
- T-0.6-04: Launch all four Workers from one Wrangler command with the shared persistence path.
