import { fileURLToPath } from 'node:url'
import { cloudflareTest, readD1Migrations } from '@cloudflare/vitest-plugin'
import { defineConfig } from 'vitest/config'

const path = fileURLToPath(new URL('./migrations', import.meta.url))
export default defineConfig({
  plugins: [cloudflareTest(async () => ({
    wrangler: { configPath: './wrangler.jsonc' },
    miniflare: { bindings: { TEST_MIGRATIONS: await readD1Migrations(path) } },
  }))],
  test: { setupFiles: ['./test/apply-migrations.ts'], passWithNoTests: true },
})
