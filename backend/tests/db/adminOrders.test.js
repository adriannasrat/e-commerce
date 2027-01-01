const test = require('node:test');
const assert = require('node:assert/strict');
const { fakeStripe, startApi } = require('./helper');

test('orders in the admin', async (t) => {
  const visitor = await startApi(t);
  const { Product } = require('../../models');
  const { makeAdmin } = require('../../services/userService');
  const signUp = async (email) => {
    const api = visitor();
    await api('POST', '/users/signup', { email, password: 'long enough' });
    return api;
  };
  const owner = await signUp('owner@example.test');
  const ada = await signUp('ada@example.test');
  const bo = await signUp('bo_b@example.test');
  await makeAdmin('owner@example.test');
  const product = Object.fromEntries((await Product.findAll()).map((row) => [row.slug, row]));

  const order = async (api, slugs, delivery = 'standard') => {
    let cart;
    for (const [slug, amount] of Object.entries(slugs)) {
      ({ body: cart } = await api('PUT', `/cart/items/${product[slug].id}`, { amount }));
    }
    const { body } = await api('POST', '/orders', { cartId: cart.id, delivery });
    return body.id;
  };
  const pay = async (api, id) => {
    fakeStripe.sessions.get(`cs_test_${id}`).paid = true;
    await api('POST', `/orders/${id}/confirm`);
  };
  const list = async (query = '') => (await owner('GET', `/admin/orders?${query}`)).body;
  const ids = async (query) => (await list(query)).orders.map(({ id }) => id);

  const first = await order(ada, { black: 1 });
  await pay(ada, first);
  const second = await order(ada, { silver: 2, 'pocket-05': 1 }, 'express');
  await pay(ada, second);
  const third = await order(bo, { 'pocket-05': 1 });

  await t.test('customers are kept out of every route', async () => {
    for (const [method, url] of [
      ['GET', '/admin/orders'], ['GET', `/admin/orders/${first}`],
    ]) {
      assert.equal((await ada(method, url, method === 'POST' ? { ids: [first] } : undefined)).status, 403, url);
      assert.equal((await visitor()(method, url)).status, 401, url);
    }
  });

  await t.test('the list shows every customer, newest first, with what was bought', async () => {
    const { orders, total } = await list();
    assert.equal(total, 3);
    assert.deepEqual(orders.map(({ id, status }) => [id, status]), [[third, 'pending'], [second, 'processing'], [first, 'processing']]);
    assert.equal(orders[1].customer.email, 'ada@example.test');
    assert.equal(orders[1].total_ore, 2 * 249000 + 109000 + 14900);
    assert.deepEqual(orders[1].items.map(({ title, finish, category }) => [title, finish, category]), [
      ['Halo', 'Silver', 'over-ear'], ['Pearl', 'Chalk', 'in-ear'],
    ]);
    assert.equal(orders[1].items[0].image.path, 'products/halo.webp');
    assert.equal(orders[1].customer.password, undefined);
  });

  await t.test('search, filters and sorting work together', async () => {
    assert.deepEqual(await ids('q=ADA'), [second, first]);
    assert.deepEqual(await ids('q=pearl'), [third, second]);
    assert.deepEqual(await ids(`q=rs-00000${first}`), [first]);
    assert.deepEqual(await ids('q=o_b'), [third]);
    assert.deepEqual(await ids('q=%25'), []);
    assert.deepEqual(await ids("q=' OR 1=1 --"), []);
    assert.deepEqual(await ids('status=pending'), [third]);
    assert.deepEqual(await ids('delivery=express'), [second]);
    assert.deepEqual(await ids('category=over-ear'), [second, first]);
    assert.deepEqual(await ids('min_total=1790'), [second, first]);
    assert.deepEqual(await ids('sort=total&dir=asc'), [third, first, second]);
    assert.deepEqual(await ids('sort=product&dir=asc'), [first, second, third]);
    assert.deepEqual(await ids('page=2'), []);
    for (const bad of ['status=lost', 'sort=password', 'days=5', 'min_total=many']) {
      assert.equal((await owner('GET', `/admin/orders?${bad}`)).status, 400, bad);
    }
  });
});
