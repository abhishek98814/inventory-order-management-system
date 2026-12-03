import api from './axios';

const unwrap = (res) => res.data.data;


const IMAGE_FIELD = 'image';

export const getProducts = (params) =>
  api.get('/products', { params }).then(unwrap);

export const createProduct = (payload) =>
  api.post('/products', payload).then((res) => unwrap(res).product);

export const updateProduct = (id, payload) =>
  api.put(`/products/${id}`, payload).then((res) => unwrap(res).product);

export const adjustStock = (id, change) =>
  api.patch(`/products/${id}/stock`, { change }).then((res) => unwrap(res).product);

export const deleteProduct = (id) => api.delete(`/products/${id}`);

export const setProductActive = (id, isActive) =>
  api.patch(`/admin/products/${id}/active`, { isActive }).then((res) => unwrap(res).product);

export const getStockHistory = (id, { page = 1, limit = 10 } = {}) =>
  api.get(`/products/${id}/stock-history`, { params: { page, limit } }).then(unwrap);


export const getProduct = (id) =>
  api.get(`/products/${id}`).then((res) => unwrap(res).product);

export const addProductImage = (id, file) => {
  const formData = new FormData();
  formData.append(IMAGE_FIELD, file);
  return api.post(`/products/${id}/images`, formData).then(unwrap);
};

export const removeProductImage = (id, imageId) =>
  api.delete(`/products/${id}/images/${imageId}`);

export const setPrimaryProductImage = (id, imageId) =>
  api.patch(`/products/${id}/images/${imageId}/primary`);


export const productService = {
  list: ({ page = 1, limit = 10, search = '' } = {}) => getProducts({ page, limit, search }),
  get: getProduct,
  create: createProduct,
  update: updateProduct,
  adjustStock,
  remove: deleteProduct,
  stockHistory: getStockHistory,
  addImage: addProductImage,
  removeImage: removeProductImage,
  setPrimaryImage: setPrimaryProductImage,
};

export const getErrorMessage = (err, fallback = 'Something went wrong') =>
  err?.response?.data?.message || err?.message || fallback;