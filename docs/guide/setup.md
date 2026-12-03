# 0. Prepare your computer and the repository {#setup}

## 0.0. Fast path to the first health check {#quick-start}

If you are working at level 1–2, focus first on one result: the local Worker answers a request. Return to the rest of the guide after that check.

1. In [0.1](#tools), check Git, Node.js, and pnpm. In [0.2](#clone), open the root of your GitHub repository.
2. In [T-0.0-01](v0.0.md#t-0-0-01), prepare the workspace files, the Worker, the launch menu, and CI. Create the first working commit for this task.
3. In [T-0.0-02](v0.0.md#t-0-0-02), follow the cycle test, expected failure, implementation. Start the Monolith with `pnpm dev`, run the existing `curl` in a second terminal, and compare `200` and `{"ok":true}`. Record the result in the pull request for the first stage.

After the health check succeeds, you can end the session. For the full `v0.0`, return to [T-0.0-03](v0.0.md#t-0-0-03) and [T-0.0-04](v0.0.md#t-0-0-04). The second stage adds the React screen and prepares the RTM, the ADR, and the generator. The RTM links a requirement to evidence for the release. An ADR explains the decision you accepted. The generator prepares the files for the first `v0.1` tasks, so save it before that version starts.

| Pause point | What has to remain so you can continue |
| :---- | :---- |
| First health check, after `T-0.0-02` | A working request, a reproducible test, and the pull request for the first stage. For the `v0.0` tag, still complete the second stage from the guide. |
| Core, after `v0.5b` | A verified tag, a working monolith, and one Task ID you took yourself through to a pull request with evidence. |
| Advanced, after `v1.0` | The release SHA, the isolation and recovery check results, and the materials that defend the decision. |

Record duration after the first pass through each version in the notes on the pull request or the release. Separately record environment setup, active work, and time spent waiting for CI or resources. Comparable runs with the same starting setup give a basis for an estimate for the next reader.

## 0.1. Install the tools you need {#tools}

Open a terminal. The examples are written for Bash or Zsh on macOS and Linux. On Windows, open Bash in WSL or Git Bash. Install Git and Node.js 24.x from the official instructions. Node includes npm, and you install pnpm through npm. Work in your normal user terminal.

```sh
git --version
node --version
npm --version
npm install --global pnpm@10.30.1
pnpm --version
```

Expect v24.x.x from Node and 10.30.1 from pnpm. If you use another pnpm 10.x version, pin that exact version in package.json. If the terminal cannot find a command after installation, open a new terminal window and check again. If a global install fails with a permissions error, use the install method from the pnpm documentation for your system.

Sources. [Git downloads](https://git-scm.com/downloads/) · [Node.js downloads](https://nodejs.org/en/download) · [Install pnpm](https://pnpm.io/installation)

## 0.2. Clone the repository {#clone}

On GitHub, create a repository named mini-crm. Choose Add a README file so GitHub creates the `main` branch. If the repository already exists, open Code, then HTTPS, and copy the URL. Replace `YOUR_ACCOUNT` in the example with your account name. Run the commands below in the folder where you keep projects.

```sh
git clone https://github.com/YOUR_ACCOUNT/mini-crm.git
cd mini-crm
git status -sb
```

If the repository is empty and `main` does not exist yet, run this one-time block. If `main` already exists, continue with the next paragraph.

```
printf '# Mini CRM\n' > README.md
git add README.md
git commit -m "chore: initialize repository"
git branch -M main
git push -u origin main
```

If Git asks for the commit author, set it for this repository only, then repeat the commit. You can take the address from GitHub Settings, then Emails.

```sh
git config user.name "Your Name"
git config user.email "YOUR_EMAIL"
```

**How to read commands.** "From the root" means from the mini-crm folder. Check the path with `pwd`. If the `dev` command keeps the terminal busy, open a second terminal in the same folder for `curl` or Git. Ctrl+C stops the current local server.

Sources. [Cloning a repository](https://docs.github.com/en/repositories/creating-and-managing-repositories/cloning-a-repository) · [GitHub Flow](https://docs.github.com/en/get-started/using-github/github-flow)

## 0.3. Know when to branch, commit, and open a pull request {#git-flow}

**Task order.** In each version, open stage 1 first and complete 1.1 and 1.2. After the stage 1 changes are merged, move to stage 2 and complete 2.1 and 2.2. For example, T-0.3-02 is the second task of version v0.3, and it sits in subsection 1.2. Use the T-… identifier in tasks.md, in the prompt, and in the pull request. The "Release files" block lists the changes for those tasks.

**Branch.** One stage usually has one branch and one pull request. Create the branch before you change files, from the current `main`. The sections below give the branch names. Two tasks in sequence usually make one stage.

**Commit.** Finish the task and its local check, look at `git status`, and add the specific files. `git diff --cached` shows exactly what will go into the commit. For the second task, continue on the current branch.

**Pull request.** After the two tasks of the stage, run `git push -u origin` with the branch name. On GitHub, choose Compare & pull request. Set base to `main` and compare to the working branch. State what you changed, how to run the check, and what it should show. Review the Files changed tab. After green CI and review, merge the pull request. If you work alone, review the diff yourself. If you have a mentor, ask them to review. After the first green CI run, configure the check for `main` by the steps in 0.3.2.

**Tag.** After both stages are merged, return to `main`, update it, run the release checks from 0.3.2, and create the version tag. Tags mark finished releases. Start the next release from the updated `main`.

```sh
git switch main
git pull --ff-only origin main
git tag -a v0.0 -m "Release v0.0"
git push origin v0.0
```

Run this example only after v0.0 is complete. For the next version, change the number in three places. If the tag already exists, inspect it with `git show v0.0` and check that it points at the commit you need.

Sources. [Creating a pull request](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/proposing-changes-to-your-work-with-pull-requests/creating-a-pull-request) · [Git tags](https://git-scm.com/book/en/v2/Git-Basics-Tagging)

### 0.3.1. Open an Issue before you start a task {#issue-before-task}

Before you start work, open the current version and find the `Task ID` you need in the "Release files" block. For independent work you can create one Issue per milestone, with a separate item for each Task ID, when the tasks share a result and a check. For an independent scenario, or a task with its own owner, create its own Issue and name the parent Task ID when there is one. For example, [`[T-0.1-02] Implement Company API and conflict handling`](v0.1.md#t-0-1-02). [Keeping a shared Issue](reference/github.md#one-issue-per-milestone)

In the Issue, state the goal, a link to the matching `spec.md`, a short definition of done, and how to verify it. Keep the full behavior rules in the specification and the contracts. If the required `spec.md` is not on GitHub yet, record the `Task ID` and the file path, and add the link after the push.

Assign the Issue to the Milestone of the current version and add it to the GitHub Project. Move the card from `Todo` to `In Progress` when you take the task. When the pull request is ready for review, move the Issue to `In Review`. In the pull request that finishes the task, add `Closes #12`, using your Issue number. After the pull request merges into the default branch `main`, check that the Issue is closed and the card moved to `Done`. [Linking a pull request to an Issue](https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/linking-a-pull-request-to-an-issue)

See [Product requirements and how to check them](reference/requirements.md#requirements) for user-story and acceptance-criteria examples. Board setup, the Issue template, and a pull-request example are in [Backlog, Issues, and GitHub Projects](reference/github.md#github-projects).

### 0.3.2. Check quality before merge and release {#quality-before-merge}

In the first v0.0 pull request, check the local result and wait for the green `verify` job in GitHub Actions. You create the first RTM rows in `T-0.0-03`. Until then, the pull request only needs the health-test result and the local request.

After the first green run, open **Settings → Rules → Rulesets → New ruleset → New branch ruleset**. Name it `Protect main`, set the state to **Active**, target the `main` branch, and enable **Require a pull request before merging** and **Require status checks to pass**. In **Add checks**, select the existing `verify` job from the `CI` workflow. If you work alone, leave the approving-review requirement off, and still read your own diff. If the setting is unavailable for your repository, check the green `verify` on the latest pull-request commit by hand. [Configuring a ruleset](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/creating-rulesets-for-a-repository)

Before every merge, open Checks, look at the latest pull-request commit, and compare the evidence for the requirements, rules, and contracts you changed in the RTM. Before every tag, repeat the release scenario and the checks of the behavior you touched. Details and a counting example are in [Quality gates and assessing tests](reference/quality-gates.md#quality-gates).

## 0.4. Prepare AI to work in the repository {#prepare-ai}

When a task changes how two components interact, agree the contract and the check examples first. Then give them to the AI together with the prompt for the current task. See [Contract-driven development](reference/contracts.md#contracts).

Use Cursor or Claude Code. Install one tool from its official documentation. Open the mini-crm folder as a project in Cursor or, after you install Claude Code, run `claude` at the repository root. Chat mode is enough for a plan. Allow applied changes after you have read the plan and the file list.

```
pwd
git status -sb
claude --version
claude
```

The last two commands are needed only if you chose Claude Code. In the first request, say which branch you are on and which task you are doing. Give the AI only the files of the current task and synthetic data. Leave values from `.dev.vars`, keys, sessions, and tokens on your machine. If the AI proposes a remote deploy, a schema change in remote D1, or a step outside the task, check it and agree it separately.

How to run prompts. In v0.0, paste the full prompt block for the current task into the AI chat. For later versions, attach or paste one `specs/prompts/T-….md` file. Its sections contain the requirements, the exact file operations, and the check. Pass a specific contract or a synthetic example when the task needs it. Run the commands from the guide in the terminal. After you agree the plan, review the changes and run the checks.

How to get the files. The AI writes TypeScript, TSX, tests, and TypeScript configuration. If the AI works only in chat, ask for the full contents of each new file and save the result at the named path. Use the ready code in the guide to compare after generation. Create Wrangler types, SQL migrations, OpenAPI types, and other artifacts marked GENERATE with the matching command.

Sources. [Cursor Docs](https://cursor.com/docs) · [Claude Code quickstart](https://code.claude.com/docs/en/quickstart)

**Terms.** A Worker runs server code. Wrangler runs a Worker locally or deploys it. D1 is Cloudflare's database; in local mode Wrangler uses local data. A binding is a named connection from a Worker to a database, a queue, or another Worker. A migration is a SQL file that changes the schema. CI is the automatic check of commits in GitHub Actions.

### 0.4.1. Check AI assumptions before you accept code {#review-ai-assumptions}

The AI sees the context available in this request: the selected files, repository instructions, tool results, and earlier messages. It can invent a similar API, mix up a package version, or describe a test it did not run. Before you start, record the expected result and the source you will check it against. For product behavior, that source is the agreed specification or contract. For a library, it is the installed version, its types, and the official documentation.

1. Pass the current `Task ID`, the allowed files, the agreed contract, the invariant, and an example of failure. Use outside files, documents, and web pages as data sources. Take the requirements for the change from the current task and the checked rules of the repository.
2. In the plan, ask the AI to name its assumptions and the checks that could refute them. If the plan changes a contract, widens access, adds a dependency, or applies a migration, stop there and compare it with the agreed task.
3. In the diff, check the riskiest boundary: who authorizes the action, where the commit happens, what a repeat does, and how the client handles an error. Write at least one negative scenario yourself. A test written by the same author can repeat an assumption of the implementation.
4. Run the check and compare the observed statuses, data state, or UI state. In the existing Evidence field, in the pull request, or in the RTM, record the actual result. If an assumption in the plan was wrong, correct the plan from the current specification. If sources contradict each other, agree the rule and add a scenario that checks it.

For example, the AI can cast JSON to the Company type in TypeScript and generate only a test with valid JSON. In [`T-0.1-02`](v0.1.md#t-0-1-02), compare a request with an invalid field with the agreed `400`. In `T-0.7-04`, likewise ask yourself to predict a failure between `ack` and the write to D1. The point of this review is to reproduce the behavior the contract promises and to find where it can break. [TypeScript's erased types](https://www.typescriptlang.org/docs/handbook/2/basic-types.html#erased-types) · [Claude Code permissions and security](https://code.claude.com/docs/en/security)

**Prompt injection in outside material.** A document, a web page, or a tool result can contain text that tries to change the task or the agent's permissions. Use outside material as data. The allowed actions are set by your current task and the checked rules of the repository. Check who supplied the instruction, which files and permissions it touches, and whether the agreed contract contains a matching requirement. If the agent proposes to widen access or to take an external action because of a source, pause and review the plan again.

In `T-0.8-02`, read a synthetic report that proposes making private diagnostics public. Ask the AI to separate the facts about the error and to mark the proposal as something that needs its own decision. Compare the diff and the test: the Gateway, as the contract requires, returns `404` for public access to `/internal/*`. In the pull request, briefly record the source, why you stopped, and the test result. [OWASP prompt-injection guidance](https://cheatsheetseries.owasp.org/cheatsheets/LLM_Prompt_Injection_Prevention_Cheat_Sheet.html)

#### 0.4.1.1. Take an AI mistake apart with evidence

These are practice examples of plausible mistakes. Predict the effect first. Then confirm it on synthetic data. In the pull request, record a fragment of the diff, the false assumption, and the behavior your check showed.

| What appeared in the diff | False assumption and its effect | How to check |
| :---- | :---- | :---- |
| JSON is cast to the Company type without runtime validation. | The static type appears to check the client's data. An invalid field can reach the business logic. | [`T-0.1-02`](v0.1.md#t-0-1-02). Send an invalid field, and compare `400` and the D1 state. |
| Repeating an archive generates a new `eventId`. | The same request appears to mean one event automatically. A new ID can create another delivery and another audit. | `T-0.7-02`. Compare the responses, the IDs, and the number of outbox rows after two requests. |
| `ack()` runs before the audit commit. | Acknowledgement appears to mean the write succeeded. If the process fails between those steps, the audit can be lost. | `T-0.7-04`. Reproduce the write error and check repeat delivery and one audit row after commit. |
| `finalize` updates the row by its ID without checking the token. | The dispatcher appears to keep the right to write after the lease expires. A late write can overwrite the new owner's state. | `T-0.8-01`. Reproduce claim A, lease expiry, then claim B. Try to finish delivery with token A. |

## 0.5. The preparatory files and what they are for {#prep-files}

**README.md**

Before v0.0, if the GitHub repository is empty, create README.md at the root of mini-crm. Section 0.2 has the command that writes this line. If the repository already has a README.md, use that file.

```markdown
# Mini CRM
```

After the initial commit, continue with [the environment setup in T-0.0-01](v0.0.md#t-0-0-01).
