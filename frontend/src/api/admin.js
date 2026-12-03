import api from './axios';

const unwrap = (res) => res.data.data;

export const getAdminStats = () => api.get('/admin/stats').then(unwrap);

export const getAdminUsers = (params) =>
  api.get('/admin/users', { params }).then(unwrap);

export const createAdminUser = (payload) =>
  api.post('/admin/users', payload).then((res) => unwrap(res).user);

export const updateUserRole = (id, role) =>
  api.patch(`/admin/users/${id}/role`, { role }).then((res) => unwrap(res).user);

export const updateUserStatus = (id, status) =>
  api.patch(`/admin/users/${id}/status`, { status }).then((res) => unwrap(res).user);

export const getAdminProducts = (params) =>
  api.get('/admin/products', { params }).then(unwrap);