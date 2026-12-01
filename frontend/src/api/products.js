import api from './axios';

// Existing: used by the customer Products page
export const getProducts = (params) =>
  api.get('/products', { params }).then((res) => res.data.data);

// Wholesaler / admin
export const productService = {
  list: ({ page = 1, limit = 10, search = '' } = {}) =>
    getProducts({ page, limit, search }), // { products, pagination }

  create: (payload) =>
    api.post('/products', payload).then((res) => res.data.data.product),

  update: (id, payload) =>
    api.put(`/products/${id}`, payload).then((res) => res.data.data.product),

  adjustStock: (id, change) =>
    api.patch(`/products/${id}/stock`, { change }).then((res) => res.data.data.product),

  remove: (id) => api.delete(`/products/${id}`),

  stockHistory: (id, { page = 1, limit = 10 } = {}) =>
    api
      .get(`/products/${id}/stock-history`, { params: { page, limit } })
      .then((res) => res.data.data), // { movements, pagination }
};

export const getErrorMessage = (err, fallback = 'Something went wrong') =>
  err?.response?.data?.message || err?.message || fallback;