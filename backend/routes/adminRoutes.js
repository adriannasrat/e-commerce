const express = require('express');
const { requireAdmin } = require('../auth/session');
const { wrap } = require('../http');
const orderService = require('../services/adminOrderService');
const { getAttention } = require('../services/adminService');

// Everything here sees the whole store, so the guard comes before every route.
const router = express.Router();
router.use(requireAdmin);

router.get('/attention', wrap(async (req, res) => {
  res.json(await getAttention());
}));

router.get('/orders', wrap(async (req, res) => {
  res.json(await orderService.findOrders(req.query));
}));

router.get('/orders/:orderId', wrap(async (req, res) => {
  res.json(await orderService.getOrder(Number(req.params.orderId)));
}));

module.exports = router;
