import { API } from './api.js';
import {
  ROUTES,
  state,
  setRoute,
  showAlert,
  teardownChatPolling
} from './shared.js';

const userHubStore = {
  tickets: [],
  search: ''
};

const techHubStore = {
  tickets: [],
  search: ''
};

export function mapTicket(raw) {
  return {
    id: raw.id ?? raw.Id,
    userId: raw.userId ?? raw.UserId,
    userName:
      raw.userName ??
      raw.UserName ??
      raw.user_name ??
      raw.nomeUsuario ??
      raw.nome_usuario ??
      raw.nome ??
      raw.Nome ??
      'Desconhecido',
    severity: raw.severity ?? raw.Severity ?? raw.gravidade ?? raw.Gravidade,
    description: raw.description ?? raw.Description ?? raw.descricao ?? raw.Descricao,
    status: (raw.status ?? raw.Status ?? '').toLowerCase(),
    createdAt: raw.createdAt ?? raw.CreatedAt ?? '',
    resolvedByIa:
      raw.resolvidoPelaIa ??
      raw.ResolvidoPelaIa ??
      raw.resolvido_pela_ia ??
      false
  };
}

export function statusIsClosed(status) {
  return ['fechado', 'concluido', 'finalizado'].includes(
    (status || '').toLowerCase()
  );
}

export function isTechOpenStatus(status) {
  const normalized = (status || '').toLowerCase();
  return normalized === 'aguardando_tecnico' || normalized === 'em_andamento' || normalized === 'em_atendimento';
}

export async function loadUserTickets() {
  if (!state.user) return;
  const tbody = document.getElementById('user-hub-tbody');
  if (!tbody) return;

  tbody.innerHTML = '<tr><td colspan="5">Carregando...</td></tr>';

  const [openRes, closedRes] = await Promise.all([
    API.get('/api/user/tickets?status=aberto'),
    API.get('/api/user/tickets?status=concluido')
  ]);

  if (!openRes.ok || !closedRes.ok) {
    const errorMessage = openRes.error || closedRes.error || 'Erro ao carregar chamados';
    tbody.innerHTML = `<tr><td colspan="5">${errorMessage}</td></tr>`;
    return;
  }

  const allTickets = [...(openRes.data || []), ...(closedRes.data || [])].map(mapTicket);
  userHubStore.tickets = allTickets;
  renderUserMetrics(allTickets);
  renderUserTickets(allTickets);
}

