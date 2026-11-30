# 4. Keep sessions as opaque tokens in an httpOnly cookie

Date: 2026-11-05 · Status: Accepted

## Context

Signing in must survive page loads, and a stolen database must not let anyone
sign in. The storefront and the API share one origin.

## Decision

Signing in creates a random 256-bit token, sent in an httpOnly, SameSite=Lax
cookie that is Secure in production and lasts 14 days. Only a SHA-256 digest
of the token is stored. Routes act on the signed-in user and never accept a
user id from the request.

## Consequences

- Scripts on the page cannot read the token, and a database leak exposes no
  live session.
- Signing out deletes the session at once, which a self-contained token such
  as a JWT could not do.
- Every request looks its session up in the database.
