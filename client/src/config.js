// Single source of truth for the backend URL.
// In production, set VITE_API_URL in client/.env to your real domain
// (e.g. https://api.yourdomain.com/api). Falls back to local dev.
export const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
