import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { setUnauthorizedHandler } from '../utils/api';

const STORAGE_KEY = 'medislot_auth';

function parseJwtExpiryMs(token) {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const decoded = JSON.parse(atob(padded));
    return typeof decoded.exp === 'number' ? decoded.exp * 1000 : null;
  } catch {
    return null;
  }
}

export function isJwtExpired(token) {
  if (!token || typeof token !== 'string') return true;
  const expMs = parseJwtExpiryMs(token);
  if (expMs === null) return false;
  return expMs <= Date.now();
}

function readStoredAuth() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { user: null, token: null };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.token !== 'string' || !parsed.user) {
      return { user: null, token: null };
    }
    if (isJwtExpired(parsed.token)) {
      localStorage.removeItem(STORAGE_KEY);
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
  const tokenRef = useRef(auth.token);
  tokenRef.current = auth.token;

  const login = useCallback((userData, authToken) => {
    const safeUser = {
      _id: userData._id,
      name: userData.name,
      email: userData.email,
      phone: userData.phone,
      role: userData.role,
    };
    const next = { user: safeUser, token: authToken };
    tokenRef.current = authToken;
    setAuth(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  const logout = useCallback(() => {
    tokenRef.current = null;
    setAuth({ user: null, token: null });
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(logout, () => tokenRef.current);
    return () => setUnauthorizedHandler(null, null);
  }, [logout]);

  useEffect(() => {
    if (!auth.token) return undefined;
    const expMs = parseJwtExpiryMs(auth.token);
    if (expMs === null) return undefined;
    const remaining = expMs - Date.now();
    if (remaining <= 0) {
      logout();
      return undefined;
    }
    const timer = setTimeout(logout, Math.min(remaining, 2147483647));
    return () => clearTimeout(timer);
  }, [auth.token, logout]);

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
