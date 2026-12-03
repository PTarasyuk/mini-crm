# Local Monorepo Setup v0.0

- Start in the repository root.
- Install with `pnpm install --frozen-lockfile`.
- Build the UI with `pnpm build`.
- Run `pnpm dev` and select **CRM monolith (8787)**, or start Wrangler directly with `pnpm --filter @crm/monolith dev`.
- From a second terminal, request GET /api/health/live on port 8787.
- If dist is missing, rebuild the UI before starting Wrangler.
