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
  session: 'sessionData'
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
  token: null,
  currentTicketId: null,
  messageTimer: null
};

export function normalizeRole(role) {
  return (role || '').toString().trim().toLowerCase();
}

export function saveUserSession(session) {
  if (session?.user && session?.token) {
    localStorage.setItem(STORAGE_KEYS.session, JSON.stringify(session));
  }
}

export function loadUserSession() {
  const raw = localStorage.getItem(STORAGE_KEYS.session);
  if (!raw) return null;
  try {
    const session = JSON.parse(raw);
    if (!session?.user || !session?.token) {
      return null;
    }
    return session;
  } catch {
    return null;
  }
}

export function clearSession() {
  localStorage.removeItem(STORAGE_KEYS.session);
}

export function authHeaders(withJson = true) {
  const headers = {};
  if (withJson) headers['Content-Type'] = 'application/json';

  if (state.token) {
    headers.Authorization = `Bearer ${state.token}`;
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
