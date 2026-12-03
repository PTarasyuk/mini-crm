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
