import api from './axios';

const unwrap = (res) => res.data.data;

/* ---------- Named exports (used by hooks/useProducts.js) ---------- */

// Customer + staff list: { products, pagination }
export const getProducts = (params) =>
  api.get('/products', { params }).then(unwrap);

export const createProduct = (payload) =>
  api.post('/products', payload).then((res) => unwrap(res).product);

export const updateProduct = (id, payload) =>
  api.put(`/products/${id}`, payload).then((res) => unwrap(res).product);

export const adjustStock = (id, change) =>
  api.patch(`/products/${id}/stock`, { change }).then((res) => unwrap(res).product);

// Soft delete (sets is_active = false)
export const deleteProduct = (id) => api.delete(`/products/${id}`);

// Admin only: hide or restore any product
export const setProductActive = (id, isActive) =>
  api.patch(`/admin/products/${id}/active`, { isActive }).then((res) => unwrap(res).product);

// { movements, pagination }
export const getStockHistory = (id, { page = 1, limit = 10 } = {}) =>
  api.get(`/products/${id}/stock-history`, { params: { page, limit } }).then(unwrap);

/* ---------- Compatibility: wholesaler components that use productService ---------- */

export const productService = {
  list: ({ page = 1, limit = 10, search = '' } = {}) => getProducts({ page, limit, search }),
  create: createProduct,
  update: updateProduct,
  adjustStock,
  remove: deleteProduct,
  stockHistory: getStockHistory,
};

export const getErrorMessage = (err, fallback = 'Something went wrong') =>
  err?.response?.data?.message || err?.message || fallback;