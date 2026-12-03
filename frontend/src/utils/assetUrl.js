const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';

const SERVER_URL = API_URL.replace(/\/api\/?$/, '');

export const assetUrl = (path) => (path ? `${SERVER_URL}${path}` : null);

export const PLACEHOLDER = `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 60">
     <rect width="80" height="60" fill="#f1f5f9"/>
     <g fill="none" stroke="#cbd5e1" stroke-width="2" stroke-linejoin="round">
       <path d="M30 24l10-5 10 5v12l-10 5-10-5z"/>
       <path d="M30 24l10 5 10-5M40 29v12"/>
     </g>
   </svg>`
)}`;