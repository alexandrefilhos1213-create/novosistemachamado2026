import { query } from '../config/db.js';

export async function findUserByEmailAndPassword(email, password) {
  return query(
    'SELECT id, name, email, role FROM users WHERE email = $1 AND password_hash = $2 LIMIT 1',
    [email, password]
  );
}
