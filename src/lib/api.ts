const API_BASE = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '');

export type PortalScope = 'student' | 'admin';

export function getPortalScope(pathname = typeof window !== 'undefined' ? window.location.pathname : '/'): PortalScope {
  if (pathname.startsWith('/admin') || pathname.startsWith('/super-admin')) {
    return 'admin';
  }
  return 'student';
}

function tokenKey(scope: PortalScope) {
  return scope === 'admin' ? 'exam_portal_admin_token' : 'exam_portal_student_token';
}

function userKey(scope: PortalScope) {
  return scope === 'admin' ? 'exam_portal_admin_user' : 'exam_portal_student_user';
}

export function getToken(scope: PortalScope = getPortalScope()): string | null {
  return localStorage.getItem(tokenKey(scope));
}

export function setToken(token: string, scope: PortalScope = getPortalScope()) {
  localStorage.setItem(tokenKey(scope), token);
}

export function getStoredUser(scope: PortalScope = getPortalScope()): any | null {
  try {
    const raw = localStorage.getItem(userKey(scope));
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setStoredUser(user: any, scope: PortalScope = getPortalScope()) {
  localStorage.setItem(userKey(scope), JSON.stringify(user));
}

export function clearToken(scope: PortalScope = getPortalScope()) {
  localStorage.removeItem(tokenKey(scope));
  localStorage.removeItem(userKey(scope));
}

export async function apiFetch<T = any>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {})
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err: any = new Error(data.message || `Request failed (${res.status})`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data as T;
}
