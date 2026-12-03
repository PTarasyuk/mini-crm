import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'

const versions = [
  '0.0', '0.1', '0.2', '0.3', '0.4', '0.5a',
  '0.5b', '0.6', '0.7', '0.8', '0.9', '1.0',
]
const [version, stage] = process.argv.slice(2)
const position = versions.indexOf(version)
if (position < 1 || !['1', '2'].includes(stage)) {
  throw new Error('Usage: node scripts/prepare-version.mjs 0.1 1')
}

const root = new URL('../', import.meta.url)
const input = name => readFile(new URL(name, root), 'utf8')
const manifest = await input('specs/versions/v' + version + '.md')
const releaseId = 'v' + version
const lines = manifest.replace(/\r\n/g, '\n').split('\n')
if (lines[0] !== '# ' + releaseId) throw new Error('Wrong version heading')

function field(text, name) {
  const line = text.find(entry => entry.startsWith(name + ': '))
  if (!line) throw new Error('Missing ' + name)
  return line.slice(name.length + 2)
}

const tasks = []
for (const line of lines) {
  const match = line.match(/^## (T-\S+)$/)
  if (match) tasks.push({ id: match[1], lines: [] })
  else if (tasks.length) tasks.at(-1).lines.push(line)
}
if (tasks.length !== 4) throw new Error('Expected four tasks')
tasks.forEach((task, i) => {
  if (task.id !== 'T-' + version + '-0' + (i + 1)) {
    throw new Error('Unexpected task ' + task.id)
  }
  task.title = field(task.lines, 'Title')
  task.check = field(task.lines, 'Check')
  const contextPrefix = 'AI context: '
  task.context = task.lines
    .filter(line => line.startsWith(contextPrefix))
    .map(line => line.slice(contextPrefix.length).trim())
    .filter(Boolean)
  task.files = task.lines.filter(line => /^- \[\w+\] /.test(line))
  if (!task.files.length) throw new Error('Missing file operations')
})

const selected = tasks.slice((Number(stage) - 1) * 2, Number(stage) * 2)
const featureId = 'F-' + version + '-0' + stage
const featureDir = 'specs/features/' + featureId
const taskHeading = task => '### ' + task.id + ' ' + task.title
const vars = {
  VERSION: version,
  PREVIOUS: 'v' + versions[position - 1],
  FEATURE_ID: featureId,
  FEATURE_DIR: featureDir,
  RESULT: field(lines, 'Result'),
  NEGATIVE: field(lines, 'Negative'),
  OPERATIONS: selected.map(task =>
    taskHeading(task) + '\n\n' + task.files.join('\n')
  ).join('\n\n'),
  ACCEPTANCE: selected.map(task =>
    '- ' + task.id + ': ' + task.check
  ).join('\n'),
  CHECKLIST: selected.map(task =>
    '- [ ] ' + task.id + ' ' + task.title
  ).join('\n'),
}

async function create(path, name, values = vars) {
  const template = await input('specs/templates/' + name + '.md')
  const result = template.replace(/\{\{([^{}]*)\}\}/g, (_, marker) => {
    const key = marker.trim()
    if (!Object.hasOwn(values, key)) {
      throw new Error('Unknown marker in ' + name + '.md: ' + marker)
    }
    return values[key]
  })
  await mkdir(new URL(dirname(path) + '/', root), { recursive: true })
  try {
    await writeFile(new URL(path, root), result.trimEnd() + '\n', { flag: 'wx' })
    console.log('Created ' + path)
  } catch (error) {
    if (error.code !== 'EEXIST') throw error
    console.log('Kept existing ' + path)
  }
}

await create(featureDir + '/spec.md', 'feature-spec')
await create(featureDir + '/plan.md', 'feature-plan')
await create(featureDir + '/tasks.md', 'feature-tasks')
if (stage === '1') {
  await create('specs/releases/' + releaseId + '/version-spec.md', 'version-spec')
} else {
  await create('docs/releases/' + releaseId + '.md', 'release-note')
}

for (const task of selected) {
  await create('specs/prompts/' + task.id + '.md', 'ai-task', {
    ...vars,
    TASK_ID: task.id,
    TASK_TITLE: task.title,
    CHECK: task.check,
    AI_CONTEXT: task.context.length
      ? task.context.map(line => '- ' + line).join('\n')
      : '- Follow the listed file operations and acceptance check.',
    FILE_OPERATIONS: task.files.join('\n'),
  })
}
