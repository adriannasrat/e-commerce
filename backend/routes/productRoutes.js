const express = require('express');
const { HttpError, wrap } = require('../http');
const productService = require('../services/productService');

const router = express.Router();

router.get('/', wrap(async (req, res) => {
  res.json(await productService.getAllProducts());
}));

router.get('/:id', wrap(async (req, res) => {
  const product = await productService.getProductById(req.params.id);
  if (!product) throw new HttpError(404, 'Product not found');
  res.json(product);
}));

module.exports = router;
