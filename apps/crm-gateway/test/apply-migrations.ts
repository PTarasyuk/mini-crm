import { env } from 'cloudflare:workers'
import { applyD1Migrations } from 'cloudflare:test'

type MigrationSet = Parameters<typeof applyD1Migrations>[1]
type SeedBindings = {
  IDENTITY_DB: D1Database
  DIRECTORY_DB: D1Database
  DEALS_DB: D1Database
  ACTIVITIES_DB: D1Database
  TEST_MIGRATIONS: MigrationSet
  DIRECTORY_MIGRATIONS: MigrationSet
  DEALS_MIGRATIONS: MigrationSet
  ACTIVITIES_MIGRATIONS: MigrationSet
}
const bindings = env as typeof env & SeedBindings
await applyD1Migrations(bindings.IDENTITY_DB, bindings.TEST_MIGRATIONS)
await applyD1Migrations(bindings.DIRECTORY_DB, bindings.DIRECTORY_MIGRATIONS)
await applyD1Migrations(bindings.DEALS_DB, bindings.DEALS_MIGRATIONS)
await applyD1Migrations(bindings.ACTIVITIES_DB, bindings.ACTIVITIES_MIGRATIONS)
