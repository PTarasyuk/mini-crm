# Mini-CRM, from v0.0 to v1.0 {#guide-home}

Step-by-step practice with Git, Cloudflare Workers, React, and AI.

You will build the application in twelve releases. First you open a local React page and see the Worker respond. Later releases add a saved company, contacts, deals, tasks, role-based access, separate services, queues, recovery, widgets, and an isolated demo.

How to work. Open the current release, read its result, and find the nearest Task ID. Do one task at a time. Before the code, give the AI the matching prompt, review the plan, agree on the changes, and check the diff. In v0.0 the prompts are inside the tasks. From v0.1 the generator puts paths, requirements, and the check into the prompt file. After the check, record the actual result in the file named by the task. At the end of a stage, open a pull request. After both stages are merged and the demo succeeds, create the tag. Before the tasks of each version, read the explanation of the chosen design. Write a prediction for the "Check your understanding" question and compare it with the actual result after the named task.

What you need for v0.0. A GitHub account and a terminal. Through v0.9 you work locally with Wrangler. Start with a Worker and D1. A Cloudflare account, a domain, and remote resources come in v1.0. Both ways to create those resources are described in `T-1.0-01`. Write every file you store in the repository in English. That includes code, comments, documentation, sample data, and saved prompts. Write commit messages in English.

Repository files for the product, such as `docs/specification.md`, decisions, and release reports, appear in the tasks of each version. This guide lives under `docs/guide/` and is built with `mkdocs build -f mkdocs.guide.yml --strict`.

## Start here

- [Learning path and engineer competencies](learning-path.md)
- [0. Prepare your computer and the repository](setup.md#setup)
- [0.0. Fast path to the first health check](setup.md#quick-start)
- [v0.0 First local run](v0.0.md)

## Reference for this release

- [Before the first task](reference/minimum.md)
- [Self-check](reference/self-check.md)
- [Apply the idea to a new scenario](reference/practice.md#new-scenario)
- [Workers, isolates, and work after the response](reference/workers.md)
- [Product requirements](reference/requirements.md)
- [Quality gates](reference/quality-gates.md)
- [Contract-driven development](reference/contracts.md)
- [Generating documents and prompts](reference/generator.md)
- [Backlog, Issues, and GitHub Projects](reference/github.md)
