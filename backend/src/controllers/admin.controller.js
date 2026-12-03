const asyncHandler = require('../utils/asyncHandler');
const adminService = require('../services/admin.service');

const pageParams = (req) => ({
  page: Math.max(parseInt(req.query.page, 10) || 1, 1),
  limit: Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100),
  search: typeof req.query.search === 'string' ? req.query.search.trim() : '',
});

const str = (v) => (typeof v === 'string' ? v : '');

const stats = asyncHandler(async (req, res) => {
  const data = await adminService.getStats();
  res.status(200).json({ status: 'success', data });
});

const listUsers = asyncHandler(async (req, res) => {
  const data = await adminService.listUsers({
    ...pageParams(req),
    role: str(req.query.role),
    status: str(req.query.status),
  });
  res.status(200).json({ status: 'success', data });
});

const createUser = asyncHandler(async (req, res) => {
  const user = await adminService.createUser(req.body);
  res.status(201).json({ status: 'success', data: { user } });
});

const updateRole = asyncHandler(async (req, res) => {
  const user = await adminService.updateRole(Number(req.params.id), req.body.role, req.user);
  res.status(200).json({ status: 'success', data: { user } });
});

const updateStatus = asyncHandler(async (req, res) => {
  const user = await adminService.updateStatus(Number(req.params.id), req.body.status, req.user);
  res.status(200).json({ status: 'success', data: { user } });
});

const listProducts = asyncHandler(async (req, res) => {
  const data = await adminService.listProducts({
    ...pageParams(req),
    status: str(req.query.status),
  });
  res.status(200).json({ status: 'success', data });
});

const setProductActive = asyncHandler(async (req, res) => {
  const product = await adminService.setProductActive(Number(req.params.id), req.body.isActive);
  res.status(200).json({ status: 'success', data: { product } });
});

module.exports = {
  stats,
  listUsers,
  createUser,
  updateRole,
  updateStatus,
  listProducts,
  setProductActive,
};