import { mkdir, readFile, writeFile } from 'node:fs/promises'

const root = new URL('../', import.meta.url)
const mono = new URL('apps/crm-monolith/', root)
const source = JSON.parse(await readFile(new URL('package.json', mono), 'utf8'))
const tsconfig = JSON.parse(await readFile(new URL('tsconfig.json', mono), 'utf8'))
const names = ['gateway', 'directory', 'deals', 'activities']

async function put(folder, file, value) {
  const path = new URL(file, folder)
  try {
    await writeFile(path, value.trimEnd() + '\n', { flag: 'wx' })
    console.log('Created ' + path.pathname)
  } catch (error) {
    if (error.code !== 'EEXIST') throw error
    console.log('Kept existing ' + path.pathname)
  }
}

for (const [index, name] of names.entries()) {
  const folder = new URL('apps/crm-' + name + '/', root)
  const gateway = name === 'gateway'
  const schema = gateway ? './src/auth/schema.ts' : './src/schema.ts'
  const migrations = gateway ? 'migrations/identity' : 'migrations'
  for (const child of ['src', 'test', migrations]) {
    await mkdir(new URL(child + '/', folder), { recursive: true })
  }

  const runtimeDependencies = [
    'hono', 'zod', '@hono/zod-validator', 'drizzle-orm',
  ]
  const gatewayDependencies = [
    'better-auth', 'openapi-fetch', 'react', 'react-dom', '@tanstack/react-query',
    '@tanstack/react-form', '@tanstack/react-router', '@tanstack/react-table',
  ]
  const dependencyNames = gateway
    ? [...runtimeDependencies, ...gatewayDependencies]
    : runtimeDependencies
  const dependencies = Object.fromEntries(
    dependencyNames
      .filter((dependency) => source.dependencies?.[dependency])
      .map((dependency) => [dependency, source.dependencies[dependency]]),
  )
  if (gateway) {
    dependencies['@crm/contracts'] = 'workspace:*'
  }
  const devDependencyNames = [
    'typescript', 'wrangler', 'vitest', '@cloudflare/vitest-plugin', 'drizzle-kit',
    ...(gateway ? ['auth', 'vite', '@vitejs/plugin-react', '@types/react', '@types/react-dom'] : []),
  ]
  const devDependencies = Object.fromEntries(
    devDependencyNames
      .filter((dependency) => source.devDependencies?.[dependency])
      .map((dependency) => [dependency, source.devDependencies[dependency]]),
  )
  const scripts = { ...source.scripts }
  if (!gateway) delete scripts.build
  const localId = '70600000-0000-4000-8000-' + String(index + 1).padStart(12, '0')
  const wrangler = {
    name: 'crm-' + name,
    main: 'src/index.ts',
    compatibility_date: '2026-11-01',
    workers_dev: false,
    preview_urls: false,
    d1_databases: [{
      binding: gateway ? 'IDENTITY_DB' : 'DB',
      database_name: (gateway ? 'identity' : name) + '-db-local',
      database_id: localId,
      migrations_dir: migrations,
    }],
  }
  const schemaConfig = [
    "import { defineConfig } from 'drizzle-kit'",
    '',
    'export default defineConfig({',
    "  dialect: 'sqlite',",
    "  schema: ['" + schema + "'],",
    "  out: './" + migrations + "',",
    '})',
  ].join('\n')
  const pkg = {
    ...source,
    name: '@crm/' + name,
    private: true,
    scripts,
    dependencies,
    devDependencies,
  }

  await put(folder, 'package.json', JSON.stringify(pkg, null, 2))
  await put(folder, 'tsconfig.json', JSON.stringify(tsconfig, null, 2))
  await put(folder, 'wrangler.jsonc', JSON.stringify(wrangler, null, 2))
  await put(folder, 'drizzle.config.ts', schemaConfig)
  const runner = [
    "import { fileURLToPath } from 'node:url'",
    "import { cloudflareTest, readD1Migrations } from '@cloudflare/vitest-plugin'",
    "import { defineConfig } from 'vitest/config'",
    '',
    "const path = fileURLToPath(new URL('./" + migrations + "', import.meta.url))",
    'export default defineConfig({',
    '  plugins: [cloudflareTest(async () => ({',
    "    wrangler: { configPath: './wrangler.jsonc' },",
    '    miniflare: { bindings: { TEST_MIGRATIONS: await readD1Migrations(path) } },',
    '  }))],',
    "  test: { setupFiles: ['./test/apply-migrations.ts'] },",
    '})',
  ].join('\n')
  const db = gateway ? 'IDENTITY_DB' : 'DB'
  const testSetup = [
    "import { env } from 'cloudflare:workers'",
    "import { applyD1Migrations } from 'cloudflare:test'",
    '',
    'type SeedBindings = {',
    '  ' + db + ': D1Database',
    '  TEST_MIGRATIONS: Parameters<typeof applyD1Migrations>[1]',
    '}',
    'const bindings = env as typeof env & SeedBindings',
    'await applyD1Migrations(bindings.' + db + ', bindings.TEST_MIGRATIONS)',
  ].join('\n')
  await put(folder, 'vitest.config.ts', runner)
  await put(folder, 'test/apply-migrations.ts', testSetup)
}
