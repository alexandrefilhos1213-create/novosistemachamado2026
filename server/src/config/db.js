import pg from 'pg';
import { env } from './env.js';

const { Pool } = pg;

let pool = null;

function createPool() {
  if (!env.databaseUrl) {
    throw new Error('DATABASE_URL nao configurada. Defina a string do banco em server/.env.');
  }

  return new Pool({
    connectionString: env.databaseUrl,
    ssl: env.pgSslMode === 'disable' ? false : { rejectUnauthorized: false }
  });
}

export function connectDB() {
  if (!pool) {
    pool = createPool();
    pool.on('error', err => {
      console.error('Erro inesperado no pool PostgreSQL:', err);
    });
  }

  return pool;
}

export async function query(text, params = []) {
  return connectDB().query(text, params);
}
