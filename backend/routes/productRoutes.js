const express = require('express');
const { HttpError, wrap } = require('../http');
const productService = require('../services/productService');

const router = express.Router();

// The catalogue is the same for everyone and every page waits for it, so
// Vercel's CDN answers from a copy. After a minute the next visitor still gets
// that copy while the CDN fetches a new one. Stock may therefore be shown a
// little late, but checkout always checks the real number.
const CDN_CACHE = 'max-age=60, stale-while-revalidate=604800';

router.get('/', wrap(async (req, res) => {
  const products = await productService.getAllProducts();
  // An empty catalogue is not worth keeping. Browsers never see this header.
  if (products.length) res.set('Vercel-CDN-Cache-Control', CDN_CACHE);
  res.json(products);
}));

router.get('/:id', wrap(async (req, res) => {
  const product = await productService.getProductById(req.params.id);
  if (!product) throw new HttpError(404, 'Product not found');
  res.json(product);
}));

module.exports = router;
