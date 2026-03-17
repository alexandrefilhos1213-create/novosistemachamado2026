import app from './app.js';
import { connectDB } from './config/db.js';
import { env } from './config/env.js';

export async function startServer() {
  try {
    await connectDB().query('SELECT 1');
    app.listen(env.port, () => {
      console.log(`Server running on http://localhost:${env.port}`);
    });
  } catch (err) {
    console.error('Falha ao conectar no PostgreSQL/Neon:', err.message);
    process.exit(1);
  }
}
