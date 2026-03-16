export const ROUTES = {
  login: 'login',
  userHub: 'user-hub',
  userNew: 'user-new',
  userChat: 'user-chat',
  techHome: 'tech-home',
  techChat: 'tech-chat',
  admin: 'admin-metrics'
};

const STORAGE_KEYS = {
  user: 'sessionUser'
};

const VIEW_FILES = [
  'login',
  'user-new',
  'user-hub',
  'user-chat',
  'tech-home',
  'tech-chat',
  'admin-metrics'
];

export const state = {
  user: null,
  role: null,
  currentTicketId: null,
  messageTimer: null
};

export function normalizeRole(role) {
  return (role || '').toString().trim().toLowerCase();
}

export function saveUserSession(user) {
  if (user) {
    localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(user));
  }
}

export function loadUserSession() {
  const raw = localStorage.getItem(STORAGE_KEYS.user);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function clearSession() {
  localStorage.removeItem(STORAGE_KEYS.user);
}

export function authHeaders(withJson = true) {
  const headers = {};
  if (withJson) headers['Content-Type'] = 'application/json';

  if (state.user) {
    const userId = state.user.id ?? state.user.Id ?? state.user.userId;
    const role = normalizeRole(state.role || state.user.role || state.user.Role);
    if (userId) headers['x-user-id'] = String(userId);
    if (role) headers['x-user-role'] = role;
  }

  return headers;
}

export function showAlert(text, type = 'info') {
  if (window.Swal) {
    Swal.fire({
      toast: true,
      position: 'top-end',
      timer: 3000,
      showConfirmButton: false,
      icon: type,
      title: text
    });
  } else {
    console.log(`[${type}] ${text}`);
  }

  applyUserInfo();
}

export function teardownChatPolling() {
  if (state.messageTimer) {
    clearInterval(state.messageTimer);
    state.messageTimer = null;
  }
}

export async function loadViews() {
  const outlet = document.getElementById('route-outlet');
  if (!outlet) return;

  const views = await Promise.all(
    VIEW_FILES.map(async view => {
      const response = await fetch(`views/${view}.html`);
      if (!response.ok) {
        throw new Error(`Falha ao carregar a tela ${view}`);
      }
      return response.text();
    })
  );

  outlet.innerHTML = views.join('\n');
}

export function setRoute(route) {
  document.querySelectorAll('section[data-route]').forEach(section => {
    section.classList.add('hidden');
  });

  const target = document.querySelector(`section[data-route="${route}"]`);
  if (target) target.classList.remove('hidden');
}

export function applyUserInfo() {
  const who = document.getElementById('who');
  if (who && state.user) {
    const name = state.user.name || state.user.nome || state.user.email;
    who.textContent = `${name} - ${state.role || 'user'}`;
  }
}
