# Generating documents and prompts {#generator}

Save the script and the six templates in T-0.0-03. For v0.1–v1.0 the generator reads specs/versions/vX.md. AI context lines on each Task ID automatically become the Task requirements section of the prompt. Change those requirements in the version register. The generator keeps documents and prompts that already exist.

```sh
mkdir -p scripts specs/templates specs/versions specs/prompts
```

**scripts/prepare-version.mjs**

The first argument is the version without `v`. The second is stage number 1 or 2. Run it from the root after you have created this version's file.

```ts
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
```

**Marks in the templates.** `scripts/prepare-version.mjs` processes the six templates below. Marks `{{...}}` are filled from the register and the current task. An unknown mark stops generation of that file and shows the template name. `Pending` in reports and ready examples is the state before a check. Replace it with the actual result after the run. For the separate manual template `specs/templates/adr.md`, substitute `{{ID}}` and `{{TITLE}}` yourself when you create an ADR.

**specs/templates/feature-spec.md**

Save the exact text. prepare-version.mjs fills the marks in double braces.

```
# Feature {{FEATURE_ID}}

Scope: {{RESULT}}
Negative case: {{NEGATIVE}}

## User Stories

<!-- Add the approved user stories before implementation. State the actor, action, and value. -->

## Acceptance
{{ACCEPTANCE}}
```

**specs/templates/feature-plan.md**

Save the exact text. prepare-version.mjs fills the marks in double braces.

```
# Plan {{FEATURE_ID}}

Apply file changes in the order below. For an interface change, review the contract and its acceptance cases before implementation.

{{OPERATIONS}}

## Verification
{{ACCEPTANCE}}
```

**specs/templates/feature-tasks.md**

Save the exact text. prepare-version.mjs fills the marks in double braces.

```
# Tasks {{FEATURE_ID}}

{{CHECKLIST}}

Pull request: Pending.
Evidence: Pending.
RTM items and checks: Pending.
```

**specs/templates/version-spec.md**

Save the exact text. prepare-version.mjs fills the marks in double braces.

```
# Product Version Specification v{{VERSION}}

Starting point: {{PREVIOUS}}.
Features: F-{{VERSION}}-01 and F-{{VERSION}}-02.
Scope: {{RESULT}}
Expected failure behavior: {{NEGATIVE}}
Release: Merge both milestone PRs after their quality gates pass. On main, repeat the demo, verify changed requirements, rules and contracts, and record evidence before tagging.
```

**specs/templates/release-note.md**

Save the exact text. prepare-version.mjs fills the marks in double braces.

```markdown
# Release v{{VERSION}}

Expected demo: {{RESULT}}
Expected failure: {{NEGATIVE}}
Demo: Pending verification.
Failure scenario: Pending verification.
Pull requests: Pending.
CI: Pending.
Migration and recovery: Pending verification.

## Test quality

- Requirements Coverage: Pending.
- Business Rules Coverage: Pending.
- Contract Coverage: Pending.
- Mutation Score, scope and run: Pending.
- RTM and critical regression evidence: Pending.
- Release decision: Pending.

Commit and tag: Pending.
```

**specs/templates/ai-task.md**

Save the exact text. prepare-version.mjs fills the marks in double braces.

```
# {{TASK_ID}} {{TASK_TITLE}}

Read AGENTS.md, docs/specification.md and {{FEATURE_DIR}}/spec.md.
List the exact files and acceptance check, then wait for approval.
Work on this task only. Report a conflicting anchor before changing it.
If this task changes an interface, review the listed contract with me before implementation.
Identify an acceptance case for the provider and, where applicable, the consumer.
Keep the existing contract compatible unless I explicitly approve a breaking change.

## Task requirements

{{AI_CONTEXT}}

{{FILE_OPERATIONS}}

For AI operations, apply the listed changes after I approve the plan.
Write each new source, test, or TypeScript configuration as a full file.
For an existing TypeScript file, make a focused patch at the named anchor.
If you only have chat access, return full new files and exact patches.
Use any complete source in the guide as a review reference.
For EDIT, preserve surrounding content and show the minimal diff.
For COPY, use the complete guide block.
For GENERATE, use the documented tool command and respect optional steps.
Let the operator run remote commands after review and record observed output.
Keep tool-generated types, schemas and migrations under their generators.
For MOVE and REMOVE, confirm the listed paths or the stop condition.
Write English source, comments, tests, and docs. Keep this task scoped.

Acceptance: {{CHECK}}
Report tests actually run, results and remaining issues.
Map changed acceptance, business-rule and contract cases to RTM IDs.
Include expected negative or boundary outcomes and observe stored state where relevant.
Keep unrun or failing checks explicit. If the mutation scope changed, report the run and surviving mutants.
```

Example of the first run after you move to v0.1.

```sh
node scripts/prepare-version.mjs 0.1 1
git status --short
```

Open the created spec.md, plan.md, tasks.md, and the prompt for the current Task ID. Give the AI that prompt. After the check, record the actual data in Evidence, Pull request, and RTM items and checks. For the release report, fill the Test quality section from the RTM and the available Stryker report.

**How to refresh a prompt created by an older generator**

First update scripts/prepare-version.mjs, specs/templates/ai-task.md, and the register of the version you need from this guide. If the old prompt contains your notes, keep a copy before you update it. Example for T-0.1-02 from the repository root.

```
PROMPT_BACKUP=$(mktemp -d)
mv specs/prompts/T-0.1-02.md "$PROMPT_BACKUP/"
node scripts/prepare-version.mjs 0.1 1
diff -u "$PROMPT_BACKUP/T-0.1-02.md" specs/prompts/T-0.1-02.md
```

Review the changes before you commit. If generation fails, restore the old file from the folder whose path `printf '%s\n' "$PROMPT_BACKUP"` prints.

## How to work with a generated prompt {#generated-prompt}

Run `GENERATE` commands in the order of the current stage. Open the file of the required Task ID in `specs/prompts/`. Compare the requirements, the change list, and the check criteria. If the task changes an interface, agree the contract in the named step and pass it to the AI together with the prompt. Review the diff, run the task checks, and add the new documents and prompts to the pull request.

## ADR template and rules for AI

**specs/templates/adr.md**

When the next ADR is needed, copy this file into docs/decisions/ with the number and the name of the decision. For v0.0, v0.5a, v0.7, and v1.0, use the ready ADRs of those versions.

```markdown
# ADR {{ID}} {{TITLE}}

Status: Proposed
Context: Record why the project needs a decision.
Options: Describe the options and their tradeoffs.
Decision: Record the chosen option and owner after approval.
Consequences: Record follow-up tasks and verification.
```

Keep the ready Claude Code and Cursor rules [during T-0.0-03](../v0.0.md#t-0-0-03), after you create AGENTS.md.

[Claude Code documentation](https://code.claude.com/docs/en/memory) on imports.

[Cursor documentation](https://cursor.com/docs/rules) on rules.
