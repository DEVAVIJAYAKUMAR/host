const API_BASE = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '');
const TOKEN_STORAGE_KEY = 'auth_portal_tokens';

export class ApiError extends Error {
  constructor(message, { status = 0, fieldErrors = {} } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

export function getStoredTokens() {
  try {
    const raw = localStorage.getItem(TOKEN_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setStoredTokens(tokens) {
  if (!tokens) {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    return;
  }
  localStorage.setItem(TOKEN_STORAGE_KEY, JSON.stringify(tokens));
}

function parseDrfError(data, fallbackMessage) {
  if (!data || typeof data !== 'object') {
    return { message: fallbackMessage, fieldErrors: {} };
  }

  const fieldErrors = {};
  let topMessage = '';

  for (const [key, value] of Object.entries(data)) {
    const text = Array.isArray(value) ? value.join(' ') : String(value);
    if (key === 'detail' || key === 'non_field_errors') {
      topMessage = topMessage ? `${topMessage} ${text}` : text;
    } else {
      fieldErrors[key] = text;
    }
  }

  if (!topMessage) {
    const firstFieldMessage = Object.values(fieldErrors)[0];
    topMessage = firstFieldMessage || fallbackMessage;
  }

  return { message: topMessage, fieldErrors };
}

let refreshPromise = null;

async function refreshAccessToken() {
  const tokens = getStoredTokens();
  if (!tokens?.refresh) {
    setStoredTokens(null);
    return null;
  }

  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const res = await fetch(`${API_BASE}/auth/token/refresh/`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refresh: tokens.refresh }),
        });
        if (!res.ok) {
          setStoredTokens(null);
          return null;
        }
        const data = await res.json();
        const updated = {
          access: data.access,
          refresh: data.refresh || tokens.refresh,
        };
        setStoredTokens(updated);
        return updated.access;
      } catch {
        setStoredTokens(null);
        return null;
      } finally {
        refreshPromise = null;
      }
    })();
  }

  return refreshPromise;
}

async function request(path, { method = 'GET', body, auth = false, retry = true } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  const tokens = getStoredTokens();

  if (auth && tokens?.access) {
    headers.Authorization = `Bearer ${tokens.access}`;
  }

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError('Unable to reach the server. Please verify the Django backend is running.');
  }

  if (response.status === 401 && auth && retry && tokens?.refresh) {
    const newAccess = await refreshAccessToken();
    if (newAccess) {
      return request(path, { method, body, auth, retry: false });
    }
  }

  let data = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    data = await response.json();
  }

  if (!response.ok) {
    const { message, fieldErrors } = parseDrfError(
      data,
      `Request failed with status ${response.status}.`,
    );
    throw new ApiError(message, { status: response.status, fieldErrors });
  }

  return data;
}

export async function signup(payload) {
  const data = await request('/auth/signup/', {
    method: 'POST',
    body: payload,
  });
  setStoredTokens(data.tokens);
  return data.user;
}

export async function login(payload) {
  const data = await request('/auth/login/', {
    method: 'POST',
    body: payload,
  });
  setStoredTokens(data.tokens);
  return data.user;
}

export async function logout() {
  const tokens = getStoredTokens();
  try {
    if (tokens?.access && tokens?.refresh) {
      await request('/auth/logout/', {
        method: 'POST',
        body: { refresh: tokens.refresh },
        auth: true,
        retry: false,
      });
    }
  } finally {
    setStoredTokens(null);
  }
}

export async function fetchMe() {
  const data = await request('/auth/me/', { auth: true });
  return data.user;
}

export async function fetchHealth() {
  return request('/auth/health/');
}
