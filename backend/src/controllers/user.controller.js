const asyncHandler = require('../utils/asyncHandler');
const userService = require('../services/user.service');
const { ROLES } = require('../validators/user.validator');

const list = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);
  const role = ROLES.includes(req.query.role) ? req.query.role : undefined;

  const data = await userService.list({ role, page, limit });
  res.status(200).json({ status: 'success', data });
});

const create = asyncHandler(async (req, res) => {
  const user = await userService.create(req.body);
  res.status(201).json({ status: 'success', data: { user } });
});

const updateRole = asyncHandler(async (req, res) => {
  const user = await userService.updateRole(Number(req.params.id), req.body.role, req.user);
  res.status(200).json({ status: 'success', data: { user } });
});

module.exports = { list, create, updateRole };
