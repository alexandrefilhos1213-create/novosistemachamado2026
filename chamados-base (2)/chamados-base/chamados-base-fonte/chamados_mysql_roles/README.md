# Sistema de Chamados

Projeto com frontend SPA em HTML/CSS/JS e backend em Node.js + Express.

## Stack
- Node.js 18+
- Express
- PostgreSQL / Neon

## Estrutura
- `public/`: frontend servido pelo backend
- `server/`: API Node e acesso ao banco

## Execucao
```bash
cd server
npm install
npm start
```

O servidor sobe em `http://localhost:3000` e serve o frontend em `/`.

## Configuracao
Edite `server/.env` com:
- `DATABASE_URL`
- `PORT`

Antes de iniciar, execute o schema em `server/schema.sql` no banco PostgreSQL/Neon.

Para testar a conexao com o banco:
```bash
cd server
npm run db:test
```

## API principal
- `POST /api/login`
- `GET /api/user/tickets`
- `POST /api/tickets`
- `GET /api/tickets`
- `PATCH /api/tickets/:id/status`
- `PATCH /api/tickets/:id/complete`
- `GET /api/tickets/:id/messages`
- `POST /api/tickets/:id/messages`
- `GET /api/metrics`

## Auth
Autenticacao de prototipo via headers `x-user-id` e `x-user-role`, enviados pelo frontend apos login.
