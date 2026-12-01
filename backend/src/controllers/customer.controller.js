const asyncHandler = require('../utils/asyncHandler');
const customerService = require('../services/customer.service');

const list = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';

  const data = await customerService.list({ search, page, limit });
  res.status(200).json({ status: 'success', data });
});

const getOne = asyncHandler(async (req, res) => {
  const customer = await customerService.getById(Number(req.params.id));
  res.status(200).json({ status: 'success', data: { customer } });
});

module.exports = { list, getOne };
