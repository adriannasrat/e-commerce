# 9. Count failed sign-ins in the database

Date: 2026-11-25 · Status: Accepted

## Context

Repeated password guessing should be slowed down. The API is serverless
([1](0001-one-deployment-on-vercel.md)), so a counter in memory would start
over on every new instance.

## Decision

Failed sign-ins are rows in `SignInFailures`, holding only SHA-256 digests of
the email and the network address. Five failures for one email from one
address, or twenty from one address in all, within 15 minutes, answer 429 with
`Retry-After`. A successful sign-in clears its pair. The API trusts one proxy
hop, Vercel's edge, for the visitor's address.

## Consequences

- The limit holds across every instance, without a separate cache service.
- Someone guessing from elsewhere cannot lock the owner out.
- Every sign-in costs a few extra queries.
