# 5. Keep orders apart from carts, with explicit statuses

Date: 2026-11-18 · Status: Accepted

## Context

A cart used to become "paid" in place, so the bag and the purchase history
were the same rows, and a paid cart's prices could still follow the catalogue.

## Decision

A cart is only the bag being filled, one per user. Checking out creates an
order with its own lines, each keeping the price it was bought at, and an
explicit status: `pending`, `paid` or `cancelled`. Placing an order runs in
one transaction that locks the bag and then the products in id order, so two
buyers cannot both get the last item and parallel orders cannot deadlock.

## Consequences

- Order history never changes when the catalogue does.
- A repeated request finds the same open order, so nothing is bought twice.
- Status changes are explicit and checked: only a pending order is paid or
  cancelled.
