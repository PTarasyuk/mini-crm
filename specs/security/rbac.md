# CRM Role Policy

Default: deny a protected action unless explicitly permitted.

Sessions and server-side role checks are prepared here for v0.5b. This document does not add authentication.

| Action | Viewer | Manager | Admin |
| --- | --- | --- | --- |
| Read CRM records | Allow | Allow | Allow |
| Create or edit CRM records | Deny | Allow | Allow |
| Archive company when available | Deny | Allow | Allow |
| Invite users or modify roles | Deny | Deny | Allow |
| Deactivate accounts | Deny | Deny | Allow |

Protect the last active Admin in the same database write.
A user cannot mutate SYSTEM audit entries.
Operator-only procedures have a separate authorization boundary.

Invite, role changes, and account deactivation are Admin-only server commands. They are not routes in the current OpenAPI document. Company archive is not a route yet. `GET /api/health/live` stays outside this matrix.

| Route | Viewer | Manager | Admin |
| --- | --- | --- | --- |
| GET /api/directory/companies | Allow | Allow | Allow |
| POST /api/directory/companies | Deny | Allow | Allow |
| PATCH /api/directory/companies/{companyId} | Deny | Allow | Allow |
| GET /api/directory/companies/{companyId}/contacts | Allow | Allow | Allow |
| POST /api/directory/companies/{companyId}/contacts | Deny | Allow | Allow |
| POST /api/directory/companies/{companyId}/contacts/{contactId}/primary | Deny | Allow | Allow |
| GET /api/deals | Allow | Allow | Allow |
| POST /api/deals | Deny | Allow | Allow |
| POST /api/deals/{dealId}/stage | Deny | Allow | Allow |
| GET /api/activities | Allow | Allow | Allow |
| POST /api/activities for NOTE, CALL, or TASK | Deny | Allow | Allow |
| POST /api/activities/{activityId}/complete for a TASK | Deny | Allow | Allow |
| Create or complete a SYSTEM activity | Deny | Deny | Deny |

The observed `403` for a client `SYSTEM` write is an API boundary check. Every role, including Admin, is denied.

A missing or invalid session, including a revoked session or a banned account, returns `401`. A valid session without the permission returns `403`. Removing or deactivating the last active Admin returns `409`. An unavailable Identity store returns `503`. The last-Admin check is the conditional write itself, so two concurrent demotions still leave one active Admin.
