# 12. Ask Stripe about the payment when the visitor returns

Date: 2026-12-29 · Status: Accepted · Changes [record 6](0006-stripe-checkout-confirmed-by-webhook.md)

## Context

Only the webhook marked an order paid. When it was late, or failed, a visitor
who had paid was left waiting with no limit on how long.

## Decision

When the visitor returns, the order page calls `POST /orders/:id/confirm`. If
the order is still pending, the API asks Stripe for its Checkout session and
marks the order paid when Stripe says that it is. The webhook does the same, as
before, and covers visitors who never return. Both use one function that locks
the order, so whichever comes second changes nothing.

## Consequences

- The confirmation no longer depends on when the webhook arrives.
- Returning still proves nothing: the answer comes from Stripe to the API,
  never from the browser.
- The API gives up a call to Stripe after three seconds and the page asks
  again. After five seconds the page says that the order is saved.
- Expired payments still depend on the webhook to return their stock.
