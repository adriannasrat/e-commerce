# 3. Store prices as whole öre

Date: 2026-11-05 · Status: Accepted

## Context

Prices were stored as kronor in a numeric column. Sums of fractional kronor
can round differently in the database, in JavaScript and at Stripe.

## Decision

Every amount is an integer number of öre: product prices, order lines,
delivery and totals. The API sends öre, and the storefront divides by 100 only
to display a price. Stripe takes öre as `unit_amount` directly.

## Consequences

- Totals are exact, and the server's total is the same number Stripe charges.
- Every field holding money ends in `_ore`, so a kronor value cannot be
  mistaken for one.