export function renderUserTickets(tickets) {
  const tbody = document.getElementById('user-hub-tbody');
  if (!tbody) return;

  const activeTab = document.querySelector('.user-tab.active')?.dataset.tab || 'abertos';
  const normalizedSearch = userHubStore.search.trim().toLowerCase();
  const filtered = tickets.filter(ticket =>
    activeTab === 'abertos' ? !statusIsClosed(ticket.status) : statusIsClosed(ticket.status)
  ).filter(ticket => {
    if (!normalizedSearch) return true;
    const haystack = [
      formatTicketCode(ticket.id),
      ticket.description,
      ticket.status,
      ticket.severity
    ].join(' ').toLowerCase();
    return haystack.includes(normalizedSearch);
  });

  if (!filtered.length) {
    tbody.innerHTML = '<tr><td colspan="5">Nenhum chamado encontrado com esse filtro.</td></tr>';
    return;
  }

  tbody.innerHTML = '';
  filtered.forEach(ticket => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><span class="ticket-code">${formatTicketCode(ticket.id)}</span></td>
      <td><span class="severity-badge severity-${severityClass(ticket.severity)}">${severityLabel(ticket.severity)}</span></td>
      <td>${ticket.description || '-'}</td>
      <td><span class="status-badge status-${statusClass(ticket.status)}">${statusLabel(ticket.status)}</span></td>
      <td><button class="btn action-chat-btn" data-ticket="${ticket.id}">💬 Abrir Chat</button></td>
    `;
    tr.querySelector('button')?.addEventListener('click', () => openUserChat(ticket));
    tbody.appendChild(tr);
  });
}

function renderUserMetrics(tickets) {
  const openCount = tickets.filter(ticket => !statusIsClosed(ticket.status)).length;
  const progressCount = tickets.filter(ticket => ['aguardando_tecnico', 'em_andamento', 'em_atendimento'].includes(ticket.status)).length;
  const closedCount = tickets.filter(ticket => statusIsClosed(ticket.status)).length;
  const criticalCount = tickets.filter(ticket => severityClass(ticket.severity) === 'high').length;

  setMetric('metric-open', openCount);
  setMetric('metric-progress', progressCount);
  setMetric('metric-closed', closedCount);
  setMetric('metric-critical', criticalCount);
}

function setMetric(id, value) {
  const element = document.getElementById(id);
  if (element) element.textContent = String(value);
}

function formatTicketCode(id) {
  return `TCK-${String(id ?? 0).padStart(3, '0')}`;
}

function statusLabel(status) {
  const normalized = (status || '').toLowerCase();
  if (normalized === 'aguardando_tecnico') return 'Em atendimento';
  if (normalized === 'em_andamento') return 'Em andamento';
  if (normalized === 'em_atendimento') return 'Em atendimento';
  if (normalized === 'concluido') return 'Concluido';
  return normalized ? normalized.charAt(0).toUpperCase() + normalized.slice(1) : 'Sem status';
}

function statusClass(status) {
  const normalized = (status || '').toLowerCase();
  if (normalized === 'concluido') return 'done';
  if (['aguardando_tecnico', 'em_andamento', 'em_atendimento'].includes(normalized)) return 'progress';
  return 'open';
}

function severityLabel(severity) {
  const normalized = (severity || '').toLowerCase();
  if (normalized === 'gravissimo' || normalized === 'urgente' || normalized === 'alta') return 'Alta';
  if (normalized === 'medio' || normalized === 'médio' || normalized === 'media' || normalized === 'média') return 'Media';
  return 'Baixa';
}

function severityClass(severity) {
  const normalized = (severity || '').toLowerCase();
  if (normalized === 'gravissimo' || normalized === 'urgente' || normalized === 'alta') return 'high';
  if (normalized === 'medio' || normalized === 'médio' || normalized === 'media' || normalized === 'média') return 'medium';
  return 'low';
}

export function setUserTicketSearch(query) {
  userHubStore.search = query || '';
  renderUserTickets(userHubStore.tickets);
}

export async function handleCreateTicket(event) {
  event.preventDefault();
  if (!state.user) return;

  const nome = (document.getElementById('nome')?.value || '').trim();
  const gravidade = (document.getElementById('gravidade')?.value || '').trim();
  const descricao = (document.getElementById('descricao')?.value || '').trim();

  if (!gravidade || !descricao) {
    showAlert('Preencha gravidade e descricao', 'error');
    return;
  }

  const body = {
    nome: nome || state.user.name || state.user.nome || state.user.email,
    gravidade,
    descricao
  };

  const res = await API.post('/api/tickets', body);
  if (!res.ok) {
    showAlert(res.error || 'Erro ao abrir chamado', 'error');
    return;
  }

  showAlert('Chamado aberto com sucesso', 'success');
  setRoute(ROUTES.userHub);
  loadUserTickets();
  event.target.reset();
}

export function openNewTicketForm() {
  setRoute(ROUTES.userNew);
}

export function backToUserHub() {
  setRoute(ROUTES.userHub);
  loadUserTickets();
}

export function openUserChat(ticket) {
  state.currentTicketId = ticket.id;
  const header = document.getElementById('user-chat-header');
  if (header) {
    header.innerHTML = `
      <div class="ticket-chat-icon">T</div>
      <div class="ticket-chat-meta">
        <div class="ticket-chat-title">Ticket ${formatTicketCode(ticket.id)}</div>
        <div class="ticket-chat-description">Descricao: ${ticket.description || 'Sem descricao'}</div>
        <div class="ticket-chat-context">
          <span>Situacao: Problema em analise</span>
        </div>
      </div>
      <div class="ticket-chat-badges">
        <span class="status-badge status-${statusClass(ticket.status)}">Status: ${statusLabel(ticket.status)}</span>
        <span class="severity-badge severity-${severityClass(ticket.severity)}">Prioridade: ${severityLabel(ticket.severity)}</span>
      </div>
    `;
  }
  setRoute(ROUTES.userChat);
  loadMessagesForRole('user');
  teardownChatPolling();
  state.messageTimer = setInterval(() => loadMessagesForRole('user', true), 4000);
}

export async function loadMessagesForRole(role, silent = false) {
  if (!state.currentTicketId) return;

  const res = await API.get(`/api/tickets/${state.currentTicketId}/messages`);
  if (!res.ok) {
    if (!silent) showAlert(res.error || 'Erro ao carregar mensagens', 'error');
    return;
  }

  const messages = (res.data || []).map(msg => ({
    id: msg.id ?? msg.Id,
    senderRole: (msg.senderRole || msg.SenderRole || msg.sender_role || '').toLowerCase(),
    senderName: msg.senderName || msg.SenderName,
    content: msg.content || msg.Content,
    createdAt: msg.createdAt || msg.CreatedAt
  }));

  renderMessages(messages, role);
}

export function renderMessages(messages, role) {
  const target = role === 'tech'
    ? document.getElementById('tech-chatbox')
    : document.getElementById('user-chatbox');

  if (!target) return;

  target.innerHTML = '';
  if (!messages.length) {
    target.innerHTML = '<p class="note">Sem mensagens ainda.</p>';
    return;
  }

  messages.forEach(msg => {
    const div = document.createElement('div');
    const senderRole = (msg.senderRole || '').toLowerCase();
    const align = senderRole === (role === 'tech' ? 'tech' : 'user')
      ? 'right'
      : 'left';
    const avatarLabel = senderRole === 'user'
      ? 'U'
      : senderRole === 'tech'
        ? 'S'
        : 'IA';

    div.className = `chat-msg ${align}`;
    div.innerHTML =
      `<div class="msg-avatar">${avatarLabel}</div>` +
      `<div class="msg-bubble">` +
      `<div class="msg-content">${msg.content || ''}</div>` +
      `<div class="msg-time">${formatMessageMeta(msg.senderName || msg.senderRole || 'Usuario', msg.createdAt)}</div>` +
      `</div>`;
    target.appendChild(div);
  });

  target.scrollTop = target.scrollHeight;
}

function formatMessageTime(value) {
  if (!value) return '--:--';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    const fallback = String(value).match(/(\d{2}:\d{2})/);
    return fallback ? fallback[1] : '--:--';
  }
  return date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

function formatMessageMeta(sender, createdAt) {
  const time = formatMessageTime(createdAt);
  return time === '--:--' ? String(sender) : `${sender} • ${time}`;
}

export async function sendUserMessage() {
  if (!state.user || !state.currentTicketId) return;
  const input = document.getElementById('user-msg');
  if (!input) return;

  const text = input.value.trim();
  if (!text) return;

  const res = await API.post(`/api/tickets/${state.currentTicketId}/messages`, {
    content: text,
    sender_role: state.role || 'user'
  });

  if (!res.ok) {
    showAlert(res.error || 'Erro ao enviar mensagem', 'error');
    return;
  }

  input.value = '';
  loadMessagesForRole('user', true);
}

export async function markTicketComplete() {
  if (!state.currentTicketId) return;
  const res = await API.patch(`/api/tickets/${state.currentTicketId}/complete`);

  if (!res.ok) {
    showAlert(res.error || 'Erro ao fechar chamado', 'error');
    return;
  }

  showAlert('Chamado marcado como concluido', 'success');

  if (state.role === 'tech' || state.role === 'tecnico') {
    setRoute(ROUTES.techHome);
    loadTechTickets();
  } else {
    setRoute(ROUTES.userHub);
    loadUserTickets();
  }
}

export async function requestTechSupport() {
  if (!state.currentTicketId) return;

  const res = await API.patch(`/api/tickets/${state.currentTicketId}/status`, {
    status: 'aguardando_tecnico'
  });

  if (!res.ok) {
    showAlert(res.error || 'Nao foi possivel chamar o Tecnico', 'error');
    return;
  }

  showAlert('Tecnico acionado para o chamado', 'info');
}

export async function loadTechTickets() {
  const tbody = document.getElementById('tech-tbody');
  if (!tbody) return;

  tbody.innerHTML = '<tr><td colspan="6">Carregando...</td></tr>';

  const [openRes, closedRes] = await Promise.all([
    API.get('/api/tickets?status=aguardando_tecnico'),
    API.get('/api/tickets?status=concluido')
  ]);

  if (!openRes.ok || !closedRes.ok) {
    const errorMessage = openRes.error || closedRes.error || 'Erro ao carregar chamados';
    tbody.innerHTML = `<tr><td colspan="6">${errorMessage}</td></tr>`;
    return;
  }

  const allTickets = [...(openRes.data || []), ...(closedRes.data || [])].map(mapTicket);
  techHubStore.tickets = allTickets;
  renderTechMetrics(allTickets);
  renderTechTickets(allTickets);
}

export function renderTechTickets(tickets) {
  const tbody = document.getElementById('tech-tbody');
  if (!tbody) return;

  const activeTab = document.querySelector('.tab.active')?.dataset.tab || 'abertos';
  const normalizedSearch = techHubStore.search.trim().toLowerCase();
  const filtered = activeTab === 'abertos'
    ? tickets.filter(ticket => isTechOpenStatus(ticket.status))
    : tickets.filter(ticket => statusIsClosed(ticket.status))
  .filter(ticket => {
    if (!normalizedSearch) return true;
    const haystack = [
      formatTicketCode(ticket.id),
      ticket.userName,
      ticket.description,
      ticket.status,
      ticket.severity
    ].join(' ').toLowerCase();
    return haystack.includes(normalizedSearch);
  });

  if (!filtered.length) {
    tbody.innerHTML = '<tr><td colspan="6">Nenhum chamado encontrado com esse filtro.</td></tr>';
    return;
  }

  tbody.innerHTML = '';
  filtered.forEach(ticket => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><span class="ticket-code">${formatTicketCode(ticket.id)}</span></td>
      <td>${ticket.userName || '-'}</td>
      <td><span class="severity-badge severity-${severityClass(ticket.severity)}">${severityLabel(ticket.severity)}</span></td>
      <td>${ticket.description || '-'}</td>
      <td><span class="status-badge status-${statusClass(ticket.status)}">${statusLabel(ticket.status)}</span></td>
      <td><button class="btn action-chat-btn" data-ticket="${ticket.id}">Abrir Chat</button></td>
    `;
    tr.querySelector('button')?.addEventListener('click', () => openTechChat(ticket));
    tbody.appendChild(tr);
  });
}

