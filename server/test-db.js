import { query } from './src/config/db.js';

async function main() {
  try {
    const result = await query(`
      SELECT
        current_database() AS database_name,
        current_user AS server_user,
        version() AS server_version
    `);

    console.log('Conexao com PostgreSQL/Neon OK:');
    console.table(result.rows);
    process.exit(0);
  } catch (err) {
    console.error('Erro ao testar conexao com o banco:', err.message);
    process.exit(1);
  }
}

main();
