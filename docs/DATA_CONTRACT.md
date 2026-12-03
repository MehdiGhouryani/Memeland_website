# Bot → Website Data Contract (Draft v1)

This proposal does not assert that the existing bot currently exposes an API. All example values are illustrative, not real MEMELAND performance data.

## Allowed public record
- schema_version: 1
- event_id: stable opaque identifier
- source_updated_at: ISO-8601 timestamp
- record_type: performance.closed
- public_approved: true (explicit opt-in)
- payload: instrument, direction, timeframe, entry, exit, gross/net return, fees, opened/closed timestamps, outcome, methodology_version.

## Forbidden fields
Telegram IDs, usernames, phone numbers, chat IDs, VIP membership, subscription/payment details, private messages, analyst notes, moderation data, exchange credentials, API keys, and all non-approved signals.

## Transport semantics
HTTPS only; machine authentication; versioned endpoint; idempotent event ID; deterministic ordering; cursor pagination; deletion/tombstone semantics; provenance and source timestamp. Public approval must be explicit, never inferred from missing fields.

## Open decisions
Re-audit exact bot fields and lifecycle states before implementation. Define gross/net returns, fee model, leverage, partial exits, stop movement, cancellations, and open positions before publishing aggregates. Owner approval is required before live integration.