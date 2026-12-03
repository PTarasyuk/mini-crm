# Feature F-0.1-01 Company persistence

## User Stories

As a CRM user, I want to create a Company with a unique tax ID so that the directory has no duplicate Company records.

## Acceptance

Given an initialized local D1 database,
when a valid company is submitted,
then POST returns 201 and GET includes the company after a restart.
PATCH updates company details and increments its version.
Invalid input returns 400. A missing company returns 404.
A duplicate normalized tax ID returns 409, including concurrent requests.