function renderTechMetrics(tickets) {
  const openCount = tickets.filter(ticket => ticket.status === 'aguardando_tecnico').length;
  const progressCount = tickets.filter(ticket => ['em_andamento', 'em_atendimento'].includes(ticket.status)).length;
  const closedCount = tickets.filter(ticket => statusIsClosed(ticket.status)).length;
  const criticalCount = tickets.filter(ticket => severityClass(ticket.severity) === 'high').length;

  setMetric('tech-metric-open', openCount);
  setMetric('tech-metric-progress', progressCount);
  setMetric('tech-metric-closed', closedCount);
  setMetric('tech-metric-critical', criticalCount);
}

export function setTechTicketSearch(query) {
  techHubStore.search = query || '';
  renderTechTickets(techHubStore.tickets);
}

export function openTechChat(ticket) {
  state.currentTicketId = ticket.id;
  const header = document.getElementById('tech-ticket-head');
  if (header) {
    header.innerHTML = `
      <div class="ticket-chat-icon">T</div>
      <div class="ticket-chat-meta">
        <div class="ticket-chat-title">Ticket ${formatTicketCode(ticket.id)}</div>
        <div class="ticket-chat-description">Descricao: ${ticket.description || 'Sem descricao'}</div>
        <div class="ticket-chat-context">
          <span>Situacao: Atendimento tecnico para ${ticket.userName || 'Usuario'}</span>
        </div>
      </div>
      <div class="ticket-chat-badges">
        <span class="status-badge status-${statusClass(ticket.status)}">Status: ${statusLabel(ticket.status)}</span>
        <span class="severity-badge severity-${severityClass(ticket.severity)}">Prioridade: ${severityLabel(ticket.severity)}</span>
      </div>
    `;
  }
  setRoute(ROUTES.techChat);
  loadMessagesForRole('tech');
  teardownChatPolling();
  state.messageTimer = setInterval(() => loadMessagesForRole('tech', true), 4000);
}

export async function sendTechMessage() {
  if (!state.user || !state.currentTicketId) return;
  const input = document.getElementById('tech-msg');
  if (!input) return;

  const text = input.value.trim();
  if (!text) return;

  const res = await API.post(`/api/tickets/${state.currentTicketId}/messages`, {
    content: text,
    sender_role: state.role || 'tech'
  });

  if (!res.ok) {
    showAlert(res.error || 'Erro ao enviar mensagem', 'error');
    return;
  }

  input.value = '';
  loadMessagesForRole('tech', true);
}
