# CRM Service Binding Contracts

- Directory.resolveEntities({ companyIds, contactIds }) returns maps.
- A company result includes status and version.
- A contact result includes its companyId.
- Activities.getCompaniesWithoutNextStep(companyIds) returns company IDs.
- Directory, Deals, and Activities each expose ping() for D1 readiness.
- Remove duplicate IDs and keep each lookup within 90 bound parameters.
- Pass a correlation ID between Workers.
- Test an empty batch and an unavailable binding.
