# 6. Take payment with Stripe Checkout, confirmed only by its webhook

Date: 2026-11-19 · Status: Accepted

## Context

The demo should show a real payment flow without taking real money or
handling card details.

## Decision

Payment runs through Stripe Checkout's hosted page in test mode; the API
refuses to start with a live key. The order reserves its stock first, then the
API opens the Checkout page, outside any database transaction. Only
`POST /api/v1/payments/webhook`, with Stripe's signature over the raw body,
marks an order paid; returning from Stripe never does. A page that expires or
is cancelled closes the order and returns its stock. Stripe's idempotency key
and the 31-minute hold both follow from when the order was placed.

## Consequences

- Card details never reach this site, and a forged return URL cannot mark an
  order paid.
- The order page waits a moment for the webhook after the visitor returns.
- A slow or failing Stripe call never holds database locks.
- Local payments need the Stripe CLI to forward webhooks.
