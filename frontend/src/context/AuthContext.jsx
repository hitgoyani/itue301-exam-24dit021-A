import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { setUnauthorizedHandler } from '../utils/api';

const STORAGE_KEY = 'medislot_auth';

function readStoredAuth() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { user: null, token: null };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.token !== 'string' || !parsed.user) {
      return { user: null, token: null };
    }
    return {
      user: {
        _id: parsed.user._id,
        name: parsed.user.name,
        email: parsed.user.email,
        phone: parsed.user.phone,
        role: parsed.user.role,
      },
      token: parsed.token,
    };
  } catch {
    return { user: null, token: null };
  }
}

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(() => readStoredAuth());

  const login = useCallback((userData, authToken) => {
    const safeUser = {
      _id: userData._id,
      name: userData.name,
      email: userData.email,
      phone: userData.phone,
      role: userData.role,
    };
    const next = { user: safeUser, token: authToken };
    setAuth(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  const logout = useCallback(() => {
    setAuth({ user: null, token: null });
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(logout);
    return () => setUnauthorizedHandler(null);
  }, [logout]);

  const value = {
    user: auth.user,
    token: auth.token,
    role: auth.user?.role || null,
    login,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
