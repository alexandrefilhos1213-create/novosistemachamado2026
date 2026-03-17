import { Router } from 'express';
import { loginController } from '../controllers/auth.controller.js';
import { asyncHandler } from '../utils/async-handler.js';

const router = Router();

router.post('/login', asyncHandler(loginController));

export default router;
