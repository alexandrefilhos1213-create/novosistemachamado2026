import { API } from './js/api.js';
import { loadAdminMetrics } from './js/admin.js';
import {
  ROUTES,
  state,
  loadViews,
  setRoute,
  applyUserInfo,
  normalizeRole,
  loadUserSession,
  clearSession,
  saveUserSession,
  showAlert,
  teardownChatPolling
} from './js/shared.js';
import {
  loadUserTickets,
  handleCreateTicket,
  openNewTicketForm,
  backToUserHub,
  setUserTicketSearch,
  sendUserMessage,
  markTicketComplete,
  requestTechSupport,
  loadTechTickets,
  setTechTicketSearch,
  sendTechMessage
} from './js/tickets.js';

function activateTab(button, selector) {
  document.querySelectorAll(selector).forEach(tab => tab.classList.remove('active'));
  button.classList.add('active');
}

function bindEnterToSend(inputId, handler) {
  const input = document.getElementById(inputId);
  if (!input) return;

  input.addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      handler();
    }
  });
}

function routeAfterLogin() {
  if (state.role === 'admin') {
    setRoute(ROUTES.admin);
    loadAdminMetrics();
    return;
  }

  if (state.role === 'tech' || state.role === 'tecnico') {
    setRoute(ROUTES.techHome);
    loadTechTickets();
    return;
  }

  setRoute(ROUTES.userHub);
  loadUserTickets();
}

function updateUIAfterLogin() {
  applyUserInfo();
  routeAfterLogin();
}

async function handleLogin(event) {
  event.preventDefault();

  const email = (document.getElementById('email')?.value || '').trim();
  const senha = (document.getElementById('senha')?.value || '').trim();
  if (!email || !senha) {
    showAlert('Informe email e senha', 'error');
    return;
  }

  const res = await API.login(email, senha);
  if (!res.ok || !res.data?.user || !res.data?.token) {
    showAlert(res.error || 'Nao foi possivel fazer login', 'error');
    return;
  }

  state.user = res.data.user;
  state.role = normalizeRole(res.data.user.role);
  state.token = res.data.token;
  saveUserSession({ user: res.data.user, token: res.data.token });
  updateUIAfterLogin();
}

function handleLogout() {
  teardownChatPolling();
  state.user = null;
  state.role = null;
  state.token = null;
  state.currentTicketId = null;
  clearSession();
  setRoute(ROUTES.login);
  applyUserInfo();
}

function bindLoginEvents() {
  document.getElementById('login-form')?.addEventListener('submit', handleLogin);
  document.getElementById('logout-btn')?.addEventListener('click', handleLogout);
}

function bindUserEvents() {
  document.getElementById('ticket-form')?.addEventListener('submit', handleCreateTicket);
  document.getElementById('user-new-back')?.addEventListener('click', backToUserHub);
  document.getElementById('user-hub-new')?.addEventListener('click', openNewTicketForm);
  document.getElementById('user-send')?.addEventListener('click', sendUserMessage);
  document.getElementById('user-complete')?.addEventListener('click', markTicketComplete);
  document.getElementById('btnChamarTecnico')?.addEventListener('click', requestTechSupport);
  document.getElementById('user-chat-back')?.addEventListener('click', () => {
    teardownChatPolling();
    backToUserHub();
  });
  document.getElementById('user-ticket-search')?.addEventListener('input', event => {
    setUserTicketSearch(event.target.value);
  });

  bindEnterToSend('user-msg', sendUserMessage);

  document.querySelectorAll('.user-tab').forEach(button => {
    button.addEventListener('click', () => {
      activateTab(button, '.user-tab');
      loadUserTickets();
    });
  });
}

function bindTechEvents() {
  document.getElementById('tech-send')?.addEventListener('click', sendTechMessage);
  document.getElementById('tech-complete')?.addEventListener('click', markTicketComplete);
  document.getElementById('tech-back')?.addEventListener('click', () => {
    teardownChatPolling();
    setRoute(ROUTES.techHome);
    loadTechTickets();
  });
  document.getElementById('tech-ticket-search')?.addEventListener('input', event => {
    setTechTicketSearch(event.target.value);
  });

  bindEnterToSend('tech-msg', sendTechMessage);

  document.querySelectorAll('.tab').forEach(button => {
    button.addEventListener('click', () => {
      activateTab(button, '.tab');
      loadTechTickets();
    });
  });
}

function hydrateSession() {
  const session = loadUserSession();
  if (!session) {
    setRoute(ROUTES.login);
    return;
  }

  state.user = session.user;
  state.role = normalizeRole(session.user.role);
  state.token = session.token;
  updateUIAfterLogin();
}

async function initializeApp() {
  await loadViews();
  bindLoginEvents();
  bindUserEvents();
  bindTechEvents();
  hydrateSession();
}

document.addEventListener('DOMContentLoaded', () => {
  initializeApp().catch(error => {
    console.error(error);
    showAlert('Falha ao inicializar a interface', 'error');
  });
});
