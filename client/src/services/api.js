const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1';

let accessToken = null;
let refreshPromise = null;

export function setAccessToken(token) {
  accessToken = token;
}

export function getAccessToken() {
  return accessToken;
}

async function refreshSession() {
  if (!refreshPromise) {
    refreshPromise = fetch(`${API_BASE}/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
    })
      .then(async (res) => {
        if (!res.ok) {
          setAccessToken(null);
          return null;
        }
        const json = await res.json();
        const nextToken = json?.data?.accessToken || null;
        setAccessToken(nextToken);
        return json?.data || null;
      })
      .catch(() => {
        setAccessToken(null);
        return null;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

export async function apiRequest(path, options = {}, allowRetry = true) {
  const headers = {
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
    ...(options.headers || {}),
  };

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
    credentials: 'include',
  });

  if (response.status === 401 && allowRetry && !path.startsWith('/auth/')) {
    const refreshed = await refreshSession();
    if (refreshed?.accessToken) {
      return apiRequest(path, options, false);
    }
  }

  if (response.status === 204) {
    return null;
  }

  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    if (!response.ok) {
      throw new Error('Request failed');
    }
    return response;
  }

  const payload = await response.json();
  if (!response.ok) {
    const error = new Error(payload?.error?.message || 'Something went wrong');
    error.code = payload?.error?.code;
    error.status = response.status;
    error.details = payload?.error?.details || null;
    throw error;
  }

  return payload;
}

export const api = {
  refreshSession,
  register: (body) =>
    apiRequest('/auth/register', { method: 'POST', body: JSON.stringify(body) }, false),
  login: (body) =>
    apiRequest('/auth/login', { method: 'POST', body: JSON.stringify(body) }, false),
  logout: () => apiRequest('/auth/logout', { method: 'POST' }, false),
  getMe: () => apiRequest('/auth/me'),
  updatePreferences: (body) =>
    apiRequest('/auth/preferences', { method: 'PATCH', body: JSON.stringify(body) }),
  getDashboardSummary: () => apiRequest('/dashboard/summary'),
  listSubscriptions: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '' && v !== 'all') qs.set(k, String(v));
    });
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return apiRequest(`/subscriptions${suffix}`);
  },
  createSubscription: (body) =>
    apiRequest('/subscriptions', { method: 'POST', body: JSON.stringify(body) }),
  updateSubscription: (id, body) =>
    apiRequest(`/subscriptions/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  deleteSubscription: (id) =>
    apiRequest(`/subscriptions/${id}`, { method: 'DELETE' }),
  renewSubscription: (id) =>
    apiRequest(`/subscriptions/${id}/renew`, { method: 'POST' }),
  getSubscriptionHistory: (id) => apiRequest(`/subscriptions/${id}/history`),
  exportCsv: async () => {
    const res = await apiRequest('/subscriptions/export/csv', { method: 'GET' });
    return res.blob();
  },
};
