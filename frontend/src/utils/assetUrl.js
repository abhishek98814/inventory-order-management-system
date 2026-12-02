const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';

const SERVER_URL = API_URL.replace(/\/api\/?$/, '');

export const assetUrl = (path) => (path ? `${SERVER_URL}${path}` : null);