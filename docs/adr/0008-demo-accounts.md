# 8. Give every visitor a demo account of their own, reset every night

Date: 2026-11-17, removal on sign-out 2026-11-24 · Status: Accepted

## Context

Anyone should be able to try checkout without signing up, and visitors must
never see each other's bags or orders.

## Decision

"Continue with the demo" creates a fresh account with a random, never-shown
password. Signing out of it closes its open payments, returns their stock and
deletes the account with everything in it. Every night at 03:00 UTC Vercel
Cron calls `/api/v1/demo/reset`, protected by `CRON_SECRET`, which removes all
visitor data and refills the stock.

## Consequences

- No shared demo login, and no visitor sees another's data.
- The catalogue's stock recovers every day, whatever visitors do.
- Demo accounts cannot be returned to after signing out.
