import { Router } from 'express';
import { getMetricsController } from '../controllers/metrics.controller.js';
import { requireRole } from '../middlewares/auth.middleware.js';
import { asyncHandler } from '../utils/async-handler.js';

const router = Router();

router.get('/metrics', requireRole('admin'), asyncHandler(getMetricsController));

export default router;
