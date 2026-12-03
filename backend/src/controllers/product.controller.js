const asyncHandler = require('../utils/asyncHandler');
const productService = require('../services/product.service');

const parsePaging = (query) => ({
  page: Math.max(parseInt(query.page, 10) || 1, 1),
  limit: Math.min(Math.max(parseInt(query.limit, 10) || 20, 1), 100),
});

// const list = asyncHandler(async (req, res) => {
//   const { page, limit } = parsePaging(req.query);
//   const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';

//   const data = await productService.list({ user: req.user, page, limit, search });
//   res.status(200).json({ status: 'success', data });
// });


const list = asyncHandler(async (req, res) => {
  const { page, limit } = parsePaging(req.query);
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
  const status = ['active', 'inactive'].includes(req.query.status) ? req.query.status : undefined;
  const mine = req.query.mine === 'true';

  const data = await productService.list({ user: req.user, page, limit, search, status, mine });
  res.status(200).json({ status: 'success', data });
});

const setActive = asyncHandler(async (req, res) => {
  const product = await productService.setActive(Number(req.params.id), req.body.isActive);
  res.status(200).json({ status: 'success', data: { product } });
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
  const data = await productService.stockHistory(
    Number(req.params.id),
    req.user,
    parsePaging(req.query)
  );
  res.status(200).json({ status: 'success', data });
});

const addImage = asyncHandler(async (req, res) => {
  const image = await productService.addImage(Number(req.params.id), req.file, req.user);
  res.status(201).json({ status: 'success', data: { image } });
});

const setPrimaryImage = asyncHandler(async (req, res) => {
  await productService.setPrimaryImage(
    Number(req.params.id),
    Number(req.params.imageId),
    req.user
  );
  res.status(204).send();
});

const removeImage = asyncHandler(async (req, res) => {
  await productService.removeImage(
    Number(req.params.id),
    Number(req.params.imageId),
    req.user
  );
  res.status(204).send();
});


module.exports = {
  list, getOne, create, update, adjustStock, remove, stockHistory,
  addImage, setPrimaryImage, removeImage, setActive,
};