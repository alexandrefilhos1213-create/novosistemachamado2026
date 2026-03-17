export function getAuth(req) {
  const id = Number(req.headers['x-user-id'] || 0);
  const role = String(req.headers['x-user-role'] || '').toLowerCase();
  return { id, role };
}

export function attachAuth(req, _res, next) {
  req.auth = getAuth(req);
  next();
}

export function requireRole(...roles) {
  return (req, res, next) => {
    const auth = req.auth || getAuth(req);
    if (!roles.includes(auth.role)) {
      return res.status(403).json({ ok: false, error: 'Acesso negado' });
    }

    req.auth = auth;
    next();
  };
}
