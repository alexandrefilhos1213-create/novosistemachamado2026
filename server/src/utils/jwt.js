import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { AppError } from './app-error.js';

function getJwtSecret() {
  if (!env.jwtSecret) {
    throw new AppError(500, 'JWT_SECRET nao configurado no ambiente.');
  }

  return env.jwtSecret;
}

export function generateAccessToken(user) {
  return jwt.sign(
    {
      sub: String(user.id),
      email: user.email,
      role: user.role,
      name: user.name
    },
    getJwtSecret(),
    { expiresIn: env.jwtExpiresIn }
  );
}

export function verifyAccessToken(token) {
  return jwt.verify(token, getJwtSecret());
}
