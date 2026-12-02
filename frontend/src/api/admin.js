import api from './axios';

export const getAdminStats = () => api.get('/admin/stats').then((res) => res.data.data);