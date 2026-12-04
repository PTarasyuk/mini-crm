# Database per Service

Directory owns Company and Contact records.
Deals owns Deal records.
Activities owns Activity records.
Gateway alone owns the separate Identity D1 binding in v0.6.

## Migration
Export synthetic monolith data. Create and verify destination schemas.
Import Directory first, then Deals, then Activities.
Transfer Identity separately. Compare IDs, references, counts, and hashes.
Keep the old monolith checkpoint until the new routes pass smoke tests.
