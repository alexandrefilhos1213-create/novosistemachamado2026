import { getMetricsSummary } from '../repositories/metrics.repository.js';

export async function getMetrics() {
  const [totalRes, abertosRes, concluidosRes, usuariosRes, gravidadesRes] = await getMetricsSummary();

  return {
    total: totalRes.rows[0].total,
    abertos: abertosRes.rows[0].total,
    concluidos: concluidosRes.rows[0].total,
    resolvidosPelaIA: 0,
    usuarios: usuariosRes.rows,
    gravidades: gravidadesRes.rows
  };
}
