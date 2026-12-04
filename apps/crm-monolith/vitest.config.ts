import { fileURLToPath } from 'node:url'
import { cloudflareTest, readD1Migrations } from '@cloudflare/vitest-plugin'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [
    cloudflareTest(async () => ({
      wrangler: { configPath: './wrangler.jsonc' },
      miniflare: {
        bindings: {
          TEST_MIGRATIONS: await readD1Migrations(
            fileURLToPath(new URL('./migrations', import.meta.url)),
          ),
          BETTER_AUTH_SECRET: '0123456789abcdef0123456789abcdef',
          BETTER_AUTH_URL: 'http://example.com',
        },
      },
    })),
  ],
  test: { setupFiles: ['./test/apply-migrations.ts'], passWithNoTests: true },
})
