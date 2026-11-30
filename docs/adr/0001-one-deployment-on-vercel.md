# 1. Deploy the storefront and the API together on Vercel

Date: 2026-11-13 · Status: Accepted

## Context

RESONANCE is a portfolio demo that anyone should be able to open at a public
address. The roadmap allows free hosting tiers only. The storefront is a React
build, and the API is an Express app over one database.

## Decision

Both deploy as one Vercel project. The built storefront and `public/media` are
served from Vercel's CDN. `api/index.js` exports the same Express app that runs
locally as one serverless function, and `vercel.json` rewrites `/api/*` to it,
so the browser sees a single origin. Every merge to `main` deploys.

## Consequences

- One repository, one deploy and no cross-origin cookies or CORS rules.
- The API has no long-running process. Anything kept in memory, such as a
  counter, is lost between requests, so state lives in the database
  (see [9](0009-failed-sign-ins-in-the-database.md)).
- Cold starts add latency to the first request after a quiet spell.
