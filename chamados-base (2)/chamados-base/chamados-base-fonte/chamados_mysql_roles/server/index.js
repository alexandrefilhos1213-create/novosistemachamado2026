import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { connectDB, query } from './db.js';
import { perguntarIA } from './ia.js';

const IA_USER_ID = 4;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

function getAuth(req) {
  const id = Number(req.headers['x-user-id'] || 0);
  const role = String(req.headers['x-user-role'] || '').toLowerCase();
  return { id, role };
}

function requireRole(...roles) {
  return (req, res, next) => {
    const { role } = getAuth(req);
    if (!roles.includes(role)) {
      return res.status(403).json({ ok: false, error: 'Acesso negado' });
    }
    next();
  };
}

app.post('/api/login', async (req, res) => {
  const { email, senha } = req.body ?? {};

  if (!email || !senha) {
    return res.status(400).json({ ok: false, error: 'Informe email e senha' });
  }

  try {
    const result = await query(
      'SELECT id, name, email, role FROM users WHERE email = $1 AND password_hash = $2 LIMIT 1',
      [email, senha]
    );

    if (!result.rows.length) {
      return res.status(401).json({ ok: false, error: 'Credenciais invalidas' });
    }

    res.json({ ok: true, user: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ ok: false, error: 'Erro interno no servidor' });
  }
});

app.post('/api/tickets', requireRole('user'), async (req, res) => {
  const { id: userId } = getAuth(req);
  const { nome, gravidade, descricao } = req.body ?? {};

  if (!nome || !gravidade || !descricao) {
    return res.status(400).json({ ok: false, error: 'Campos obrigatorios ausentes' });
  }

  try {
    const insertResult = await query(
      `
        INSERT INTO tickets (user_id, user_name, severity, description, status)
        VALUES ($1, $2, $3, $4, 'aberto')
        RETURNING id
      `,
      [userId, nome, gravidade, descricao]
    );

    const ticketId = insertResult.rows[0].id;
    const ticket = await query('SELECT * FROM tickets WHERE id = $1', [ticketId]);

    res.json({ ok: true, data: ticket.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ ok: false, error: 'Erro ao criar chamado', detalhes: err.message });
  }
});

app.get('/api/tickets', requireRole('user', 'tech', 'admin'), async (req, res) => {
  const status = String(req.query.status || 'aguardando_tecnico').toLowerCase();
  const statusFilter = status === 'concluido' ? 'concluido' : 'aguardando_tecnico';

  try {
    const result = await query(
      'SELECT * FROM tickets WHERE status = $1 ORDER BY id DESC',
      [statusFilter]
    );

    res.json({ ok: true, data: result.rows });
  } catch (err) {
    console.error('Erro ao listar tickets:', err);
    res.status(500).json({ ok: false, error: 'Erro ao listar tickets' });
  }
});

app.get('/api/user/tickets', requireRole('user'), async (req, res) => {
  const { id: userId } = getAuth(req);
  const statusQuery = String(req.query.status || 'aberto').toLowerCase();

  try {
    const result =
      statusQuery === 'concluido'
        ? await query(
            `
              SELECT *
              FROM tickets
              WHERE user_id = $1 AND status = $2
              ORDER BY id DESC
            `,
            [userId, 'concluido']
          )
        : await query(
            `
              SELECT *
              FROM tickets
              WHERE user_id = $1
                AND status IN ('aberto', 'aguardando_tecnico')
              ORDER BY id DESC
            `,
            [userId]
          );

    res.json({ ok: true, data: result.rows });
  } catch (err) {
    console.error('Erro ao buscar chamados do usuario:', err);
    res.status(500).json({ ok: false, error: 'Erro ao buscar chamados' });
  }
});

