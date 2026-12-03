const asyncHandler = require('../utils/asyncHandler');
const orderService = require('../services/order.service');

const VALID_STATUSES = ['pending', 'confirmed', 'shipped', 'cancelled'];

const parsePaging = (query) => ({
  page: Math.max(parseInt(query.page, 10) || 1, 1),
  limit: Math.min(Math.max(parseInt(query.limit, 10) || 20, 1), 100),
});

const parseStatus = (query) =>
  VALID_STATUSES.includes(query.status) ? query.status : undefined;

const place = asyncHandler(async (req, res) => {
  const order = await orderService.placeOrder(req.user.id, req.body.items);
  res.status(201).json({ status: 'success', data: { order } });
});

const listMine = asyncHandler(async (req, res) => {
  const data = await orderService.list({
    customerId: req.user.id,
    status: parseStatus(req.query),
    ...parsePaging(req.query),
  });
  res.status(200).json({ status: 'success', data });
});

// const listAll = asyncHandler(async (req, res) => {
//   const data = await orderService.list({
//     status: parseStatus(req.query),
//     ...parsePaging(req.query),
//   });
//   res.status(200).json({ status: 'success', data });
// });


const listAll = asyncHandler(async (req, res) => {
  const data = await orderService.list({
    wholesalerId: req.user.role === 'wholesaler' ? req.user.id : undefined,
    status: parseStatus(req.query),
    ...parsePaging(req.query),
  });
  res.status(200).json({ status: 'success', data });
});



const getOne = asyncHandler(async (req, res) => {
  const order = await orderService.getById(Number(req.params.id), req.user);
  res.status(200).json({ status: 'success', data: { order } });
});

const cancel = asyncHandler(async (req, res) => {
  const order = await orderService.cancel(Number(req.params.id), req.user);
  res.status(200).json({ status: 'success', data: { order } });
});

// const updateStatus = asyncHandler(async (req, res) => {
//   const order = await orderService.updateStatus(Number(req.params.id), req.body.status);
//   res.status(200).json({ status: 'success', data: { order } });
// });


const updateStatus = asyncHandler(async (req, res) => {
  const order = await orderService.updateStatus(Number(req.params.id), req.body.status, req.user);
  res.status(200).json({ status: 'success', data: { order } });
});





module.exports = { place, listMine, listAll, getOne, cancel, updateStatus };