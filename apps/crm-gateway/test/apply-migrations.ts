import { env } from 'cloudflare:workers'
import { applyD1Migrations } from 'cloudflare:test'

type SeedBindings = {
  IDENTITY_DB: D1Database
  TEST_MIGRATIONS: Parameters<typeof applyD1Migrations>[1]
}
const bindings = env as typeof env & SeedBindings
await applyD1Migrations(bindings.IDENTITY_DB, bindings.TEST_MIGRATIONS)
