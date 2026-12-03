# ADR 0001 Local Worker

Status: Accepted for v0.0.

## Context
The first release needs a reproducible local API and browser screen.

## Decision
Use one Hono Worker to serve the health route and Vite build output.

## Consequences
Browser and API share an origin. Wrangler runs the local environment.
Domain storage and service boundaries grow in later versions.
