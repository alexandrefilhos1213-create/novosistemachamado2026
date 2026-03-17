import { query } from '../config/db.js';

export async function findUserCredentialsByEmail(email) {
  return query(
    'SELECT id, name, email, role, password_hash FROM users WHERE email = $1 LIMIT 1',
    [email]
  );
}

export async function updateUserPasswordHash(userId, passwordHash) {
  return query('UPDATE users SET password_hash = $2 WHERE id = $1', [userId, passwordHash]);
}
