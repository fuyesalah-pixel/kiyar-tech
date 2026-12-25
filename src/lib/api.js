const BASE = import.meta.env.VITE_API_BASE || '';

function getToken() { return localStorage.getItem('kt_admin_token') || ''; }
export function setToken(t) { if (t) localStorage.setItem('kt_admin_token', t); else localStorage.removeItem('kt_admin_token'); }
export function hasToken() { return !!getToken(); }

async function req(path, opts = {}) {
  const headers = { 'Content-Type': 'application/json', ...(opts.headers || {}) };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(BASE + path, { ...opts, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

export const api = {
  login: (password) => req('/api/auth/login', { method: 'POST', body: JSON.stringify({ password }) }),
  me: () => req('/api/auth/me'),
  getProjects: () => req('/api/projects'),
  getProject: (id) => req('/api/projects/' + encodeURIComponent(id)),
  adminProjects: () => req('/api/admin/projects'),
  createProject: (p) => req('/api/projects', { method: 'POST', body: JSON.stringify(p) }),
  updateProject: (id, p) => req('/api/projects/' + encodeURIComponent(id), { method: 'PUT', body: JSON.stringify(p) }),
  deleteProject: (id) => req('/api/projects/' + encodeURIComponent(id), { method: 'DELETE' }),
  getRequests: () => req('/api/requests'),
  updateRequest: (id, p) => req('/api/requests/' + encodeURIComponent(id), { method: 'PATCH', body: JSON.stringify(p) }),
  deleteRequest: (id) => req('/api/requests/' + encodeURIComponent(id), { method: 'DELETE' }),
  stats: () => req('/api/stats'),
};
