const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');
const cartService = require('../services/cart.service');

const parseProductId = (value) => {
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1) throw new AppError('Invalid product id', 400);
  return id;
};

const send = (res, data, status = 200) => res.status(status).json({ status: 'success', data });

const get = asyncHandler(async (req, res) => {
  send(res, await cartService.getCart(req.user.id));
});

const add = asyncHandler(async (req, res) => {
  const productId = parseProductId(req.body.productId);
  const quantity = req.body.quantity === undefined ? 1 : Number(req.body.quantity);
  send(res, await cartService.addItem(req.user.id, productId, quantity));
});

const setQuantity = asyncHandler(async (req, res) => {
  const productId = parseProductId(req.params.productId);
  send(res, await cartService.setQuantity(req.user.id, productId, Number(req.body.quantity)));
});

const remove = asyncHandler(async (req, res) => {
  const productId = parseProductId(req.params.productId);
  send(res, await cartService.removeItem(req.user.id, productId));
});

const clear = asyncHandler(async (req, res) => {
  send(res, await cartService.clear(req.user.id));
});

module.exports = { get, add, setQuantity, remove, clear };