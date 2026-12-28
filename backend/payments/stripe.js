const Stripe = require('stripe');
const { readEnvironment } = require('../config/environment');
const { HttpError } = require('../http');

// Stripe Checkout hosts the payment page, so card details never reach this
// site. Only this module talks to Stripe; tests replace its methods.
let client;
let clientKey;
function stripe() {
  const { secretKey, apiUrl } = readEnvironment().stripe;
  if (!secretKey) throw new HttpError(503, 'Payments are not set up yet');
  if (clientKey !== `${secretKey} ${apiUrl}`) {
    // The end-to-end tests point the client at a local stand-in for Stripe.
    const local = apiUrl && new URL(apiUrl);
    client = new Stripe(
      secretKey,
      local ? { host: local.hostname, port: Number(local.port), protocol: 'http' } : undefined,
    );
    clientKey = `${secretKey} ${apiUrl}`;
  }
  return client;
}

// Unpaid orders hold their stock this long. Stripe allows 30 minutes at least.
const HOLD_MINUTES = 31;

const TEST_MODE_NOTE =
  'This is a demo, so no real money is taken. If no card is filled in, use the test card 4242 4242 4242 4242 with any future expiry date and any CVC.';

// Stripe's page keeps its card fields to itself, but it does offer a returning
// customer their saved card. Everyone therefore pays as one demo customer, with
// an address nobody owns and Stripe's test card saved: nothing to type, and no
// visitor's email is ever sent to Stripe.
const DEMO_CUSTOMER = { name: 'Demo Visitor', email: 'demo.visitor@example.com' };

async function findDemoCustomer() {
  const { customers, paymentMethods } = stripe();
  const [found] = (await customers.list({ email: DEMO_CUSTOMER.email, limit: 1 })).data;
  const customer = found ?? await customers.create(DEMO_CUSTOMER);
  const [saved] = (await customers.listPaymentMethods(customer.id, { type: 'card', limit: 1 })).data;
  const card = saved ?? await paymentMethods.attach('pm_card_visa', { customer: customer.id });
  // Checkout fills in a saved card only once it may be shown again and has the
  // details Checkout would otherwise ask for.
  if (card.allow_redisplay !== 'always') {
    await paymentMethods.update(card.id, {
      allow_redisplay: 'always',
      billing_details: { ...DEMO_CUSTOMER, address: { country: 'SE' } },
    });
  }
  return customer.id;
}

// Looked up once per process. Without it the visitor can still pay by typing
// the test card, so a failure is not passed on, and the next order tries again.
let demoCustomer;
function demoCustomerId() {
  demoCustomer ??= findDemoCustomer().catch(() => {
    demoCustomer = undefined;
  });
  return demoCustomer;
}

// What Stripe Checkout shows, in the storefront's colours: every line at the price it was ordered at, with
// its finish and picture, delivery when it costs anything, and how to pay in
// test mode beside the pay button.
// When the order was placed. Both the hold and the idempotency key follow
// from it, so every request for one order is the same request to Stripe, and
// an order id reused after a database reset never meets an older key.
const placedAt = (order) => new Date(order.placed_at).getTime();

// Stripe fetches the pictures itself and cannot reach localhost, so a store
// running there borrows them from the live site.
const LIVE_SITE = 'https://resonance-commerce.vercel.app';

function checkoutParams({ order, origin, customer }) {
  const pictures = origin.startsWith('https://') ? origin : LIVE_SITE;
  const picture = (path) => (path ? [`${pictures}/media/${path}`] : undefined);
  const line = (name, unitAmount, quantity, description, images) => ({
    quantity,
    price_data: { currency: 'sek', unit_amount: unitAmount, product_data: { name, description, images } },
  });
  const lineItems = order.items.map((item) =>
    line(item.title, item.unit_price_ore, item.amount, item.details || undefined, picture(item.image)));
  if (order.delivery_ore) lineItems.push(line('Express delivery', order.delivery_ore, 1));
  return {
    mode: 'payment',
    customer,
    allowed_payment_method_types: ['card'],
    wallet_options: { link: { display: 'never' } },
    locale: 'en',
    branding_settings: {
      display_name: 'RESONANCE',
      background_color: '#ffffff',
      button_color: '#b8461b',
      border_style: 'rounded',
      font_family: 'inter',
      icon: { type: 'url', url: `${pictures}/logo512.png` },
    },
    line_items: lineItems,
    client_reference_id: String(order.id),
    metadata: { order_id: String(order.id) },
    custom_text: { submit: { message: TEST_MODE_NOTE } },
    expires_at: Math.floor(placedAt(order) / 1000) + HOLD_MINUTES * 60,
    success_url: `${origin}/order/${order.id}?payment=done`,
    cancel_url: `${origin}/order/${order.id}`,
  };
}

const payments = {
  assertReady() {
    stripe();
  },

  async openCheckout({ order, origin }) {
    const session = await stripe().checkout.sessions.create(
      checkoutParams({ order, origin, customer: await demoCustomerId() }),
      // A retried request for the same order gets the same session.
      { idempotencyKey: `order-${order.id}-${placedAt(order)}` },
    );
    return { id: session.id, url: session.url };
  },

  // The payment page of an unpaid order, or null once it has closed.
  async checkoutUrl(sessionId) {
    const session = await stripe().checkout.sessions.retrieve(sessionId);
    return session.status === 'open' ? session.url : null;
  },

  // Whether Stripe has taken the payment. A visitor is waiting for the answer,
  // so a slow call is given up; the page asks again.
  async isPaid(sessionId) {
    const session = await stripe().checkout.sessions.retrieve(
      sessionId,
      {},
      { timeout: 3000, maxNetworkRetries: 0 },
    );
    return session.payment_status === 'paid';
  },

  // Closes an unpaid order's payment page, so it can no longer take a payment.
  // False when Stripe has already completed it.
  async closeCheckout(sessionId) {
    try {
      await stripe().checkout.sessions.expire(sessionId);
      return true;
    } catch (error) {
      // Only an open page can be expired; a closed one says how it ended.
      const { status } = await stripe().checkout.sessions.retrieve(sessionId);
      if (status === 'expired') return true;
      if (status === 'complete') return false;
      throw error;
    }
  },

  // Only events signed with the webhook secret are trusted.
  readEvent(rawBody, signature) {
    const { webhookSecret } = readEnvironment().stripe;
    if (!webhookSecret) throw new HttpError(503, 'Payments are not set up yet');
    try {
      return stripe().webhooks.constructEvent(rawBody, signature, webhookSecret);
    } catch (error) {
      if (error.status) throw error;
      throw new HttpError(400, 'Invalid signature');
    }
  },
};

module.exports = { checkoutParams, payments };
