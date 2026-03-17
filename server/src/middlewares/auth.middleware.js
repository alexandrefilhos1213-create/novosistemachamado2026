import { verifyAccessToken } from '../utils/jwt.js';

function extractBearerToken(req) {
  const header = String(req.headers.authorization || '');
  if (!header.toLowerCase().startsWith('bearer ')) {
    return null;
  }

  return header.slice(7).trim() || null;
}

export function attachAuth(req, _res, next) {
  const token = extractBearerToken(req);
  if (!token) {
    req.auth = null;
    return next();
  }

  try {
    const payload = verifyAccessToken(token);
    req.auth = {
      id: Number(payload.sub),
      role: String(payload.role || '').toLowerCase(),
      email: payload.email,
      name: payload.name
    };
  } catch {
    req.auth = null;
  }

  next();
}

export function requireRole(...roles) {
  return (req, res, next) => {
    const auth = req.auth;
    if (!auth) {
      return res.status(401).json({ ok: false, error: 'Nao autenticado' });
    }

    if (!roles.includes(auth.role)) {
      return res.status(403).json({ ok: false, error: 'Acesso negado' });
    }

    next();
  };
}
