import api from './axios';

// Only ids and quantities are sent. The server looks up prices itself.
export const placeOrder = (items) =>
  api.post('/orders', { items }).then((res) => res.data.data.order);