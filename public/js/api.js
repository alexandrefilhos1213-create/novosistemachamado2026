import { authHeaders } from './shared.js';

const API_BASE = 'http://localhost:3000';

async function parseApiResponse(response) {
  const json = await response.json().catch(() => null);
  const ok =
    typeof json?.ok === 'boolean'
      ? json.ok
      : typeof json?.success === 'boolean'
        ? json.success
        : response.ok;

  return {
    ok,
    data: json?.data ?? json,
    message: json?.message ?? json?.msg,
    errors: json?.errors,
    raw: json
  };
}

async function request(method, path, body, withJson = true) {
  const url = path.startsWith('http') ? path : `${API_BASE}${path}`;

  try {
    const response = await fetch(url, {
      method,
      headers: authHeaders(withJson),
      body: body ? JSON.stringify(body) : null
    });

    const parsed = await parseApiResponse(response);
    return {
      ok: parsed.ok,
      data: parsed.data,
      message: parsed.message,
      status: response.status,
      error: parsed.ok ? null : (parsed.message || 'Erro na requisicao')
    };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

export const API = {
  async login(email, password) {
    return request('POST', '/api/login', { email, senha: password }, true);
  },
  async get(path) {
    return request('GET', path, null, false);
  },
  async post(path, body) {
    return request('POST', path, body, true);
  },
  async put(path, body) {
    return request('PUT', path, body, true);
  },
  async patch(path, body) {
    return request('PATCH', path, body, true);
  }
};
