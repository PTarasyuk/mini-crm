# ADR 0002 Module Boundaries

Status: Accepted for v0.5a.

## Context
Directory, Deals, and Activities share one Worker and need clear ownership.

## Options

- Keep one Worker with public ports. Existing HTTP behavior and local transactions remain available while ownership becomes enforceable.
- Split into Workers immediately. Independent deployment comes sooner, with network failure, data migration and cross-service compatibility to manage at the same time.

## Decision
Keep one Worker and expose a public port per domain.
Allow cross-domain imports only through those ports.

## Consequences
Move each use case in its own PR while retaining its HTTP behavior.
Check module boundaries in CI before the Worker split.
