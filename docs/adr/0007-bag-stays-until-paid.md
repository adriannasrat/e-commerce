# 7. Keep the bag until its payment goes through

Date: 2026-11-24 · Status: Accepted

## Context

Placing an order used to empty the bag before Stripe's page opened. A visitor
who went back from Stripe found an empty bag.

## Decision

The bag stays until the webhook confirms the payment, and is emptied then.
While a payment is open, checking out again with an unchanged bag returns to
the same Stripe page. Any change to the bag, or a different delivery, closes
the open payment and returns its stock, so a payment always matches the bag.
A bag may therefore have several orders over time, one open at a time.

## Consequences

- Leaving Stripe never loses the bag, and the visitor can continue or cancel.
- Changing the bag while a payment is open costs one call to Stripe.
- The one-order-per-cart constraint was replaced by an index, and the rule of
  one open order lives in code, under the bag's lock.
