import { Router } from 'express';
import {
  chatIaController,
  completeTicketController,
  createMessageController,
  createTicketController,
  getTicketController,
  listMessagesController,
  listTicketsController,
  listUserTicketsController,
  requestHelpController,
  updateTicketStatusController
} from '../controllers/tickets.controller.js';
import { requireRole } from '../middlewares/auth.middleware.js';
import { asyncHandler } from '../utils/async-handler.js';

const router = Router();

router.post('/tickets', requireRole('user'), asyncHandler(createTicketController));
router.get('/tickets', requireRole('tech', 'admin'), asyncHandler(listTicketsController));
router.get('/user/tickets', requireRole('user'), asyncHandler(listUserTicketsController));
router.get('/tickets/:id', requireRole('tech', 'user', 'admin'), asyncHandler(getTicketController));
router.patch('/tickets/:id/complete', requireRole('user', 'tech', 'admin'), asyncHandler(completeTicketController));
router.patch('/tickets/:id/help', requireRole('user'), asyncHandler(requestHelpController));
router.get('/tickets/:id/messages', requireRole('tech', 'user', 'admin'), asyncHandler(listMessagesController));
router.post('/tickets/:id/messages', requireRole('tech', 'user', 'admin'), asyncHandler(createMessageController));
router.post('/tickets/:id/chat-ia', requireRole('user', 'tech', 'admin'), asyncHandler(chatIaController));
router.patch('/tickets/:id/status', requireRole('user', 'tech', 'admin'), asyncHandler(updateTicketStatusController));

export default router;
