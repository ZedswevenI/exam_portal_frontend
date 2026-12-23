import React, { createContext, useContext, useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import {
  apiFetch,
  getToken,
  setToken,
  clearToken,
  getPortalScope,
  getStoredUser,
  setStoredUser,
  PortalScope
} from './api';

export interface User {
  _id: string;
  name: string;
  email: string;
  mobile?: string;
  role: 'super_admin' | 'admin' | 'student';
  schoolId?: string;
  rollNo?: string;
  classLevel?: string;
  preparingFor?: string[];
  examYear?: number;
  batchName?: string;
  schoolName?: string;
  schoolBranding?: {
    schoolCode?: string;
    schoolName?: string;
    displayName?: string;
    tagline?: string;
    logoUrl?: string;
  };
  approvalStatus?: string;
  adminRole?: string;
  allowedMenus?: string[];
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  loginUser: (token: string, user: User) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  loginUser: () => {},
  logout: () => {}
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const scope: PortalScope = getPortalScope(location.pathname);

  const [user, setUser] = useState<User | null>(() => getStoredUser(scope));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = getToken(scope);
    const cached = getStoredUser(scope);
    setUser(cached);

    if (!token) {
      setLoading(false);
      return;
    }

    setLoading(true);
    apiFetch<{ user: User }>('/auth/me')
      .then((res) => {
        setUser(res.user);
        setStoredUser(res.user, scope);
      })
      .catch(() => {
        clearToken(scope);
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, [scope]);

  const loginUser = (token: string, u: User) => {
    const targetScope: PortalScope = u.role === 'student' ? 'student' : 'admin';
    setToken(token, targetScope);
    setStoredUser(u, targetScope);
    setUser(u);
  };

  const logout = () => {
    clearToken(scope);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, loginUser, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
