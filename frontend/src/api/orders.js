import api from './axios';

const unwrap = (res) => res.data.data;

export const placeOrder = (items) =>
  api.post('/orders', { items }).then((res) => unwrap(res).order);

export const getMyOrders = (params) => api.get('/orders/my', { params }).then(unwrap);

export const getOrders = (params) => api.get('/orders', { params }).then(unwrap);

export const getOrder = (id) => api.get(`/orders/${id}`).then((res) => unwrap(res).order);

export const cancelOrder = (id) =>
  api.patch(`/orders/${id}/cancel`).then((res) => unwrap(res).order);

export const updateOrderStatus = (id, status) =>
  api.patch(`/orders/${id}/status`, { status }).then((res) => unwrap(res).order);