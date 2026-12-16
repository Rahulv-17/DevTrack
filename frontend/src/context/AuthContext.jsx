// Auth state. The JWT itself is in an HttpOnly cookie (invisible to JS);
// this context only tracks the user profile returned by the API and
// restores the session on page load via GET /api/auth/me.
import { createContext, useContext, useEffect, useState } from 'react';
import api, { setUnauthorizedHandler } from '../api/axiosInstance';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setUnauthorizedHandler(() => setUser(null));
    return () => setUnauthorizedHandler(null);
  }, []);

  // Session restore: if the cookie is still valid, /me returns the user.
  useEffect(() => {
    async function restoreSession() {
      try {
        const { data } = await api.get('/auth/me');
        setUser(data);
      } catch {
        setUser(null);
      } finally {
        setLoading(false);
      }
    }
    restoreSession();
  }, []);

  async function login(email, password) {
    const { data } = await api.post('/auth/login', { email, password });
    setUser(data);
    return data;
  }

  async function register(name, email, password) {
    const { data } = await api.post('/auth/register', {
      name,
      email,
      password,
    });
    setUser(data);
    return data;
  }

  async function logout() {
    try {
      await api.post('/auth/logout');
    } finally {
      setUser(null);
    }
  }

  const value = { user, loading, login, register, logout };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
