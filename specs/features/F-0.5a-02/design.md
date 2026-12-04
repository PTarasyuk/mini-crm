# Split Rehearsal

Dataset: a synthetic company with a contact, a deal, and an open task.
Before: record stable IDs and expected list results.
After: compare four destination stores with the approved ownership map.
Stop if an ID, reference, count, or canonical hash differs.
Rollback rehearsal: restore routing to the prior monolith checkpoint.
Results: Observed on the unchanged local monolith. Company c4110d99-f181-4bc9-ac56-212d52bdfbc0 is Split East, tax ID SPLIT-05A, city Kyiv. Contact 0de6f2f7-5217-4fcd-bcf8-92fb845b9489 is Split Contact. Open task 3f7fd694-e9ba-4a32-bd3b-02de0bbd029f has body "split task", no deal id, and isCompleted false. Deal deea1302-4355-4703-ad2e-c23376717f90 was created from the deals screen. Deal 8ed83cfd-ae16-4c71-a100-967b947a2610 was created by POST /api/deals and references the contact. Both deals are title Split Deal, amount 1500, stage NEW, version 1, and needsNextStep true. GET /api/directory/companies includes Split East. GET /api/deals lists both deals. GET /api/activities?companyId=c4110d99-f181-4bc9-ac56-212d52bdfbc0 returns the open task. After reload the company, contact, task, and Next step needed indicator remained. No destination databases were created and no migration was applied. Counts are 1 company, 1 contact, 2 deals, and 1 open task. Rollback is the unchanged monolith checkpoint.
