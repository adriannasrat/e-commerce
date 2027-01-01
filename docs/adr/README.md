# Architecture decision records

Each record explains one decision that shapes this project: what prompted it,
what was chosen and what it costs. Records are not edited after the fact; a
later decision that changes one gets a record of its own.

1. [Deploy the storefront and the API together on Vercel](0001-one-deployment-on-vercel.md)
2. [Change the schema only through versioned migrations, on MariaDB and TiDB](0002-versioned-migrations-mariadb-and-tidb.md)
3. [Store prices as whole öre](0003-prices-in-ore.md)
4. [Keep sessions as opaque tokens in an httpOnly cookie](0004-opaque-session-tokens.md)
5. [Keep orders apart from carts, with explicit statuses](0005-orders-separate-from-carts.md)
6. [Take payment with Stripe Checkout, confirmed only by its webhook](0006-stripe-checkout-confirmed-by-webhook.md)
7. [Keep the bag until its payment goes through](0007-bag-stays-until-paid.md)
8. [Give every visitor a demo account of their own, reset every night](0008-demo-accounts.md)
9. [Count failed sign-ins in the database](0009-failed-sign-ins-in-the-database.md)
10. [Serve media from the storefront's CDN, in sizes that fit the screen](0010-media-on-the-cdn-in-fitting-sizes.md)
11. [Replace Stripe with a local stand-in in the end-to-end tests](0011-stripe-stand-in-for-end-to-end-tests.md)
12. [Ask Stripe about the payment when the visitor returns](0012-ask-stripe-when-the-visitor-returns.md)
13. [Pay as one demo customer with a saved test card](0013-one-demo-customer-at-stripe.md)
14. [Give accounts a role, and hand out admin only from the command line](0014-one-admin-role.md)
15. [Keep shipping and delivery beside the payment status](0015-fulfilment-beside-payment.md)
