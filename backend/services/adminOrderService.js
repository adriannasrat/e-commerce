const { QueryTypes } = require('sequelize');
const sequelize = require('../config/database');
const { HttpError } = require('../http');
const { Order, OrderLine, Product, ProductMedia, User } = require('../models');
const { toOrder } = require('./orderService');
const { toMedia } = require('./productService');

const DAY_MS = 24 * 60 * 60 * 1000;
const PAGE_SIZE = 10;
const STATUSES = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];

// One word for where an order is, from its payment and its two dates.
const STATUS = `CASE
  WHEN o.status <> 'paid' THEN o.status
  WHEN o.delivered_at IS NOT NULL THEN 'delivered'
  WHEN o.shipped_at IS NOT NULL THEN 'shipped'
  ELSE 'processing' END`;
const stage = (order) => {
  if (order.status !== 'paid') return order.status;
  if (order.delivered_at) return 'delivered';
  return order.shipped_at ? 'shipped' : 'processing';
};

const FROM = `FROM Orders o
  JOIN Users u ON u.id = o.user_id
  JOIN (SELECT order_id, MIN(id) AS first_line, SUM(amount) AS quantity, SUM(amount * unit_price_ore) AS subtotal_ore
        FROM OrderLines GROUP BY order_id) t ON t.order_id = o.id
  JOIN OrderLines f ON f.id = t.first_line
  JOIN Products fp ON fp.id = f.product_id`;

const SORTS = {
  product: 'fp.title',
  id: 'o.id',
  quantity: 't.quantity',
  total: '(t.subtotal_ore + o.delivery_ore)',
  placed: 'o.createdAt',
  status: STATUS,
};

// A choice from a fixed list, or nothing. Anything else is a mistake in the
// request, not something to guess about.
function oneOf(name, value, allowed) {
  if (value === undefined || value === '') return undefined;
  if (!allowed.includes(value)) throw new HttpError(400, `${name} must be one of: ${allowed.join(', ')}`);
  return value;
}

const readDays = (value) => {
  const days = oneOf('days', value, ['1', '7', '30', '90', 'all']) ?? '30';
  return days === 'all' ? null : Number(days);
};

// The filters as SQL. Values only ever travel as replacements.
function readFilters(query) {
  const where = [];
  const replacements = {};
  const add = (condition, values) => {
    where.push(condition);
    Object.assign(replacements, values);
  };

  const days = readDays(query.days);
  if (days) add('o.createdAt >= :from', { from: new Date(Date.now() - days * DAY_MS) });
  const status = oneOf('status', query.status, [...STATUSES, 'review']);
  if (status === 'review') add('o.needs_review = TRUE');
  else if (status) add(`${STATUS} = :status`, { status });
  const delivery = oneOf('delivery', query.delivery, ['standard', 'express']);
  if (delivery) add('o.delivery = :delivery', { delivery });
  const category = oneOf('category', query.category, ['over-ear', 'in-ear']);
  if (category) {
    add(`EXISTS (SELECT 1 FROM OrderLines cl JOIN Products cp ON cp.id = cl.product_id
      WHERE cl.order_id = o.id AND cp.category = :category)`, { category });
  }
  if (query.min_total) {
    const kronor = Number(query.min_total);
    if (!Number.isFinite(kronor) || kronor < 0) throw new HttpError(400, 'min_total must be an amount in kronor');
    add('t.subtotal_ore + o.delivery_ore >= :minimum', { minimum: Math.round(kronor * 100) });
  }
  if (typeof query.q === 'string' && query.q.trim()) {
    // Both sides are lowercased, since TiDB compares text by case. % and _
    // are looked for as written.
    const text = `%${query.q.trim().toLowerCase().replace(/[!%_]/g, '!$&')}%`;
    add(`(LOWER(u.email) LIKE :text ESCAPE '!'
      OR LOWER(CONCAT('RS-', LPAD(o.id, 6, '0'))) LIKE :text ESCAPE '!'
      OR EXISTS (SELECT 1 FROM OrderLines ql JOIN Products qp ON qp.id = ql.product_id
        WHERE ql.order_id = o.id AND LOWER(qp.title) LIKE :text ESCAPE '!'))`, { text });
  }

  const sort = SORTS[oneOf('sort', query.sort, Object.keys(SORTS)) ?? 'placed'];
  const direction = oneOf('dir', query.dir, ['asc', 'desc']) === 'asc' ? 'ASC' : 'DESC';
  return {
    where: where.length ? `WHERE ${where.join(' AND ')}` : '',
    // The id settles ties, so pages never repeat or skip an order.
    order: `ORDER BY ${sort} ${direction}, o.id DESC`,
    replacements,
  };
}

const select = (sql, replacements) => sequelize.query(sql, { replacements, type: QueryTypes.SELECT });

const toAdminOrder = (order) => {
  const products = new Map(order.lines.map((line) => [line.product_id, line.Product]));
  const base = toOrder(order);
  return {
    ...base,
    status: stage(order),
    needs_review: Boolean(order.needs_review),
    customer: { id: order.User.id, email: order.User.email },
    items: base.items.map((item) => {
      const product = products.get(item.product_id);
      return {
        ...item,
        finish: product.finish_name,
        category: product.category,
        image: product.media?.[0] ? toMedia(product.media[0]) : null,
      };
    }),
  };
};

// Loads orders in the order of the given ids.
async function loadOrders(ids) {
  if (!ids.length) return [];
  const main = { model: ProductMedia, as: 'media', where: { role: 'main' }, required: false };
  const orders = await Order.findAll({
    where: { id: ids },
    include: [User, { model: OrderLine, as: 'lines', include: [{ model: Product, include: [main] }] }],
  });
  const byId = new Map(orders.map((order) => [order.id, order]));
  return ids.filter((id) => byId.has(id)).map((id) => toAdminOrder(byId.get(id)));
}

async function findOrders(query) {
  const { where, order, replacements } = readFilters(query);
  const page = Math.max(1, Math.trunc(Number(query.page)) || 1);
  const [[{ total }], rows] = await Promise.all([
    select(`SELECT COUNT(*) AS total ${FROM} ${where}`, replacements),
    select(`SELECT o.id ${FROM} ${where} ${order} LIMIT :limit OFFSET :offset`, {
      ...replacements,
      limit: PAGE_SIZE,
      offset: (page - 1) * PAGE_SIZE,
    }),
  ]);
  return { orders: await loadOrders(rows.map(({ id }) => id)), total: Number(total), page, page_size: PAGE_SIZE };
}

async function getOrder(id) {
  const [order] = Number.isInteger(id) ? await loadOrders([id]) : [];
  if (!order) throw new HttpError(404, 'Order not found');
  return order;
}

module.exports = {
  findOrders,
  getOrder,
};
