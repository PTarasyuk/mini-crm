# Plan F-0.4-02

Apply file changes in the order below. For an interface change, review the contract and its acceptance cases before implementation.

### T-0.4-03 Add Timeline and refresh the affected company

- [AI] apps/crm-monolith/src/ui/activities/ActivityTimeline.tsx and timeline-keys.ts — Return complete files for the UI states and cache refresh behavior.
- [AI] apps/storybook/src/stories/ActivityTimeline.stories.tsx — Add a story and a play check for completing the last TASK and refreshing the affected company. Use synthetic data.
- [AI] apps/crm-monolith/src/ui/directory/CompanyDirectory.tsx — Add Timeline after contacts in Company 360 and pass the same companyId.

### T-0.4-04 Prepare the role policy and threat model

- [COPY] specs/security/threat-model.md and specs/security/rbac.md — Use the complete files in T-0.4-04.
- [EDIT] specs/verification/rtm.md — Append the SYSTEM 403 check to the table and link the access requirements to the v0.5b preparation.

## Verification
- T-0.4-03: Create a note and complete the last task. The deal indicator updates for that company.
- T-0.4-04: Review the permissions against the current OpenAPI paths.
