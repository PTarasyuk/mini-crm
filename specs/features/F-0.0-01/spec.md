# Feature F-0.0-01 Worker health

A developer can start the Worker and verify its health.
GET /api/health/live returns 200 and {"ok":true}.
POST to the same path returns 404.
Run the same workerd tests locally and in GitHub Actions.
