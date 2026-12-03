# Learning path and engineer competencies {#learning-path}

The practice starts with a small change you make with AI and check locally. By the end you carry a change yourself through requirements, architecture, code, checks, and release. The core skill is to explain the decision, predict the effect of a failure, and confirm the conclusion with evidence from the project.

## Where to start and which level to reach

**Core (v0.0–v0.5b).** Go from the first Worker to a modular CRM with sessions and roles. Starting with prompts matches level 2. At the end of Core, take one Task ID through to a pull request with a reproducible positive and negative scenario. That is the level 3 checkpoint. At level 1, start by installing the tools and making the first health request with the guide beside you.

**Advanced (v0.6–v1.0).** Start from the verified tag `v0.5b`. Then practice data movement, failures, recovery, and release. Collect the level 4 confirmation in `T-1.0-04`. Core and Advanced share the same repository history and tag sequence.

The levels below describe how you work with AI in this practice. Choose your starting level by the action you can repeat and explain.

| Level | What you can already do, or are practicing | Where it sits in the practice |
| :---- | :---- | :---- |
| **1. Vibe Coder** | You can describe the result you want and run a suggested example with prompts. | Complete section 0 and the first local run with the guide. Follow one request from the browser to the Worker and explain the role of the files you changed. |
| **2. AI Coder** | You can set a small task, read a simple function, run the project, and check the expected result. | **Recommended start, with prompts.** In `v0.0–v0.2`, practice reviewing the diff, the first test, data constraints, and a pull request. |
| **3. AI-Assisted Developer** | You can complete one Task ID yourself: sharpen the criterion, limit the change, review the code, run the test, and show the result in a pull request. | **Outcome of the early versions, and the recommended level for independent work.** In `v0.3–v0.6`, apply this cycle to business rules, contracts, and architecture changes. |
| **4. AI-Assisted Software Engineer** | You can justify a decision at system level, review code proposed by AI, predict a dependency failure, and prepare a safe release. | **Goal of the practice.** In `v0.7–v1.0`, confirm it with delivery, recovery, environment isolation, and the release decision. |
| **5. AI-Native Engineer** | You can design and maintain a repeatable engineering process in which AI takes part in several stages, and its contribution is judged by quality and by how much you still correct by hand. | A later direction. Judging this level needs observations from several cycles of that process. |

