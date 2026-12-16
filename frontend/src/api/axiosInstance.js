import axios from 'axios';

// Axios instance for API calls. The JWT lives in an HttpOnly cookie, so
// there is no token to attach by hand — the browser sends the cookie
// automatically when withCredentials is true.
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  withCredentials: true,
});

let onUnauthorized = null;

export function setUnauthorizedHandler(handler) {
  onUnauthorized = handler;
}

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || '';
    // Only clear session on 401 from non-auth-check endpoints
    if (status === 401 && !url.includes('/auth/me') && !url.includes('/auth/login') && !url.includes('/auth/register')) {
      if (onUnauthorized) onUnauthorized();
    }
    return Promise.reject(error);
  }
);

export default api;
