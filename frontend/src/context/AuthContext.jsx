import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import * as authApi from '../api/auth';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [dbStatus, setDbStatus] = useState({ state: 'checking', database: null });

  const checkHealth = useCallback(async () => {
    try {
      const data = await authApi.fetchHealth();
      setDbStatus({ state: 'online', database: data.database });
    } catch {
      setDbStatus({ state: 'offline', database: null });
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function bootstrap() {
      await checkHealth();
      const tokens = authApi.getStoredTokens();
      if (!tokens?.access) {
        if (active) setLoading(false);
        return;
      }

      try {
        const currentUser = await authApi.fetchMe();
        if (active) setUser(currentUser);
      } catch {
        authApi.setStoredTokens(null);
        if (active) setUser(null);
      } finally {
        if (active) setLoading(false);
      }
    }

    bootstrap();
    return () => {
      active = false;
    };
  }, [checkHealth]);

  const login = useCallback(async (credentials) => {
    const signedInUser = await authApi.login(credentials);
    setUser(signedInUser);
    return signedInUser;
  }, []);

  const signup = useCallback(async (details) => {
    const createdUser = await authApi.signup(details);
    setUser(createdUser);
    return createdUser;
  }, []);

  const logout = useCallback(async () => {
    await authApi.logout();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        dbStatus,
        login,
        signup,
        logout,
        refreshHealth: checkHealth,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
