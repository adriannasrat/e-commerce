# 14. Give accounts a role, and hand out admin only from the command line

Date: 2026-12-31 · Status: Accepted

## Context

The store needs an admin interface where orders, products and stock are looked
after. The site is public, anyone can sign up with any address, and addresses
are not verified.

## Decision

Accounts have a role, `customer` or `admin`. Signing up always makes a customer.
The only way to become an admin is `npm run make-admin -- <email>`, run by
someone who can already reach the database. Every admin route sits behind one
guard under `/api/v1/admin`, and the role is read from the database on each
request. The nightly reset keeps admins and removes everyone else.

## Consequences

- No request can grant the role, so a flaw in the site's forms cannot either.
- Taking the role away works at once, without waiting for a session to end.
- The storefront hides admin links from customers, but the API is what protects.
- Two roles are enough for one owner. Finer permissions would need a new decision.
