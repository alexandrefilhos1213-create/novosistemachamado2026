import { env } from '../config/env.js';
import {
  completeTicket,
  createTicket,
  findTicketById,
  findTicketSummaryById,
  listTicketsByStatus,
  listUserActiveTickets,
  listUserCompletedTickets,
  updateTicketStatus
} from '../repositories/tickets.repository.js';
import { createMessage, listMessagesByTicketId } from '../repositories/messages.repository.js';
import { perguntarIA } from './ia.service.js';
import { AppError } from '../utils/app-error.js';

function parseTicketId(ticketId) {
  const value = Number(ticketId);
  if (!value) {
    throw new AppError(400, 'ID invalido');
  }

  return value;
}

function ensureTicketAccess(ticket, auth) {
  if (!(auth.role === 'tech' || auth.role === 'admin' || ticket.user_id === auth.id)) {
    throw new AppError(403, 'Acesso negado');
  }
}

async function getExistingTicket(ticketId) {
  const result = await findTicketById(ticketId);
  if (!result.rows.length) {
    throw new AppError(404, 'Chamado nao encontrado');
  }

  return result.rows[0];
}

export async function createNewTicket(auth, payload) {
  const { nome, gravidade, descricao } = payload ?? {};
  if (!nome || !gravidade || !descricao) {
    throw new AppError(400, 'Campos obrigatorios ausentes');
  }

  const insertResult = await createTicket({
    userId: auth.id,
    userName: nome,
    severity: gravidade,
    description: descricao
  });

  const ticketResult = await findTicketById(insertResult.rows[0].id);
  return ticketResult.rows[0];
}

export async function listTickets(status) {
  const statusValue = String(status || 'aguardando_tecnico').toLowerCase();
  const statusFilter = statusValue === 'concluido' ? 'concluido' : 'aguardando_tecnico';
  const result = await listTicketsByStatus(statusFilter);
  return result.rows;
}

export async function listTicketsByUser(auth, status) {
  const statusValue = String(status || 'aberto').toLowerCase();
  const result =
    statusValue === 'concluido'
      ? await listUserCompletedTickets(auth.id)
      : await listUserActiveTickets(auth.id);

  return result.rows;
}

export async function getTicketDetails(ticketId, auth) {
  const id = parseTicketId(ticketId);
  const ticket = await getExistingTicket(id);
  ensureTicketAccess(ticket, auth);
  return ticket;
}

export async function markTicketAsComplete(ticketId, auth) {
  const id = parseTicketId(ticketId);
  const ticketRes = await findTicketSummaryById(id);
  if (!ticketRes.rows.length) {
    throw new AppError(404, 'Chamado nao encontrado');
  }

  const ticket = ticketRes.rows[0];
  const currentStatus = String(ticket.status || '').toLowerCase();

  if (auth.role === 'user' && ticket.user_id !== auth.id) {
    throw new AppError(403, 'Voce nao pode finalizar chamados de outro usuario.');
  }

  if (!['aberto', 'aguardando_tecnico'].includes(currentStatus)) {
    throw new AppError(400, `Chamado com status "${currentStatus}" nao pode ser finalizado.`);
  }

  await completeTicket(id);
  return { msg: 'Chamado finalizado com sucesso' };
}

export function requestHelp(ticketId) {
  parseTicketId(ticketId);
  throw new AppError(501, 'Ajuda presencial nao esta disponivel neste schema do banco.');
}

export async function getTicketMessages(ticketId) {
  const id = parseTicketId(ticketId);
  const result = await listMessagesByTicketId(id);
  return result.rows;
}

export async function postTicketMessage(ticketId, auth, payload) {
  const id = parseTicketId(ticketId);
  const { content, sender_role: senderRole } = payload ?? {};

  if (!content) {
    throw new AppError(400, 'Mensagem vazia');
  }

  const finalRole = senderRole === 'IA' ? 'IA' : auth.role;
  if (!['user', 'tech', 'IA'].includes(finalRole)) {
    throw new AppError(403, 'Funcao nao permitida');
  }

  const senderId = finalRole === 'IA' ? env.iaUserId : auth.id;
  await createMessage({ ticketId: id, senderId, senderRole: finalRole, content });
}

export async function chatWithIA(ticketId, pergunta) {
  const id = parseTicketId(ticketId);
  if (!pergunta) {
    throw new AppError(400, 'Pergunta vazia');
  }

  const ticketRes = await findTicketSummaryById(id);
  if (!ticketRes.rows.length) {
    throw new AppError(404, 'Chamado nao encontrado');
  }

  const ticketStatus = String(ticketRes.rows[0].status || '').toLowerCase();
  if (ticketStatus === 'aguardando_tecnico' || ticketStatus === 'em_atendimento') {
    return { ok: false, msg: 'IA desativada - tecnico acionado.' };
  }

  const respostaIA = await perguntarIA(pergunta);
  const respostaNormalizada = respostaIA.toLowerCase();
  const precisaChamarTecnico =
    respostaNormalizada.includes('nao sei') ||
    respostaNormalizada.includes('nao consigo') ||
    respostaNormalizada.includes('precisa de um tecnico');

  if (precisaChamarTecnico) {
    await updateTicketStatus(id, 'aguardando_tecnico');
  }

  await createMessage({
    ticketId: id,
    senderId: env.iaUserId,
    senderRole: 'IA',
    content: respostaIA
  });

  return { resposta: respostaIA, chamadoCriado: precisaChamarTecnico };
}

export async function changeTicketStatus(ticketId, status) {
  const id = parseTicketId(ticketId);
  if (!status) {
    throw new AppError(400, 'Parametros invalidos');
  }

  await updateTicketStatus(id, status);
  return { msg: 'Status atualizado com sucesso' };
}
