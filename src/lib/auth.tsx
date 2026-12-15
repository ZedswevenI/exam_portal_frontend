import React, { createContext, useContext, useState, useEffect } from 'react';
import { apiFetch, getToken, setToken, clearToken } from './api';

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
  const [user, setUser] = useState<User | null>(() => {
    try {
      const cached = localStorage.getItem('exam_portal_user');
      return cached ? JSON.parse(cached) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      setLoading(false);
      return;
    }
    apiFetch<{ user: User }>('/auth/me')
      .then((res) => {
        setUser(res.user);
        localStorage.setItem('exam_portal_user', JSON.stringify(res.user));
      })
      .catch(() => {
        clearToken();
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const loginUser = (token: string, u: User) => {
    setToken(token);
    localStorage.setItem('exam_portal_user', JSON.stringify(u));
    setUser(u);
  };

  const logout = () => {
    clearToken();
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
