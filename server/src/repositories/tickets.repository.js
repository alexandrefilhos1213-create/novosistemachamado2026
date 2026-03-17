import { query } from '../config/db.js';

export async function createTicket({ userId, userName, severity, description }) {
  return query(
    `
      INSERT INTO tickets (user_id, user_name, severity, description, status)
      VALUES ($1, $2, $3, $4, 'aberto')
      RETURNING id
    `,
    [userId, userName, severity, description]
  );
}

export async function findTicketById(ticketId) {
  return query('SELECT * FROM tickets WHERE id = $1', [ticketId]);
}

export async function findTicketSummaryById(ticketId) {
  return query('SELECT user_id, status FROM tickets WHERE id = $1', [ticketId]);
}

export async function listTicketsByStatus(status) {
  return query('SELECT * FROM tickets WHERE status = $1 ORDER BY id DESC', [status]);
}

export async function listUserCompletedTickets(userId) {
  return query(
    `
      SELECT *
      FROM tickets
      WHERE user_id = $1 AND status = $2
      ORDER BY id DESC
    `,
    [userId, 'concluido']
  );
}

export async function listUserActiveTickets(userId) {
  return query(
    `
      SELECT *
      FROM tickets
      WHERE user_id = $1
        AND status IN ('aberto', 'aguardando_tecnico')
      ORDER BY id DESC
    `,
    [userId]
  );
}

export async function completeTicket(ticketId) {
  return query(
    `
      UPDATE tickets
      SET status = 'concluido',
          closed_at = NOW()
      WHERE id = $1
    `,
    [ticketId]
  );
}

export async function updateTicketStatus(ticketId, status) {
  return query('UPDATE tickets SET status = $2 WHERE id = $1', [ticketId, status]);
}
