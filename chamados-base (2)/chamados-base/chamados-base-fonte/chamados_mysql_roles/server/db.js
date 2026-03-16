import 'dotenv/config';
import pg from 'pg';

const { Pool } = pg;

let pool = null;

function createPool() {
  const connectionString = process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error('DATABASE_URL nao configurada. Defina a string do Neon em server/.env.');
  }

  return new Pool({
    connectionString,
    ssl: process.env.PGSSLMODE === 'disable' ? false : { rejectUnauthorized: false }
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
  const db = connectDB();
  return db.query(text, params);
}
