# 15. Keep shipping and delivery beside the payment status

Date: 2026-12-31 · Status: Accepted

## Context

The admin follows an order from payment to delivery: processing, shipped,
delivered. The order's status so far says one thing, whether the money is in,
and the checkout, the webhook and the stock all rely on it.

## Decision

The status keeps its three values. When an order was sent and when it arrived
are two dates of their own, `shipped_at` and `delivered_at`, and "processing"
means paid but not sent. The database refuses a shipped order that is not paid
and a delivered one that was not shipped. The API works out the single word the
admin shows. A flag, `needs_review`, sets an order aside without moving it.

## Consequences

- Nothing about taking payment changed, so its guarantees still hold.
- The dates tell when each step happened, not only that it did.
- Filtering by stage needs an expression in SQL rather than one column.
- Shipping many orders at once is one update that skips those not ready.
