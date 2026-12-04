import { mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { cloudflareTest, readD1Migrations } from '@cloudflare/vitest-plugin'
import { defineConfig } from 'vitest/config'

const requireFromWrangler = createRequire(fileURLToPath(new URL('./node_modules/wrangler/package.json', import.meta.url)))
const esbuild = requireFromWrangler('esbuild') as {
  build(options: {
    entryPoints: string[]
    bundle: boolean
    format: 'esm'
    platform: 'neutral'
    target: 'es2022'
    outfile: string
    conditions: string[]
    external: string[]
    logLevel: 'silent'
  }): Promise<void>
}

const pathFromConfig = (path: string) => fileURLToPath(new URL(path, import.meta.url))
const directoryId = '70600000-0000-4000-8000-000000000002'
const dealsId = '70600000-0000-4000-8000-000000000003'
const activitiesId = '70600000-0000-4000-8000-000000000004'

async function bundleWorker(name: string, entry: string) {
  const outdir = pathFromConfig('./.wrangler/test-workers')
  mkdirSync(outdir, { recursive: true })
  const outfile = `${outdir}/${name}.js`
  await esbuild.build({
    entryPoints: [entry],
    bundle: true,
    format: 'esm',
    platform: 'neutral',
    target: 'es2022',
    outfile,
    conditions: ['workerd', 'worker', 'browser'],
    external: ['cloudflare:workers'],
    logLevel: 'silent',
  })
  return outfile
}

export default defineConfig({
  plugins: [
    cloudflareTest(async () => ({
      wrangler: { configPath: './wrangler.jsonc' },
      miniflare: {
        bindings: {
          TEST_MIGRATIONS: await readD1Migrations(pathFromConfig('./migrations/identity')),
          DIRECTORY_MIGRATIONS: await readD1Migrations(pathFromConfig('../crm-directory/migrations')),
          DEALS_MIGRATIONS: await readD1Migrations(pathFromConfig('../crm-deals/migrations')),
          ACTIVITIES_MIGRATIONS: await readD1Migrations(pathFromConfig('../crm-activities/migrations')),
          BETTER_AUTH_SECRET: '0123456789abcdef0123456789abcdef',
          BETTER_AUTH_URL: 'http://example.com',
        },
        d1Databases: {
          DIRECTORY_DB: directoryId,
          DEALS_DB: dealsId,
          ACTIVITIES_DB: activitiesId,
        },
        workers: [
          {
            name: 'crm-directory',
            modules: true,
            scriptPath: await bundleWorker('directory', pathFromConfig('../crm-directory/src/index.ts')),
            compatibilityDate: '2026-11-01',
            d1Databases: { DB: directoryId },
          },
          {
            name: 'crm-deals',
            modules: true,
            scriptPath: await bundleWorker('deals', pathFromConfig('../crm-deals/src/index.ts')),
            compatibilityDate: '2026-11-01',
            d1Databases: { DB: dealsId },
          },
          {
            name: 'crm-activities',
            modules: true,
            scriptPath: await bundleWorker('activities', pathFromConfig('../crm-activities/src/index.ts')),
            compatibilityDate: '2026-11-01',
            d1Databases: { DB: activitiesId },
          },
        ],
      },
    })),
  ],
  test: { setupFiles: ['./test/apply-migrations.ts'] },
})
