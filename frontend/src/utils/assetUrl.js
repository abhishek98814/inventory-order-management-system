const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';

const SERVER_URL = API_URL.replace(/\/api\/?$/, '');

export const assetUrl = (path) => (path ? `${SERVER_URL}${path}` : null);

export const PLACEHOLDER =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300">
      <rect width="400" height="300" fill="#f1f5f9"/>
      <text x="50%" y="50%" fill="#94a3b8" font-family="sans-serif" font-size="18"
            text-anchor="middle" dominant-baseline="middle">No image</text>
    </svg>`
  );