Before `v0.0`, check that you can open a terminal at the repository root, change a file and see the Git diff, read a simple function, and tell an HTTP method from a response status. Use [preparing the repository](setup.md#setup) and the health example in [v0.0](v0.0.md#v0-0) to learn those actions. If you can already complete one small Task ID yourself, follow the same steps and spend more attention on justifying decisions and on failure checks.

## Competency map

Read the explanation before the matching version and apply it in the task at once. State the expected result before you run, and compare it with the actual result afterward. Use an existing pull request, ADR, RTM, test, or release report as evidence.

| Competency | What to practice | Where to apply it, and how to confirm it |
| :---- | :---- | :---- |
| **Working with code and the environment** | The terminal, repository layout, Node.js and pnpm, the lockfile, TypeScript at compile time, and validation at run time. The role of an HTTP request, a Worker, bindings, and a React page. | `v0.0–v0.1`. Run the application from a clean checkout, trace the health request, and reproduce an invalid-input error. |
| **Git, collaboration, and delivering changes** | Small commits, one branch per stage, a pull request, a diff review, GitHub Issues, Milestones, and Projects. The link from the task to the check and the release tag. | `v0.0` and every later version. Show an Issue, a pull request with evidence, a green CI run, and the tag of that revision. |
| **Product requirements** | From a user need to a user story, functional and non-functional requirements, acceptance criteria, and the boundary of a feature. Verifiable positive, negative, and boundary scenarios. | `v0.1–v0.4`. For Company or Deal, connect the requirement to the criterion and the actual result in the RTM. |
| **Domain and data modeling** | Entities, data owners, identity, invariants, state transitions, D1 constraints, transactions, concurrent writes, and migrations. | `v0.1–v0.4`, `v0.6`. Explain why the database enforces uniqueness, and show the result of concurrent changes and the data check after a move. |
| **Contracts and compatibility** | HTTP, RPC, and event boundaries, runtime validation, schema versions, and positive and negative responses. What a contract change does to a current consumer. | `v0.1–v0.4`, `v0.6–v0.7`, `v0.9`. Show the agreed contract and a check of the actual response or of consuming the event. |
| **Architectural thinking** | Splitting responsibility, public ports, a modular monolith, a Gateway, and private Workers. Trade-offs among ease of change, failure isolation, and independent releases. | `v0.5a–v0.6`. Explain the alternative split, the chosen design, and its consequences in an existing ADR. Repeat the earlier checks after the move. |
| **Client engineering** | Loading, error, and empty states. Keyboard access, cache, cancelling requests, URL state, widget lifecycle, and UI isolation during a failure. | `v0.2–v0.4`, `v0.9`. Reproduce switching Company, restoring filters from the URL, and one widget failing. |
| **Security and privacy** | Trust boundaries, the difference between authentication and authorization, RBAC, session lifetime, least privilege, secrets, and data isolation. | `v0.4–v0.5b`, `v1.0`. Show a denial for Viewer, revoking a session, and write data surviving a demo reset. |
| **Reliability of distributed operations** | An atomic outbox, repeat delivery, an idempotent business effect, snapshots and event versions, a lease, backoff, a DLQ, and replay. | `v0.7–v0.8`. Predict when a failure happens and what it does, reproduce the repeat, and check that the audit was stored once. |
| **Testing and quality gates** | Choosing a test level by risk, and negative and concurrent scenarios. The difference between requirements, business-rule, and contract coverage, and the mutation score. | `v0.0` and every later version. Show a test that first revealed a defect, the CI result, and a justified coverage assessment. |
| **Observation, deployment, and recovery** | Liveness, readiness, diagnosis by identifiers, finding a failure, migrations before deploy, binding evidence to a SHA, and the difference between rolling back code and restoring data. | `v0.6`, `v0.8`, `v1.0`. Show the path from a signal to the cause and the recovery, and the verified SHA of the release. |
| **Working with AI and engineering review** | Task and permission boundaries, enough context, current sources, and protecting secrets. Checking AI assumptions, reading the diff, and an independent test that can refute the proposed solution. | [0.4.1](setup.md#review-ai-assumptions) and every version. Show a change you corrected or rejected after checking it against the contract, the documentation, or your own check. |

## How to confirm the move from level 3 to level 4 {#level-3-to-4}

By the end of `v0.2`, check whether you can take one change from an Issue to a pull request yourself. Explain which behavior you agreed, which files you changed, why the test can be trusted, and what the run showed. That observable result is **level 3**.

After `v0.6`, check whether you can follow one scenario through the Gateway, a domain Worker, and its D1. Explain what the project gained from the new boundary and which check confirms that the behavior was preserved. That practices designing and checking a change that touches several components.

During `T-1.0-04`, use the actual pull requests, RTM, CI, and the existing `defense-case.md` for the final self-assessment. **You confirm level 4 when you can do all four actions:**

1. Trace one requirement through the acceptance criterion, the contract, the AI change, the test, and the actual result on a specific SHA.
2. Explain one architecture decision, its alternative, and the trade-off. For example, why you first extracted ports inside the monolith and later moved the modules into separate Workers.
3. Predict and reproduce a failure. For example, show what happens when the process fails between sending an event and marking it delivered, then check recovery without a duplicate audit.
4. Accept and justify a release decision from CI evidence, critical regressions, isolation of `demo` and `write`, and a rollback rehearsal. Name the condition under which you would postpone the release.

During self-assessment, mark what you did with a prompt, what you can repeat alone, and what you can explain on a new scenario. To repeat something, open the matching explanation and the task on the map above.

When the answers in the current tasks are clear, try [two new scenarios for Core and Advanced](reference/practice.md#new-scenario). Write the prediction before you check, and open the [answers](reference/practice.md#new-scenario-answers) after your own attempt.

| Check | Counts | Not enough yet |
| :---- | :---- | :---- |
| **Level 3 · a Company change** | The pull request has a criterion, a negative test, and an actual run. The reader explains why concurrent requests return `201` and `409` and leave one row in D1. | There is a form demo or a green CI run. A separate proof of the conflict and of the D1 state is missing. |
| **Level 4 · failure after send** | The reader reproduced the failure on a specific SHA, followed the same `eventId`, checked one audit row, and explained why replay is safe. | A `202` or an existing event is shown. The repeat and the actual business result are missing. |
| **Level 4 · the release decision** | There is a justified decision from CI, isolation, and a rollback rehearsal. The condition for postponing the release is named. The evidence matches the release SHA. | There are screenshots and links. The tie to the release revision, or a negative scenario, is missing. |
