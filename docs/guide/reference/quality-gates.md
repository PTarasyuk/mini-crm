# Quality gates and assessing tests {#quality-gates}

Checks start in v0.0. The RTM in `specs/verification/rtm.md` has one table per version. Agree the list of points to verify before you change code. The sources for that list are the criteria in `specs/features/F-…/spec.md`, data invariants, the RBAC matrix, and the matching HTTP, RPC, and event contracts. Keep the full description in those files, and use the RTM to connect it to a check.

| Measure | Where the denominator comes from | When a point counts as met |
| :---- | :---- | :---- |
| Requirements Coverage | Acceptance criteria `AC-…` agreed for this version. | Every required check of the criterion passed. |
| Business Rules Coverage | Separate business rules and invariants `BR-…` agreed for the version. | Every required scenario of the rule passed, including a boundary value, a failure, or the data state after the operation when that is part of the rule. |
| Contract Coverage | Agreed groups of examples `CT-…` for a specific route, RPC, event, or other interface. | The agreed success and negative examples passed, and they check the actual response or the behavior of both sides. OpenAPI type generation is checked separately. |
| Mutation Score | Valid mutations Stryker created in the files you listed explicitly. | The report computes `(Killed + Timeout) / (Killed + Timeout + Survived + NoCoverage) × 100%`. Review `Timeout`, startup errors, and exclusions separately. |

**How to keep the RTM.** For one point, list concrete scenarios, for example the first archive, a repeat, and a rollback. If a pull request changes a point you already agreed, keep its identifier and repeat the check. Add a new ID only for a new requirement, rule, or contract scenario. The same test can be evidence in several rows. Within one measure, each agreed point is counted once.

- `Pending` means at least one check has not happened yet. `Failed` means a check failed. Set `Passed` after every check of that row succeeds. In Evidence, add the Actions run and the test name, or a reproducible note of a manual check with the SHA and the observed result.
- For each kind of coverage, record a fraction and a percentage, for example `3/4 (75%)`. The denominator includes `Pending` and `Failed`. If the version has no agreed points of that kind, record `N/A` and the reason. Before the first mutation run, use `Not run`, and for v0.0–v0.2 use `N/A — introduced in v0.3`.
- For example, if in v0.7 the first archive returns `202/PENDING` and a repeat returns `200`, the HTTP row can pass. If the D1 rollback is still unchecked, the atomicity row stays `Pending`. A Contract Coverage result does not by itself count as Business Rules Coverage.

**Before merge.** `verify` on the latest pull-request commit has to be green. Review the diff and confirm that every new and touched criterion, rule, and contract scenario has actual evidence. A `Pending` or `Failed` row inside this pull request blocks the merge. For a change to a pure module in the Stryker list, read the report and see which rule stayed unchecked. Add links to the RTM and the run in the pull request. If you clarified an evidence note in a separate commit, wait for a green check on the new head.

**Before the tag.** In `docs/releases/vX.md`, fill in the three measures for the whole agreed scope of the version. A release requires `Passed` for every point in that scope, including touched critical regressions from earlier versions. On the current `main`, repeat the release demo and the checks of the behavior you touched. From v0.3, run `pnpm exec stryker run` or the Mutation testing workflow on the verified revision and record its result. For v1.0, add the last Admin, repeat delivery and the audit, demo/write isolation, reset, and rollback. Record the final SHA and the smoke link in the GitHub Release after you create the tag.

**How to read Mutation Score.** Record the files, the Stryker version, the SHA, the fraction `detected/valid`, the percentage, and a link to the report. Look at `Survived` and `NoCoverage` first for rules that affect data or access. Add a test that checks the result when the mutant's behavior differs from the requirement. If a mutant is equivalent, document why. During baseline measurements, leave `thresholds.break` as `null`: agree a numeric threshold after several runs of the same scope. If you widen or move the file list, say so in the report. Record the four measures separately.

Sources. [Mutant states and the formula](https://stryker-mutator.io/docs/mutation-testing-elements/mutant-states-and-metrics/) · [StrykerJS thresholds](https://stryker-mutator.io/docs/stryker-js/configuration/#thresholds-object) · [GitHub status checks](https://docs.github.com/en/pull-requests/reference/status-checks)

## How to decide from the measures

For a pull request and a release, first compare the evidence for new and touched rules and contracts. Compare Mutation Score only when the file list, configuration, and Stryker version are the same. If `Survived` shows a real defect in a critical rule, add a check. If the mutation is equivalent, explain why the observed behavior matches. Agree a threshold after a stable baseline. Sessions, delivery, and migrations need their own evidence from the matching tests.
