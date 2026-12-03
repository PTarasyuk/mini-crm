import { readFile, readdir } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { dirname, relative, resolve, sep } from 'node:path'

// The monolith compiler is TypeScript 7, which no longer exports preProcessFile.
// Resolve the repository TypeScript 5.9, which still provides that scanner.
const manifest = new URL('../package.json', import.meta.url)
const ts = createRequire(manifest)('typescript')
const root = resolve(process.argv[2] ?? 'apps/crm-monolith/src')
const owners = new Set(['directory', 'deals', 'activities'])
const violations = []

async function check(folder) {
  for (const item of await readdir(folder, { withFileTypes: true })) {
    const path = resolve(folder, item.name)
    if (item.isDirectory()) {
      await check(path)
      continue
    }
    if (!/\.tsx?$/.test(item.name)) continue
    const from = relative(root, path).split(sep)[0]
    if (!owners.has(from)) continue
    const source = await readFile(path, 'utf8')
    for (const entry of ts.preProcessFile(source, true, true).importedFiles) {
      if (!entry.fileName.startsWith('.')) continue
      const target = relative(root, resolve(dirname(path), entry.fileName))
      const [to, ...parts] = target.split(sep)
      if (!owners.has(to) || from === to) continue
      if (/^public-port(?:\.[cm]?[jt]sx?)?$/.test(parts.join('/'))) continue
      violations.push(relative(root, path) + ' imports ' + entry.fileName)
    }
  }
}

await check(root)
if (violations.length) {
  for (const row of violations) console.error(row)
  process.exitCode = 1
}
