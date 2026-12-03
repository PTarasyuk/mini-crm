# Backlog, Issues, and GitHub Projects {#github-projects}

## Create Milestones and the board

1. In the repository, open **Issues → Milestones → New milestone**. Create one Milestone per version. Use `v0.0`, `v0.1`, `v0.2`, `v0.3`, `v0.4`, `v0.5a`, `v0.5b`, `v0.6`, `v0.7`, `v0.8`, `v0.9`, and `v1.0`. An identifier such as `M-0.1-01` names a stage inside a version. Record it on the Issue so you can find the tasks of that stage. [Creating Milestones](https://docs.github.com/en/issues/using-labels-and-milestones-to-track-work/creating-and-editing-milestones-for-issues-and-pull-requests)
2. On GitHub, open **Projects → New project** and choose **Board**. Name the board `Mini-CRM Delivery`. Use the `Status` field for the columns `Todo`, `In Progress`, `In Review`, and `Done`. If `In Review` is missing, add it in the `Status` field settings. To see one version, apply the filter `milestone:"v0.1"`. [Creating a Project](https://docs.github.com/en/issues/planning-and-tracking-with-projects/learning-about-projects/quickstart-for-projects) · [Project filters](https://docs.github.com/en/issues/planning-and-tracking-with-projects/customizing-views-in-your-project/filtering-projects)
3. Create an Issue through **Issues → New issue**. Assign the Milestone you need and add the Issue to `Mini-CRM Delivery` through the **Projects** field. For stage `M-0.1-01`, for example, open `[T-0.1-01] Create the Company schema` and `[T-0.1-02] Implement Company API`. Both Issues belong to Milestone `v0.1`. [Adding an Issue to a Project](https://docs.github.com/en/issues/planning-and-tracking-with-projects/managing-items-in-your-project/adding-items-to-your-project)
4. Move an Issue to `In Progress` when you start, and to `In Review` when the pull request is ready for review. In **Project → Workflows**, enable `Item closed` with a move to `Done`. If `Auto-close issue` or `Status` sync with the Issue state is on, turn them off for this process, so closing happens through the pull-request merge. [GitHub Projects built-in automation](https://docs.github.com/en/issues/planning-and-tracking-with-projects/automating-your-project/using-the-built-in-automations)

## Save the Issue template

Create `.github/ISSUE_TEMPLATE/task.md` with the content below. After the template is merged into the default branch, it appears among the choices for a new Issue. Fill `Goal` and `Verification` briefly. Leave the full contract and schema in the files you link. [Configuring Issue templates](https://docs.github.com/en/communities/using-templates-to-encourage-useful-issues-and-pull-requests/configuring-issue-templates-for-your-repository)

```markdown
---
name: "Mini-CRM task"
about: "Track one Task ID or a separately verifiable use case"
title: "[T-...] "
---

## Goal
<!-- Describe the outcome and who benefits. -->

## References
- Task ID —
- Stage ID —
- Feature spec —
- Relevant contract or evidence —

## Definition of done
- [ ] The linked acceptance criteria are satisfied.
- [ ] Verification results are recorded.

## Verification
<!-- Name the test or manual scenario and its expected result. -->
```

## Keep one Issue per milestone while you work alone {#one-issue-per-milestone}

For independent work, open one Issue per guide milestone `M-…` when its tasks share a goal. For example, in `[M-0.1-01] Deliver Company API`, record the two existing IDs, `T-0.1-01` and `T-0.1-02`. In the GitHub Milestone field, choose version `v0.1`. Give each Task ID its own definition-of-done item and a link to its task. Add one shared record of the check results to the pull request or the release report. From that record it has to be clear which results belong to each ID. Point to that record from the Issue, the RTM, and the report wherever they need evidence.

If the two tasks need separate pull requests, leave the milestone Issue open until both are done. Between the first pull request and the Issue, use an ordinary link. Add `Closes #…` to the description of the last pull request only when the agreed definition of done is met. For team work, or for separate owners and deadlines, create a separate Issue for each Task ID. [GitHub milestones](https://docs.github.com/en/issues/using-labels-and-milestones-to-track-work/about-milestones) · [Linking a pull request to an Issue](https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/linking-a-pull-request-to-an-issue)

## Close an Issue through a pull request

Add the keyword to the **description of the pull request that finishes the Issue**. For an Issue whose work continues in another pull request, write an ordinary `#12`. If one pull request finishes two tasks, add a separate line for each Issue. GitHub processes the keywords when the pull request targets the default branch. In Mini-CRM that branch is `main`. The Issue closes after the merge. [Automatic closing rules](https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/linking-a-pull-request-to-an-issue)

Example pull-request description for `M-0.1-01`. Replace `#12` and `#13` with the actual numbers.

```markdown
## Summary
- T-0.1-01 — Add the Company schema and local D1 migration.
- T-0.1-02 — Add Company API and normalized tax ID conflict handling.

## Verification
- [ ] Apply the local migration twice. The second run finds no pending migration.
- [ ] Run `pnpm typecheck` and `pnpm test`.
- [ ] Verify that two concurrent requests with the same normalized tax ID
      return one 201 and one 409.

## Quality gate
- Required CI run: Pending.
- RTM: AC-0.1-01, BR-0.1-01 and CT-0.1-01.
- Evidence: Pending. Link the actual test run and record the 201/409 outcomes.

Closes #12
Fixes #13
```

After the merge, open the Issue and check the status `Closed`, and on the board check `Done`. Take the links to the checks from the pull-request description and the RTM. In the release report, for example `docs/releases/v0.1.md`, after the existing `Pull requests:` line, add links to the closed Issues. Replace `OWNER/REPO` and the numbers with your own.

```markdown
- T-0.1-01 — Issue: [#12](https://github.com/OWNER/REPO/issues/12)
- T-0.1-02 — Issue: [#13](https://github.com/OWNER/REPO/issues/13)
```
