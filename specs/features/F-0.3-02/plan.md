# Plan F-0.3-02

Apply file changes in the order below. For an interface change, review the contract and its acceptance cases before implementation.

### T-0.3-03 Generate API types and enforce reproducibility

- [COPY] packages/crm-contracts/package.json — Use the complete manifest in T-0.3-03.
- [GENERATE] packages/crm-contracts/src/http/openapi.ts — Run the pnpm exec openapi-typescript command in T-0.3-03.
- [AI] packages/crm-contracts/src/http/client.ts — Return the complete typed fetch transport and use it through the public subpath.
- [GENERATE] packages/crm-contracts/package.json, apps/crm-monolith/package.json and pnpm-lock.yaml — Install openapi-fetch in contracts and link the contracts workspace in the monolith.
- [EDIT] .github/workflows/ci.yml — Between pnpm install --frozen-lockfile and pnpm build, add OpenAPI type generation followed by git diff --exit-code -- packages/crm-contracts/src/http/openapi.ts.
- [EDIT] docs/releases/v0.3.md — In Test quality, update Mutation Score, scope and run with the baseline recorded in PR M-0.3-01.

### T-0.3-04 Implement the pipeline and persisted URL filters

- [AI] apps/crm-monolith/src/ui/deals/DealsBoard.tsx, deal-search.ts and apps/storybook/src/stories/DealsBoard.stories.tsx — Return all three complete files.
- [AI] apps/crm-monolith/web/main.tsx — After creating QueryClient, register the Router and /deals. Wrap the corresponding render tree in RouterProvider.
- [GENERATE] apps/crm-monolith/package.json and pnpm-lock.yaml — Use the pnpm add commands for TanStack in this task.

## Verification
- T-0.3-03: Regenerate on a clean checkout and verify that Git reports no diff for openapi.ts.
- T-0.3-04: Open the same filters in a new tab and compare displayed results.
