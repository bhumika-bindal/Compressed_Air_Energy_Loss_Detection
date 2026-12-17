import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' }
});

// Attach JWT automatically
api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('cai_token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle auth errors
api.interceptors.response.use(
  res => res,
  err => {
    const status = err.response?.status;
    const authFormRequest = /\/auth\/(login|register)(?:\?|$)/.test(err.config?.url || '');
    if ((status === 401 || status === 403) && !authFormRequest) {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('cai_token');
        localStorage.removeItem('cai_user');
        window.location.href = '/login';
      }
    } else if (status !== 401 && status !== 403 && typeof window !== 'undefined') {
      const message = err.response?.data?.message || err.message || 'The API request failed.';
      window.dispatchEvent(new CustomEvent('copressai-api-error', { detail: { message, status } }));
    }
    return Promise.reject(err);
  }
);

export default api;

