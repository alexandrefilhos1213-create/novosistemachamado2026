import { query } from '../config/db.js';

export async function getMetricsSummary() {
  return Promise.all([
    query('SELECT COUNT(*)::int AS total FROM tickets'),
    query("SELECT COUNT(*)::int AS total FROM tickets WHERE status IN ('aberto', 'aguardando_tecnico')"),
    query("SELECT COUNT(*)::int AS total FROM tickets WHERE status = 'concluido'"),
    query(
      `
        SELECT user_name AS nome_usuario, COUNT(*)::int AS total
        FROM tickets
        GROUP BY user_name
        ORDER BY total DESC
      `
    ),
    query(
      `
        SELECT severity AS gravidade, COUNT(*)::int AS total
        FROM tickets
        GROUP BY severity
      `
    )
  ]);
}
