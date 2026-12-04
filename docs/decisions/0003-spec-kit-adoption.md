# ADR 0003 Project Workflow and Spec Kit Pilot

Status: Accepted

Context: Use one documented workflow from the initial Worker to the v1.0 release.

Decision: Keep the project generator and saved task prompts through v1.0.
Use GitHub Spec Kit only for an optional one-feature evaluation in a separate worktree.

Rationale: The existing workflow links release requirements to exact file operations,
acceptance checks, commits, and pull requests. A limited pilot can evaluate Spec Kit
without introducing a second release workflow.

Evidence: If the pilot is run, record the baseline SHA, artifacts, and observed results here.

Consequences: Use the version manifests and scripts/prepare-version.mjs to create the
feature documents and task prompts for each stage. Keep one main branch and release
tag per version.
