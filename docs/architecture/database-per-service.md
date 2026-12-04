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

## Verification

Backup, then migration, then seed. The monolith export stayed outside Git at `/tmp/mini-crm-v05b.sql`. `scripts/split-fixture.mjs` wrote INSERT files for the allowed tables only, also outside Git. Migrations were applied to `$(pwd)/.wrangler/distributed` in this order: Directory `DB`, Deals `DB`, Activities `DB`, Gateway `IDENTITY_DB`. Seeds followed the same order. Identity rows were loaded only into Gateway.

Counts and non-secret row hashes match the monolith source. Companies 18, contacts 16, deals 8, activities 9, users 3, accounts 3, sessions 1, verification 0. Every deal `company_id` exists in Directory, and every non-null deal `contact_id` exists there. Every activity `company_id` exists in Directory, and every non-null activity `deal_id` exists in Deals. Hashes: companies `37de2ba836a7aba51e307c32e9edccfee132fbedf7a238cb7e40b3efb9761f8f`, contacts `f028fbc2be14b78332f8db8159bf9c8dfcf45d5966ea6fd9664913579f131a03`, deals `69a16277c31b7fbe03ea67c9e6f69a1197f0b0e41c4150864f0d551f48527543`, activities `4100a39c22036fca45291c3a46443d8c3f92d70dc84e4e85f13785d83382bd4f`.

Stop if a count, id, relationship, or hash differs, and keep routing on the monolith. Rollback is the untouched monolith local D1 plus tag `v0.5b`. Passwords, session tokens, and cookie values were not stored in this file.
