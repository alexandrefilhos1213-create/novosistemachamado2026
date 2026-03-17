import {
  changeTicketStatus,
  chatWithIA,
  createNewTicket,
  getTicketDetails,
  getTicketMessages,
  listTickets,
  listTicketsByUser,
  markTicketAsComplete,
  postTicketMessage,
  requestHelp
} from '../services/tickets.service.js';
import { sendSuccess } from '../utils/response.js';

export async function createTicketController(req, res) {
  const ticket = await createNewTicket(req.auth, req.body);
  return sendSuccess(res, { data: ticket });
}

export async function listTicketsController(req, res) {
  const tickets = await listTickets(req.query.status);
  return sendSuccess(res, { data: tickets });
}

export async function listUserTicketsController(req, res) {
  const tickets = await listTicketsByUser(req.auth, req.query.status);
  return sendSuccess(res, { data: tickets });
}

export async function getTicketController(req, res) {
  const ticket = await getTicketDetails(req.params.id, req.auth);
  return sendSuccess(res, { data: ticket });
}

export async function completeTicketController(req, res) {
  const result = await markTicketAsComplete(req.params.id, req.auth);
  return sendSuccess(res, result);
}

export async function requestHelpController(req, res) {
  await requestHelp(req.params.id, req.auth);
  return res;
}

export async function listMessagesController(req, res) {
  const messages = await getTicketMessages(req.params.id, req.auth);
  return sendSuccess(res, { data: messages });
}

export async function createMessageController(req, res) {
  await postTicketMessage(req.params.id, req.auth, req.body);
  return sendSuccess(res);
}

export async function chatIaController(req, res) {
  const result = await chatWithIA(req.params.id, req.auth, req.body?.pergunta);
  return sendSuccess(res, result);
}

export async function updateTicketStatusController(req, res) {
  const result = await changeTicketStatus(req.params.id, req.auth, req.body?.status);
  return sendSuccess(res, result);
}
