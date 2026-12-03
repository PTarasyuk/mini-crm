import { spawnSync } from 'node:child_process'
import { once } from 'node:events'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { createInterface } from 'node:readline'

const root = resolve(import.meta.dirname, '..')

function runPnpm(args, cwd = root) {
  const pnpm = process.env.npm_execpath || 'pnpm'
  const isNodeScript = /\.(?:cjs|mjs|js)$/i.test(pnpm)
  const command = isNodeScript ? process.execPath : pnpm
  const commandArgs = isNodeScript ? [pnpm, ...args] : args
  const result = spawnSync(command, commandArgs, { cwd, stdio: 'inherit' })
  if (result.error) {
    console.error(result.error.message)
    process.exitCode = 1
    return
  }
  process.exitCode = result.status ?? (result.signal === 'SIGINT' ? 130 : 1)
}

function hasDevScript(folder, expectedName) {
  try {
    const manifest = JSON.parse(readFileSync(resolve(root, folder, 'package.json'), 'utf8'))
    return manifest.name === expectedName && typeof manifest.scripts?.dev === 'string'
  } catch (error) {
    if (error.code === 'ENOENT') return false
    throw error
  }
}

async function selectDevelopmentServices() {
  const apps = [
    { folder: 'apps/crm-monolith', name: '@crm/monolith', label: 'CRM monolith (8787)' },
    { folder: 'apps/crm-gateway', name: '@crm/gateway', label: 'CRM Gateway + 3 domain Workers (8787)' },
  ].filter(app => hasDevScript(app.folder, app.name))

  const storybook = { name: '@crm/storybook', label: 'Storybook (6006)' }
  const choices = apps.map(app => ({ label: app.label, packages: [app.name] }))

  if (hasDevScript('apps/storybook', storybook.name)) {
    choices.push({ label: storybook.label, packages: [storybook.name] })
    for (const app of apps) {
      choices.push({
        label: app.label + ' + ' + storybook.label,
        packages: [app.name, storybook.name],
      })
    }
  }

  if (choices.length === 0) {
    console.log('No development services are available in this checkout.')
    return
  }

  console.log('Choose what to start:')
  choices.forEach((choice, index) => console.log('  ' + (index + 1) + '. ' + choice.label))
  console.log('  0. Exit')
  const input = createInterface({ input: process.stdin, output: process.stdout })
  const closed = once(input, 'close')
  let selected
  input.on('SIGINT', () => input.close())
  const onLine = line => {
    const value = line.trim()
    if (value === '0') {
      input.close()
      return
    }

    const choice = choices[Number(value) - 1]
    if (choice) {
      selected = choice
      input.close()
      return
    }

    process.stdout.write('Enter a listed number or 0 to exit: ')
  }
  input.on('line', onLine)
  input.once('close', () => input.off('line', onLine))

  process.stdout.write('Selection: ')
  await closed

  if (selected) {
    runPnpm(['exec', 'turbo', 'run', 'dev', ...selected.packages.map(name => '--filter=' + name)])
  } else {
    console.log('No services started.')
  }
}

if (process.argv[2] === '--workers') {
  runPnpm([
    'exec', 'wrangler', 'dev', '--port', '8787',
    '--persist-to', resolve(root, '.wrangler', 'distributed'),
    '-c', 'wrangler.jsonc',
    '-c', '../crm-directory/wrangler.jsonc',
    '-c', '../crm-deals/wrangler.jsonc',
    '-c', '../crm-activities/wrangler.jsonc',
  ], resolve(root, 'apps/crm-gateway'))
} else {
  await selectDevelopmentServices()
}
