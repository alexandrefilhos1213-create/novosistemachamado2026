import { findUserByEmailAndPassword } from '../repositories/auth.repository.js';
import { AppError } from '../utils/app-error.js';

export async function login(email, password) {
  if (!email || !password) {
    throw new AppError(400, 'Informe email e senha');
  }

  const result = await findUserByEmailAndPassword(email, password);
  if (!result.rows.length) {
    throw new AppError(401, 'Credenciais invalidas');
  }

  return result.rows[0];
}