app.get('/api/tickets/:id', requireRole('tech', 'user'), async (req, res) => {
  const ticketId = Number(req.params.id);
  const { id: userId, role } = getAuth(req);

  if (!ticketId) {
    return res.status(400).json({ ok: false, error: 'ID invalido' });
  }

  try {
    const result = await query('SELECT * FROM tickets WHERE id = $1', [ticketId]);

    if (!result.rows.length) {
      return res.status(404).json({ ok: false, error: 'Chamado nao encontrado' });
    }

    const ticket = result.rows[0];
    if (!(role === 'tech' || role === 'admin' || ticket.user_id === userId)) {
      return res.status(403).json({ ok: false, error: 'Acesso negado' });
    }

    res.json({ ok: true, data: ticket });
  } catch (err) {
    console.error(err);
    res.status(500).json({ ok: false, error: 'Erro ao buscar chamado' });
  }
});

app.patch('/api/tickets/:id/complete', requireRole('user', 'tech'), async (req, res) => {
  const ticketId = Number(req.params.id);
  const { id: userId, role } = getAuth(req);

  if (!ticketId) {
    return res.status(400).json({ ok: false, error: 'ID invalido' });
  }

  try {
    const ticketRes = await query('SELECT user_id, status FROM tickets WHERE id = $1', [ticketId]);

    if (!ticketRes.rows.length) {
      return res.status(404).json({ ok: false, error: 'Chamado nao encontrado' });
    }

    const ticket = ticketRes.rows[0];
    const currentStatus = String(ticket.status || '').toLowerCase();

    if (role === 'user' && ticket.user_id !== userId) {
      return res.status(403).json({ ok: false, error: 'Voce nao pode finalizar chamados de outro usuario.' });
    }

    if (!['aberto', 'aguardando_tecnico'].includes(currentStatus)) {
      return res.status(400).json({
        ok: false,
        error: `Chamado com status "${currentStatus}" nao pode ser finalizado.`
      });
    }

    await query(
      `
        UPDATE tickets
        SET status = 'concluido',
            closed_at = NOW()
        WHERE id = $1
      `,
      [ticketId]
    );

    res.json({ ok: true, msg: 'Chamado finalizado com sucesso' });
  } catch (err) {
    console.error('Erro ao finalizar chamado:', err);
    res.status(500).json({ ok: false, error: 'Erro ao finalizar chamado', detalhes: err.message });
  }
});

app.patch('/api/tickets/:id/help', requireRole('user'), async (req, res) => {
  const ticketId = Number(req.params.id);

  if (!ticketId) {
    return res.status(400).json({ ok: false, error: 'ID invalido' });
  }

  res.status(501).json({ ok: false, error: 'Ajuda presencial nao esta disponivel neste schema do banco.' });
});

app.get('/api/tickets/:id/messages', requireRole('tech', 'user', 'admin'), async (req, res) => {
  const ticketId = Number(req.params.id);

  if (!ticketId) {
    return res.status(400).json({ ok: false, error: 'ID invalido' });
  }

  try {
    const result = await query(
      'SELECT * FROM messages WHERE ticket_id = $1 ORDER BY created_at ASC',
      [ticketId]
    );

    res.json({ ok: true, data: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ ok: false, error: 'Erro ao buscar mensagens' });
  }
});

