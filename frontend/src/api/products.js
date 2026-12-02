import api from './axios';

export { getErrorMessage } from './axios';

const unwrap = (res) => res.data.data;

export const getProducts = (params) => api.get('/products', { params }).then(unwrap);


export const getProduct = (id) => api.get(`/products/${id}`).then((res) => unwrap(res).product);

export const createProduct = (body) =>
  api.post('/products', body).then((res) => unwrap(res).product);

export const updateProduct = (id, body) =>
  api.put(`/products/${id}`, body).then((res) => unwrap(res).product);

export const deleteProduct = (id) => api.delete(`/products/${id}`);

export const adjustStock = (id, change) =>
  api.patch(`/products/${id}/stock`, { change }).then((res) => unwrap(res).product);

export const getStockHistory = (id, params) =>
  api.get(`/products/${id}/stock-history`, { params }).then(unwrap);

export const uploadProductImage = (id, file) => {
  const form = new FormData();
  form.append('image', file); 
  return api.post(`/products/${id}/images`, form).then((res) => unwrap(res).image);
};

export const setPrimaryImage = (id, imageId) =>
  api.patch(`/products/${id}/images/${imageId}/primary`);

export const deleteProductImage = (id, imageId) =>
  api.delete(`/products/${id}/images/${imageId}`);

export const productService = {
  list: getProducts,
  get: getProduct,
  create: createProduct,
  update: updateProduct,
  remove: deleteProduct,
  adjustStock,
  stockHistory: getStockHistory,
  addImage: uploadProductImage,
  setPrimaryImage,
  removeImage: deleteProductImage,
};