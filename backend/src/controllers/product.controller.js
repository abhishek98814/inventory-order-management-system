const asyncHandler = require('../utils/asyncHandler');
const productService = require('../services/product.service');

const list = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';

  const data = await productService.list({ user: req.user, page, limit, search });
  res.status(200).json({ status: 'success', data });
});

const getOne = asyncHandler(async (req, res) => {
  const product = await productService.getById(Number(req.params.id), req.user);
  res.status(200).json({ status: 'success', data: { product } });
});

const create = asyncHandler(async (req, res) => {
  const product = await productService.create(req.body, req.user);
  res.status(201).json({ status: 'success', data: { product } });
});

const update = asyncHandler(async (req, res) => {
  const product = await productService.update(Number(req.params.id), req.body, req.user);
  res.status(200).json({ status: 'success', data: { product } });
});

const adjustStock = asyncHandler(async (req, res) => {
  const product = await productService.adjustStock(
    Number(req.params.id),
    req.body.change,
    req.user
  );
  res.status(200).json({ status: 'success', data: { product } });
});

const remove = asyncHandler(async (req, res) => {
  await productService.remove(Number(req.params.id), req.user);
  res.status(204).send();
});



const stockHistory = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);
  const data = await productService.stockHistory(Number(req.params.id), req.user, { page, limit });
  res.status(200).json({ status: 'success', data });
});

module.exports = { list, getOne, create, update, adjustStock, remove, stockHistory };

