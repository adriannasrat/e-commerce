# RESONANCE

[![CI](https://github.com/adriannasrat/e-commerce/actions/workflows/ci.yml/badge.svg)](https://github.com/adriannasrat/e-commerce/actions/workflows/ci.yml)

A headphone storefront built as a portfolio project with React, Express and
MariaDB. Accounts, the cart and checkout are real, and payments run through
Stripe in test mode, so no real money is ever taken.

**Live demo: [resonance-commerce.vercel.app](https://resonance-commerce.vercel.app)**

Add something to the bag and check out with *Continue with the demo*, which needs
no email or password. On Stripe's page a test card is already filled in, so just
press *Pay*. Demo accounts and their orders are cleared every night.

<p align="center">
  <img src="docs/screenshots/home.jpg" alt="The home page: Less noise. More feeling., above graphite over-ear headphones" width="74%">
  <img src="docs/screenshots/home-phone.jpg" alt="The home page on a phone" width="24%">
</p>

<p align="center">
  <img src="docs/screenshots/collection.jpg" alt="The over-ear collection with a gallery of models" width="100%">
</p>

<p align="center">
  <img src="docs/screenshots/product.jpg" alt="The Atlas product page with its finishes and Add to bag" width="100%">
</p>

<p align="center">
  <img src="docs/screenshots/bag.jpg" alt="The bag with Atlas and two Prism" width="100%">
</p>

## Features

- A catalogue of over-ear and in-ear models served by the API, with loading, empty and error states.
- Product pages with image views, zoom, product films and related models.
- Sign up and sign in with hashed passwords and httpOnly session cookies.
- A bag that lives in the browser for guests and merges into the server cart on sign-in.
- A checkout that locks stock, buys at most once per cart and freezes prices in the order history.
- An account page at `/account` with every order, its status and a link to its details.
- An admin interface at `/admin`, for accounts with the admin role, that starts with what needs doing.
- Keyboard focus handling and reduced-motion support throughout.

## Stack

| Area | Technology |
| --- | --- |
| Frontend | React 19, MUI and Emotion, TanStack Query for server state, built with Vite |
| Language | JavaScript, with TypeScript adopted gradually |
| API | Node.js and Express |
| Database | MariaDB with Sequelize and versioned Umzug migrations |
| Tests | Vitest and React Testing Library, Node's test runner, GitHub Actions |

## Architecture

```mermaid
flowchart TB
  visitor(["Visitor's browser"])
  subgraph vercel["Vercel"]
    direction LR
    site["Storefront<br/>React build, pictures and films on the CDN"]
    api["API<br/>Express in one serverless function<br/>routes → services → models"]
    cron["Vercel Cron<br/>every night at 03:00 UTC"]
  end
  stripe["Stripe Checkout<br/>test mode"]
  db[("TiDB Cloud<br/>MySQL-compatible database")]

  visitor -- "pages, pictures, films" --> site
  visitor -- "/api/v1 with a session cookie" --> api
  visitor -- "pays on Stripe's page" --> stripe
  cron -- "demo reset" --> api
  api -- "opens and closes payment pages" --> stripe
  api -- "Sequelize, migrations on deploy" --> db
  stripe -- "signed webhook" --> api
```

The frontend lives in `src/features/storefront/`, grouped by feature with
styles beside their components. Every page has its own URL, such as `/store` or
`/product/form-05`, and `routes.ts` both builds and reads those addresses. The
session, the catalogue and the signed-in cart live in one TanStack Query cache.
Cart changes and checkout run one at a time, each on the latest server result. In
development Vite proxies `/api/v1` calls to Express, so the browser sees a single origin.

Every page needs the catalogue, so `index.html` requests it alongside the scripts
and Vercel's CDN answers from a copy that it refreshes in the background. A stock
figure on screen can therefore be a little old; checkout reads the real one.

The API separates HTTP routes from services and Sequelize models. A few decisions
carry most of the weight:

- **Prices are stored in öre** as integers, so totals never suffer from rounding.
- **Sessions are opaque tokens** in an httpOnly cookie, and only a digest is stored.
  Routes act on the signed-in user and never accept a user id.
- **Guessing passwords is slowed down.** Five wrong passwords for one email from
  one address, or twenty from one address in all, pause sign-in there for 15
  minutes. Only digests of the email and address are kept, and someone guessing
  elsewhere cannot lock the owner out.
- **A cart is the bag, and it stays until it is paid for.** The database allows
  one per user. Checking out gives it an order with its own lines and an
  explicit status: `pending`, `paid` or `cancelled`. The bag keeps its items
  while the payment is open, changing the bag closes that payment, and only a
  confirmed payment empties it.
- **Placing an order runs in a single transaction.** Stock rows are locked in a
  fixed order to avoid deadlocks, and a repeated request for an unchanged bag
  returns its open order.
- **Only Stripe's own word marks an order paid.** The order reserves its
  stock, then Stripe Checkout takes the payment outside any database
  transaction. When the visitor returns, the API asks Stripe whether it is paid,
  so nobody waits for the webhook; the signed webhook covers those who never
  return. A payment page that expires cancels the order and returns its
  stock, and repeated or late events change nothing.
- **A demo account lasts one visit.** Signing out closes its open payments,
  returns their stock and removes the account with its bag and orders.

Paying for the bag, from checkout to a paid order:

```mermaid
sequenceDiagram
  participant B as Browser
  participant A as API
  participant D as Database
  participant S as Stripe
  B->>A: POST /orders with the bag and delivery
  A->>D: One transaction: lock the bag and stock, reserve stock, create a pending order
  A->>S: Open a Checkout page, outside the transaction
  A-->>B: checkout_url
  B->>S: Pay with the test card
  S->>A: checkout.session.completed, signed
  A->>D: Mark the order paid and empty the bag
  S-->>B: Back to /order/:id
  B->>A: POST /orders/:id/confirm
  A->>S: Is it paid? Asked only if the webhook has not arrived
  A-->>B: The paid order
```

## Run it locally

You need Node.js 26, as pinned in `.nvmrc`, and MariaDB 11.

1. Install dependencies.

   ```bash
   npm ci
   ```

2. Create a database and a user for it in MariaDB.

   ```sql
   CREATE DATABASE shop_db;
   CREATE USER 'webshop_user'@'localhost' IDENTIFIED BY 'your-local-password';
   GRANT ALL PRIVILEGES ON `shop_db`.* TO 'webshop_user'@'localhost';
   ```

3. Create a `.env` file in the repository root.

   ```dotenv
   DB_NAME=shop_db
   DB_USER=webshop_user
   DB_PASS=your-local-password
   ```

4. Apply the migrations, then start the API and the storefront in separate terminals.

   ```bash
   npm run migrate
   npm run start:api
   npm start
   ```

The storefront opens at http://localhost:3000 and the API runs on port 5001.
See [backend development](docs/BACKEND_DEVELOPMENT.md) for every setting.

### Images and films

Images and films live in `public/media/` and ship with the storefront to its CDN.
Each product's cut-out, gallery views and film are rows in the `ProductMedia`
table, which the API returns with the product. Editorial photos and films are
listed in `lifestyleImages.js` and `ui/films.js`. Every path goes through
`mediaUrl`, so setting `VITE_MEDIA_BASE_URL` at build time serves the media from
another host. `scripts/whiten-films.sh` rebuilds the films from local originals,
up to 1280 px wide and again 720 px wide for phones, which load the smaller copy.
Each film is a silent H.264 loop of a few hundred kilobytes, and none starts
downloading before it comes on screen, except the one at the top of the home page.

Each cut-out and photo also exists in smaller widths, such as
`atlas-640w.webp`, so a phone never downloads the file a large screen needs.
Photos list them in `srcset`; cut-outs are drawn in SVG, which has no `srcset`,
so they measure the size they are drawn at and pick a copy themselves. After
adding or replacing an image, run `node scripts/resize-media.js`, which writes
the copies and the list of widths in `media-sizes.json`.

## Deployment

The storefront and the API deploy together to Vercel. The built storefront and
`public/media` are served from its CDN, and `api/index.js` runs the same Express
app as a serverless function, so `/api/v1` shares the site's origin and the
session cookie. A production deploy runs the database migrations first, through
`scripts/vercel-build.js`, and a failed migration stops the deploy. Preview
deploys never migrate. Every merge to `main` deploys.

`vercel.json` sends security headers with every page: a Content Security
Policy that allows scripts, media and API calls from the site itself only,
and forbids framing, together with `nosniff`, a strict referrer policy and a
Permissions-Policy. The API sets its own with helmet.

The database is a MySQL-compatible TiDB Cloud Starter cluster. Production needs
`NODE_ENV=production`, `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASS`, `DB_NAME` and
`DB_SSL=true`, set in the Vercel project. TiDB ignores CHECK constraints until
`SET GLOBAL tidb_enable_check_constraint = ON` has been run once on the cluster.

Visitors can sign in to a demo account of their own without a password. Every
night at 03:00 UTC, Vercel Cron calls `/api/v1/demo/reset`, which removes every
customer account with all bags and orders and refills the stock. Admins stay. The call needs
`CRON_SECRET` set in the Vercel project, and the reset refuses all calls without it.

Payments need `STRIPE_SECRET_KEY`, a test-mode key, and `STRIPE_WEBHOOK_SECRET`
from a Stripe webhook that sends the `checkout.session.completed`,
`checkout.session.expired`, `checkout.session.async_payment_succeeded` and
`checkout.session.async_payment_failed` events to `/api/v1/payments/webhook`.
The API refuses to start with a live key.

To pay locally, run `npm run migrate`, then start the API with the webhook
secret of the Stripe CLI:

```bash
STRIPE_WEBHOOK_SECRET=$(stripe listen --print-secret) npm run start:api
```

In a second terminal, forward Stripe's events to it:

```bash
stripe listen --forward-to localhost:5001/api/v1/payments/webhook --events checkout.session.completed,checkout.session.expired,checkout.session.async_payment_succeeded,checkout.session.async_payment_failed
```

Stripe's page offers the saved test card of one shared demo customer, which the
API creates in your Stripe sandbox the first time.
Stripe cannot fetch pictures from localhost, so locally its page shows the ones
from the live site.

### Managing the store

Sign up on the site, then make that account an admin and open `/admin`:

```bash
npm run make-admin -- you@example.com
```

The command changes the database your environment points at. No page or request
can grant the role.

## Tests

| Command | Covers |
| --- | --- |
| `npm test` | Storefront components and flows, in watch mode |
| `npm run lint` | ESLint on the storefront |
| `npm run typecheck` | The TypeScript compiler on `.ts` and `.tsx` files |
| `npm run test:api` | API configuration and startup, without a database |
| `DB_NAME=shop_test npm run test:db` | Migrations, accounts, cart and checkout against MariaDB |
| `DB_NAME=shop_test npm run test:e2e` | Browsing, the bag, sign-in and paying, in Chromium with Playwright |

The database and end-to-end tests empty their database, so they refuse any name
that does not end in `_test`. The database user needs full privileges on that
database. The end-to-end tests build the storefront and start it, the API and a
local stand-in for Stripe on ports 4173, 5101 and 12111, so they need no network
or Stripe keys. Run `npx playwright install chromium` once before the first run.
GitHub Actions runs all of these and a production build on every pull request.

## Project layout

| Path | Purpose |
| --- | --- |
| `src/features/storefront/` | The storefront: pages, bag, account forms and styles |
| `src/features/admin/` | The admin interface at `/admin` |
| `backend/app.js`, `backend/server.js` | Express setup and server startup |
| `backend/routes/`, `backend/services/`, `backend/models/` | HTTP, business logic and persistence |
| `backend/migrations/` | Versioned database migrations |
| `backend/tests/` | API tests, with database tests in `backend/tests/db/` |
| `docs/` | Roadmap, backend notes and styling guidance |

## Further reading

- [Roadmap](docs/ROADMAP.md)
- [Architecture decisions](docs/adr/README.md), one short record per major decision
- [Case study: the checkout](docs/CHECKOUT_CASE_STUDY.md), how payment, stock and the bag stay consistent
- [Lighthouse results](docs/LIGHTHOUSE.md), performance 97 to 100 on every measured page, and what was fixed to get there
- [Backend development](docs/BACKEND_DEVELOPMENT.md)
- [Styling architecture](docs/STYLING.md)

## License

The code is released under the [MIT License](LICENSE). The images and films in
`public/media` and the screenshots in `docs/screenshots` are not covered by it.

Built by [Adrian](https://a-n-v.vercel.app/).
