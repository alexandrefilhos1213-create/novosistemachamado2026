import bcrypt from 'bcryptjs';
import { findUserCredentialsByEmail, updateUserPasswordHash } from '../repositories/auth.repository.js';
import { AppError } from '../utils/app-error.js';
import { generateAccessToken } from '../utils/jwt.js';

function sanitizeUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role
  };
}

async function validatePassword(user, password) {
  const storedHash = String(user.password_hash || '');
  if (!storedHash) {
    return false;
  }

  if (storedHash.startsWith('$2')) {
    return bcrypt.compare(password, storedHash);
  }

  if (storedHash !== password) {
    return false;
  }

  const upgradedHash = await bcrypt.hash(password, 10);
  await updateUserPasswordHash(user.id, upgradedHash);
  return true;
}

export async function login(email, password) {
  if (!email || !password) {
    throw new AppError(400, 'Informe email e senha');
  }

  const result = await findUserCredentialsByEmail(email);
  if (!result.rows.length) {
    throw new AppError(401, 'Credenciais invalidas');
  }

  const user = result.rows[0];
  const passwordIsValid = await validatePassword(user, password);
  if (!passwordIsValid) {
    throw new AppError(401, 'Credenciais invalidas');
  }

  const publicUser = sanitizeUser(user);
  const token = generateAccessToken(publicUser);

  return {
    user: publicUser,
    token
  };
}
