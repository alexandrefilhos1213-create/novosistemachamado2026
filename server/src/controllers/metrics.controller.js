import { getMetrics } from '../services/metrics.service.js';
import { sendSuccess } from '../utils/response.js';

export async function getMetricsController(_req, res) {
  const data = await getMetrics();
  return sendSuccess(res, { data });
}
