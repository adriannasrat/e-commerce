# 2. Change the schema only through versioned migrations, on MariaDB and TiDB

Date: 2026-11-05, hosting chosen 2026-11-13 · Status: Accepted

## Context

The original project rebuilt its tables with a destructive script. Existing
data must now be preserved. Locally and in CI the database is MariaDB; the
free hosted database is TiDB Cloud Starter, which speaks MySQL.

## Decision

Every schema change is a numbered Umzug migration in `backend/migrations`. A
production deploy runs pending migrations before the new code goes live
(`scripts/vercel-build.js`), and a failed migration stops the deploy. Preview
deploys never touch the production database. Migrations are written for both
engines: one change per statement, which TiDB requires.

## Consequences

- Data survives every deploy, and the schema's history is readable in order.
- A developer must run `npm run migrate` after pulling a branch with a new
  migration, or the API fails on the missing table or column.
- TiDB ignores CHECK constraints until they are enabled on the cluster, so the
  application code must not rely on them alone.
