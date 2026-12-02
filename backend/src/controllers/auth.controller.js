const asyncHandler = require('../utils/asyncHandler');
const authService = require('../services/auth.service');

const register = asyncHandler(async (req, res) => {
  const result = await authService.register(req.body);
  res.status(201).json({ status: 'success', data: result });
});

const login = asyncHandler(async (req, res) => {
  const result = await authService.login(req.body);
  res.status(200).json({ status: 'success', data: result });
});

const me = asyncHandler(async (req, res) => {
  const user = await authService.getProfile(req.user.id);
  res.status(200).json({ status: 'success', data: { user } });
});

const uploadAvatar = asyncHandler(async (req, res) => {
  const user = await authService.setAvatar(req.user.id, req.file);
  res.status(200).json({ status: 'success', data: { user } });
});

module.exports = { register, login, me, uploadAvatar };