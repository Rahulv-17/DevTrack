import axios from 'axios';

// Axios instance for API calls. The JWT lives in an HttpOnly cookie, so
// there is no token to attach by hand — the browser sends the cookie
// automatically when withCredentials is true.
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  withCredentials: true,
});

export default api;
