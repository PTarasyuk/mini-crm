# Plan F-0.2-02

Apply file changes in the order below. For an interface change, review the contract and its acceptance cases before implementation.

### T-0.2-03 Scope queries by company

- [AI] apps/crm-monolith/src/ui/query/client.ts, directory-keys.ts and src/ui/directory/contact-api.ts — Return separate, complete files for the QueryClient, query keys, and fetch with AbortSignal.
- [AI] apps/crm-monolith/web/main.tsx — Import QueryClientProvider after the React imports. Wrap the rendered application tree with the same QueryClient.
- [GENERATE] apps/crm-monolith/package.json and pnpm-lock.yaml — Run pnpm add @tanstack/react-query for the monolith package.

### T-0.2-04 Add the contact table and stories

- [AI] apps/crm-monolith/src/ui/directory/ContactsTable.tsx and apps/storybook/src/stories/ContactsTable.stories.tsx — Return complete files for the display states and keyboard scenario.
- [COPY] apps/storybook/package.json and tsconfig.json — Use both complete files in T-0.2-04. Update the lockfile with pnpm. The dev alias enables Storybook and the CRM + Storybook combination in the root menu.
- [AI] apps/storybook/.storybook/main.ts — Create the React and Vite Storybook config. Use the full reference in T-0.2-04 to verify the framework and stories glob.
- [AI] apps/crm-monolith/src/ui/directory/CompanyDirectory.tsx — After the selected company's details, add ContactsTable and pass its companyId.

## Verification
- T-0.2-03: Change companies while a request is pending. Its response must stay with the original company.
- T-0.2-04: Build Storybook and confirm primary switching and focus with keyboard only.