app.post('/api/tickets/:id/messages', requireRole('tech', 'user'), async (req, res) => {
  const ticketId = Number(req.params.id);
  const { id: userId, role } = getAuth(req);
  const { content, sender_role } = req.body ?? {};

  if (!ticketId) {
    return res.status(400).json({ ok: false, error: 'ID invalido' });
  }

  if (!content) {
    return res.status(400).json({ ok: false, error: 'Mensagem vazia' });
  }

  const finalRole = sender_role === 'IA' ? 'IA' : role;
  if (!['user', 'tech', 'IA'].includes(finalRole)) {
    return res.status(403).json({ ok: false, error: 'Funcao nao permitida' });
  }

  const senderId = finalRole === 'IA' ? IA_USER_ID : userId;

  try {
    await query(
      `
        INSERT INTO messages (ticket_id, sender_id, sender_role, content)
        VALUES ($1, $2, $3, $4)
      `,
      [ticketId, senderId, finalRole, content]
    );

    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.post('/api/tickets/:id/chat-ia', requireRole('user', 'tech', 'admin'), async (req, res) => {
  const ticketId = Number(req.params.id);
  const { pergunta } = req.body ?? {};

  if (!ticketId) {
    return res.status(400).json({ ok: false, error: 'ID invalido' });
  }

  if (!pergunta) {
    return res.status(400).json({ ok: false, error: 'Pergunta vazia' });
  }

  try {
    const ticketCheck = await query('SELECT status FROM tickets WHERE id = $1', [ticketId]);

    if (!ticketCheck.rows.length) {
      return res.status(404).json({ ok: false, error: 'Chamado nao encontrado' });
    }

    const ticketStatus = String(ticketCheck.rows[0].status || '').toLowerCase();
    if (ticketStatus === 'aguardando_tecnico' || ticketStatus === 'em_atendimento') {
      return res.json({ ok: false, msg: 'IA desativada - tecnico acionado.' });
    }

    const respostaIA = await perguntarIA(pergunta);
    const respostaNormalizada = respostaIA.toLowerCase();
    const precisaChamarTecnico =
      respostaNormalizada.includes('nao sei') ||
      respostaNormalizada.includes('nao consigo') ||
      respostaNormalizada.includes('precisa de um tecnico');

    if (precisaChamarTecnico) {
      await query('UPDATE tickets SET status = $2 WHERE id = $1', [ticketId, 'aguardando_tecnico']);
    }

    await query(
      `
        INSERT INTO messages (ticket_id, sender_id, sender_role, content)
        VALUES ($1, $2, $3, $4)
      `,
      [ticketId, IA_USER_ID, 'IA', respostaIA]
    );

    res.json({ ok: true, resposta: respostaIA, chamadoCriado: precisaChamarTecnico });
  } catch (err) {
    console.error('Erro ao processar pedido da IA:', err);
    res.status(500).json({ ok: false, error: 'Erro ao processar pedido da IA', detalhes: err.message });
  }
});

app.patch('/api/tickets/:id/status', requireRole('user', 'tech', 'admin'), async (req, res) => {
  const ticketId = Number(req.params.id);
  const { status } = req.body ?? {};

  if (!ticketId || !status) {
    return res.status(400).json({ ok: false, error: 'Parametros invalidos' });
  }

  try {
    await query('UPDATE tickets SET status = $2 WHERE id = $1', [ticketId, status]);
    res.json({ ok: true, msg: 'Status atualizado com sucesso' });
  } catch (err) {
    console.error('Erro ao atualizar status:', err);
    res.status(500).json({ ok: false, error: 'Erro ao atualizar status', detalhes: err.message });
  }
});

app.get('/api/metrics', requireRole('admin'), async (req, res) => {
  try {
    const [totalRes, abertosRes, concluidosRes, usuariosRes, gravidadesRes] = await Promise.all([
      query('SELECT COUNT(*)::int AS total FROM tickets'),
      query("SELECT COUNT(*)::int AS total FROM tickets WHERE status IN ('aberto', 'aguardando_tecnico')"),
      query("SELECT COUNT(*)::int AS total FROM tickets WHERE status = 'concluido'"),
      query(
        `
          SELECT user_name AS nome_usuario, COUNT(*)::int AS total
          FROM tickets
          GROUP BY user_name
          ORDER BY total DESC
        `
      ),
      query(
        `
          SELECT severity AS gravidade, COUNT(*)::int AS total
          FROM tickets
          GROUP BY severity
        `
      )
    ]);

    res.json({
      ok: true,
      data: {
        total: totalRes.rows[0].total,
        abertos: abertosRes.rows[0].total,
        concluidos: concluidosRes.rows[0].total,
        resolvidosPelaIA: 0,
        usuarios: usuariosRes.rows,
        gravidades: gravidadesRes.rows
      }
    });
  } catch (err) {
    console.error('Erro ao buscar metricas:', err);
    res.status(500).json({ ok: false, error: 'Erro ao buscar metricas', detalhes: err.message });
  }
});

app.use('/api/*', (req, res) => {
  res.status(404).json({ ok: false, error: 'Rota da API nao encontrada' });
});

const PORT = process.env.PORT || 3000;

async function start() {
  try {
    await connectDB().query('SELECT 1');
    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Falha ao conectar no PostgreSQL/Neon:', err.message);
    process.exit(1);
  }
}

start();
