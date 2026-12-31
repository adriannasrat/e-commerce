const test = require('node:test');
const assert = require('node:assert/strict');
const { startApi } = require('./helper');

test('the admin role', async (t) => {
  process.env.CRON_SECRET = 'test-cron-secret';
  t.after(() => delete process.env.CRON_SECRET);
  const visitor = await startApi(t);
  const { Product, User } = require('../../models');
  const { makeAdmin } = require('../../services/userService');
  const signUp = async (email, extra) => {
    const api = visitor();
    const { body } = await api('POST', '/users/signup', { email, password: 'long enough', ...extra });
    return { api, user: body };
  };
  const owner = await signUp('owner@example.test');
  const customer = await signUp('customer@example.test', { role: 'admin' });

  await t.test('signing up always makes a customer, whatever the request says', async () => {
    assert.equal(customer.user.role, 'customer');
    assert.equal((await customer.api('GET', '/users/me')).body.role, 'customer');
  });

  await t.test('guests, customers and demo visitors are kept out', async () => {
    const demo = visitor();
    await demo('POST', '/demo/sign-in');
    assert.equal((await visitor()('GET', '/admin/attention')).status, 401);
    assert.equal((await customer.api('GET', '/admin/attention')).status, 403);
    assert.equal((await demo('GET', '/admin/attention')).status, 403);
    // Unknown addresses answer the same, so they reveal nothing either.
    assert.equal((await customer.api('GET', '/admin/anything')).status, 403);
  });

  await t.test('only an existing account can be made an admin', async () => {
    await assert.rejects(makeAdmin('nobody@example.test'), { status: 404 });
    await assert.rejects(makeAdmin(undefined), { status: 400 });
  });

  await t.test('an admin sees what needs doing, and losing the role takes effect at once', async () => {
    await makeAdmin(' Owner@Example.test ');
    assert.equal((await owner.api('GET', '/users/me')).body.role, 'admin');

    await Product.update({ stock_quantity: 3 }, { where: { slug: 'silver' } });
    await Product.update({ stock_quantity: 0 }, { where: { slug: 'white' } }); // retired
    const [atlas] = await Product.findAll({ where: { slug: 'black' } });
    const { body: cart } = await customer.api('PUT', `/cart/items/${atlas.id}`, { amount: 1 });
    await customer.api('POST', '/orders', { cartId: cart.id });

    const { status, body } = await owner.api('GET', '/admin/attention');
    assert.equal(status, 200);
    assert.equal(body.orders_to_pack, 0);
    assert.equal(body.unpaid_orders, 1);
    assert.deepEqual(body.low_stock.map(({ title, stock_quantity: stock }) => [title, stock]), [['Halo', 3]]);

    await User.update({ role: 'customer' }, { where: { id: owner.user.id } });
    assert.equal((await owner.api('GET', '/admin/attention')).status, 403);
  });

  await t.test('the nightly reset keeps the admin and removes everyone else', async () => {
    await makeAdmin('owner@example.test');
    const reset = await visitor()('GET', '/demo/reset', undefined, { authorization: 'Bearer test-cron-secret' });
    assert.equal(reset.status, 204);
    assert.deepEqual((await User.findAll()).map(({ email }) => email), ['owner@example.test']);
    // Every session ends, so the admin signs in again.
    assert.equal((await owner.api('GET', '/users/me')).body, null);
    const again = await visitor()('POST', '/users/signin', { email: 'owner@example.test', password: 'long enough' });
    assert.equal(again.body.role, 'admin');
  });
});
