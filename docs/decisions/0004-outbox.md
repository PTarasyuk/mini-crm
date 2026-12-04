# ADR 0004 Transactional Outbox

Status: Accepted for v0.7.

## Context

A Company archive commits in Directory D1 and triggers work in Deals and Activities.

## Options

- Send directly after the domain write. The handler is simpler. A stop between commit and send can leave the archive without a delivery.
- Write the domain change and delivery records in one D1 transaction. The dispatcher can recover unsent work. The application must handle repeat deliveries and observe backlog.

## Decision

Use the transactional outbox and stable event IDs. Consumers commit their effects and deduplication state before acknowledging delivery.

## Verification

Link atomic rollback and repeated-delivery tests to observed runs.
