# Mini CRM

## Prerequisites
Use the Node version in .node-version and pnpm version in package.json.

## Run locally
1. Run `pnpm install --frozen-lockfile`.
2. Run `pnpm build`.
3. Run `pnpm dev` and select **CRM monolith (8787)**. For a direct start, run `pnpm --filter @crm/monolith dev`.
4. Open http://localhost:8787/ and select Check connection.
5. Apply the local migration with `pnpm --dir apps/crm-monolith exec wrangler d1 migrations apply DB --local`.
6. On http://localhost:8787/, add a company in the Companies form.

## Verify
Run `pnpm typecheck` and `pnpm test`.
