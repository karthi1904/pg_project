import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api } from '../services/api';
import { getSocket, disconnectSocket } from '../services/socket';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('voltgo_token'));
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('voltgo_token')));

  const persistAuth = useCallback((nextToken, nextUser) => {
    setToken(nextToken);
    setUser(nextUser);
    if (nextToken) {
      localStorage.setItem('voltgo_token', nextToken);
      getSocket(nextToken);
    } else {
      localStorage.removeItem('voltgo_token');
      disconnectSocket();
    }
  }, []);

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    api
      .me()
      .then((res) => {
        if (!cancelled) {
          setUser(res.user);
          getSocket(token);
        }
      })
      .catch(() => {
        if (!cancelled) {
          persistAuth(null, null);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [token, persistAuth]);

  const login = async (email, password) => {
    const res = await api.login({ email, password });
    persistAuth(res.token, res.user);
    return res.user;
  };

  const signup = async (payload) => {
    const res = await api.signup(payload);
    persistAuth(res.token, res.user);
    return res.user;
  };

  const logout = () => {
    persistAuth(null, null);
  };

  const updateElectricianLocal = (patch) => {
    setUser((prev) => {
      if (!prev || !prev.electrician) return prev;
      return {
        ...prev,
        electrician: { ...prev.electrician, ...patch },
      };
    });
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(user),
        login,
        signup,
        logout,
        updateElectricianLocal,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
