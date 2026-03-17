export function notFoundHandler(req, res) {
  res.status(404).json({ ok: false, error: 'Rota da API nao encontrada' });
}

export function errorHandler(err, _req, res, _next) {
  const statusCode = err.statusCode || 500;
  const payload = {
    ok: false,
    error: err.message || 'Erro interno no servidor'
  };

  if (err.details) {
    payload.detalhes = err.details;
  }

  if (statusCode >= 500) {
    console.error(err);
  }

  res.status(statusCode).json(payload);
}
