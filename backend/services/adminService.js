const { Op } = require('sequelize');
const { Order, Product } = require('../models');

// At or below this, a product is worth restocking.
const LOW_STOCK = 5;

// What is waiting for the person running the store. Retired models and the
// ones that never belonged to the storefront are not restocked.
async function getAttention() {
  const [toPack, unpaid, lowStock] = await Promise.all([
    Order.count({ where: { status: 'paid' } }),
    Order.count({ where: { status: 'pending' } }),
    Product.findAll({
      where: { retired_at: null, category: { [Op.ne]: null }, stock_quantity: { [Op.lte]: LOW_STOCK } },
      order: [['stock_quantity', 'ASC'], ['id', 'ASC']],
    }),
  ]);
  return {
    orders_to_pack: toPack,
    unpaid_orders: unpaid,
    low_stock: lowStock.map(({ id, title, stock_quantity: stock }) => ({ id, title, stock_quantity: stock })),
  };
}

module.exports = { getAttention };
