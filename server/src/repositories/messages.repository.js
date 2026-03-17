import { query } from '../config/db.js';

export async function listMessagesByTicketId(ticketId) {
  return query('SELECT * FROM messages WHERE ticket_id = $1 ORDER BY created_at ASC', [ticketId]);
}

export async function createMessage({ ticketId, senderId, senderRole, content }) {
  return query(
    `
      INSERT INTO messages (ticket_id, sender_id, sender_role, content)
      VALUES ($1, $2, $3, $4)
    `,
    [ticketId, senderId, senderRole, content]
  );
}
