# 13. Pay as one demo customer with a saved test card

Date: 2026-12-29 · Status: Accepted

## Context

Stripe's page asked every visitor for an email address and a card. In a demo
that is work for nothing, and it invites people to type real details. Stripe
does not let a site fill in its card fields.

## Decision

Every payment page is opened for one shared Stripe customer, with an address at
`example.com` and Stripe's test card saved. The API looks it up by email once
per process and creates it when it is missing. The page takes cards only and
carries the storefront's name and colours. If the lookup fails, the page opens
without a customer and the visitor types the test card.

## Consequences

- Paying takes one press, and no visitor's email is sent to Stripe.
- A card a visitor types instead is never saved to the shared customer.
- Stripe's dashboard shows every payment under the same customer.
- This only suits test mode, which the API already insists on.
