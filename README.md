# Sistema de Chamados com IA

Sistema web para abertura, acompanhamento e gerenciamento de chamados tecnicos com triagem inicial por IA. O projeto usa frontend SPA em HTML/CSS/JavaScript e backend Node.js com Express e PostgreSQL.

## Status do projeto

Base funcional em evolucao. A fase atual foca em organizacao do repositorio, documentacao, configuracao de ambiente e preparacao para uma refatoracao maior do backend.

## Funcionalidades atuais

- Login de usuarios por perfil
- Abertura e listagem de chamados
- Conversa por ticket
- Painel de metricas administrativas
- Escalonamento para tecnico quando a IA nao resolve

## Stack

- Node.js 18+
- Express
- PostgreSQL / Neon
- HTML
- CSS
- JavaScript
- Gemini API

## Estrutura do projeto

```text
.
|-- public/   # frontend SPA servido pelo backend
|-- server/   # API, acesso ao banco e integracao com IA
|-- docs/     # material de apoio, imagens e documentacao complementar
|-- .env.example
|-- .gitignore
`-- README.md
```

## Como executar localmente

```bash
cd server
npm install
cp ../.env.example .env
npm run db:test
npm start
```

Servidor padrao: `http://localhost:3000`

## Variaveis de ambiente

Copie `.env.example` para `server/.env` e configure:

- `PORT`: porta da API
- `DATABASE_URL`: string de conexao do PostgreSQL/Neon
- `PGSSLMODE`: controle de SSL para conexao
- `GEMINI_API_KEY`: chave da integracao com IA
- `JWT_SECRET`: segredo usado para assinar tokens JWT
- `JWT_EXPIRES_IN`: tempo de expiracao do token

## Endpoints principais

- `POST /api/login`
- `GET /api/user/tickets`
- `POST /api/tickets`
- `GET /api/tickets`
- `GET /api/tickets/:id`
- `GET /api/tickets/:id/messages`
- `POST /api/tickets/:id/messages`
- `POST /api/tickets/:id/chat-ia`
- `PATCH /api/tickets/:id/status`
- `PATCH /api/tickets/:id/complete`
- `GET /api/metrics`

## Perfis existentes

- `user`
- `tech`
- `admin`

## Melhorias planejadas

- Separacao do backend em camadas
- Autenticacao real com token
- Validacao centralizada de entrada
- Migrations e governanca do banco
- Testes automatizados e CI

## Apresentacao do repositorio

Pendencias recomendadas no GitHub:

- adicionar descricao curta do projeto
- configurar `topics`
- incluir screenshots em `docs/`
- publicar um ambiente de demonstracao quando houver deploy
