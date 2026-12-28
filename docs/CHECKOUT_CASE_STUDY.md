# Case study: the checkout

The checkout is where a storefront can lose money or stock, or the visitor's
trust. This note explains how RESONANCE's checkout is designed, what each choice
protects against, and what it costs. The individual decisions are recorded in
[docs/adr](adr/README.md); this note shows how they fit together.

## The problem

A visitor fills a bag and pays on Stripe's hosted page. Between those two steps
several things can go wrong:

- Two visitors buy the last pair at the same moment.
- A double click, a retry or a slow network sends the same order twice.
- The price changes after the order is placed.
- The visitor goes back from Stripe, changes the bag, or simply leaves.
- Stripe's confirmation arrives late, twice, or for a page that has already
  closed.
- Someone opens the return address by hand to claim a payment never made.

## The guarantees

The roadmap sets five rules that every change to the checkout must keep:

1. The server calculates prices and validates quantities.
2. Purchased lines keep the price they were bought at.
3. Two buyers can never both get the last item.
4. A repeated request never buys twice.
5. Payment provider calls never run inside a database transaction.

The design adds two more, learned from using it:

6. Leaving Stripe never loses the bag.
7. A payment always matches the bag it was opened for.

## The flow

```mermaid
stateDiagram-v2
  direction LR
  [*] --> Bag
  Bag --> Pending: checkout reserves stock
  Pending --> Paid: Stripe says it is paid
  Pending --> Cancelled: cancelled, bag changed or page expired
  Cancelled --> Bag: stock returns
  Paid --> [*]: bag emptied
```

1. **Reserve.** `POST /api/v1/orders` runs one database transaction. It locks
   the bag, then each product in id order, checks stock, lowers it, and writes
   a `pending` order whose lines copy the current prices in öre. Delivery is
   priced by the server from a fixed list. If any line is short, nothing is
   written.
2. **Open the payment.** Only after that transaction commits does the API ask
   Stripe for a Checkout page. If Stripe fails, the order is cancelled and its
   stock returns, so an order that could never be paid never lingers.
3. **Pay.** The visitor pays on Stripe's page, so card details never reach the
   site.
4. **Confirm.** Stripe calls `POST /api/v1/payments/webhook`. The API checks
   Stripe's signature over the raw body, then marks the order `paid` and
   empties the bag in one transaction. When the visitor returns to
   `/order/:id`, the API also asks Stripe directly, so whichever answer comes
   first confirms the order.

## The decisions that carry it

**Stock is reserved before payment, not after.** Taking payment first and
reserving after would mean refunding a visitor who paid for something already
sold. Reserving first means stock can be held by someone who never pays, so
each payment page expires after about 30 minutes and Stripe's
`checkout.session.expired` event returns the stock. *Cost:* an unpaid bag holds
stock for up to half an hour.

**Rows are locked in a fixed order.** Two bags with the same models in
opposite order would otherwise lock each other and deadlock. Locking products
by id means the second checkout waits, then sees the true stock. A database
test runs two opposite bags at once to prove it.

**Repeats find the same order.** A repeated request for an unchanged bag
returns its open order and the same Stripe page. Stripe's idempotency key is
`order-<id>-<placed at>`, so a retry of the Stripe call never opens a second
page. Once paid, the bag no longer exists and a repeat finds the paid order. A
test sends five checkouts for the same bag at once and gets one order.

**Only Stripe's own word marks an order paid.** The return from Stripe arrives
through the visitor's browser and can be forged, so it proves nothing. The API
trusts two answers: the webhook, signed with a secret only Stripe and the API
share, and Stripe's reply when the API asks about the session itself. An
earlier version had only the webhook, which left the visitor waiting for as
long as it was late. Now the visitor is answered at once, and the webhook
covers those who close the tab. Marking paid checks that the order is still
`pending` and belongs to that Stripe session, so whichever comes second changes
nothing. *Cost:* one extra call to Stripe when the visitor returns before the
webhook has arrived.

**The bag stays until the payment goes through.** An earlier version emptied
the bag when the order was placed. A visitor who went back from Stripe found
nothing there. Now the bag keeps its items, and the bag and the order page
offer *Continue to payment* or *Cancel payment*. Cancelling closes Stripe's
page first, outside any transaction, so it can no longer take money, then
returns the stock. *Cost:* a bag can have several orders over time, so the
rule of one open order per bag lives in code under the bag's lock rather than
in a unique index.

**A changed bag closes its payment.** If the visitor changes a quantity or the
delivery while a payment is open, the old Stripe page is closed before a new
order is made. Otherwise the visitor could pay for a bag that no longer
exists. *Cost:* one extra call to Stripe when the bag changes.

**A payment taken at the last moment wins.** If Stripe has already taken the
payment when the visitor presses *Cancel*, closing the page fails. The API then
refuses to cancel and the order becomes paid when the webhook arrives. A paid
order is never undone by the site.

## How it is tested

| Level | What it proves |
| --- | --- |
| Database tests against MariaDB, in CI | Stock is reserved and prices frozen; five parallel requests buy once; two buyers cannot both get the last item; opposite bags do not deadlock; one short line leaves everything untouched; only a signed event marks an order paid, once; an expired page returns stock; a paid order is never cancelled. |
| Component tests with Vitest | Sign-in inside checkout, express delivery in the total, the bag after returning from Stripe, and the order page waiting for confirmation. |
| End-to-end with Playwright, in CI | Browse, add to bag, sign in, pay and see the order paid; leave the payment and find the bag intact, then cancel it. Runs against a local stand-in for Stripe that sends signed webhooks, so CI needs no network or keys. |

## What was left out

- **Real payments, refunds and receipts.** Payments stay in test mode, and the
  API refuses to start with a live key.
- **Delivery addresses and taxes.** The demo ships nothing, so it asks for no
  address and prices include VAT as shown.

## What I would do next

- Move the 30-minute hold into the product's own reservation table if stock
  ever became scarce enough for abandoned bags to matter.
- Send the order confirmation by email once the webhook marks it paid.
- Add an admin view of pending and cancelled orders.
