# 11. Replace Stripe with a local stand-in in the end-to-end tests

Date: 2026-11-25 · Status: Accepted

## Context

The Playwright tests should run the whole purchase in CI, including the
payment and its webhook, without network access or Stripe keys.

## Decision

`e2e/fake-stripe.js` answers the three calls the API makes, shows a payment
page, and on payment sends a `checkout.session.completed` event signed with
the test webhook secret. The API reaches it through `STRIPE_API_URL`, which
accepts only a local address and is refused in production. Everything else is
real: the built storefront, the API and a freshly migrated database.

## Consequences

- CI covers the full chain from bag to paid order, and the webhook signature
  is checked exactly as for Stripe.
- The stand-in must keep up with the calls the API makes to Stripe.
- Stripe's own page is not covered; that stays a manual check in test mode.
