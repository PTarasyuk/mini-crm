# Mini CRM

## Prerequisites
Use the Node version in .node-version and pnpm version in package.json.

## Run locally
1. Run `pnpm install --frozen-lockfile`.
2. Run `pnpm build`.
3. Apply the local migrations to the shared .wrangler/distributed state as described in T-0.6-01.
4. Run pnpm dev and select CRM Gateway + 3 domain Workers (8787).
5. Open http://localhost:8787/ and verify the four-Worker environment.

## Verify
Run `pnpm typecheck` and `pnpm test`.
