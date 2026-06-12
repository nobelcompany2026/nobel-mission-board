const STORAGE_KEY = 'nobel.missionBoard.sessionAnchor';

export function getRuntime() {
  const basePath = window.__HERMES_BASE_PATH__ || '';
  const token = window.__HERMES_SESSION_TOKEN__ || '';
  const hasHermes = Boolean(window.__HERMES_SESSION_TOKEN__ || window.__HERMES_BASE_PATH__ || window.__HERMES_PLUGINS__);
  return { basePath, token, hasHermes };
}

export function loadSessionAnchor() {
  try { return window.localStorage.getItem(STORAGE_KEY) || ''; } catch { return ''; }
}

export function saveSessionAnchor(sessionId) {
  try { if (sessionId) window.localStorage.setItem(STORAGE_KEY, sessionId); } catch {}
}

export function apiHeaders() {
  const { token } = getRuntime();
  return token ? { 'X-Hermes-Session-Token': token } : {};
}

export async function resolveLeaf(sessionId) {
  const { basePath } = getRuntime();
  if (!sessionId) return { ok: false, error: 'missing_session_id' };
  const res = await fetch(`${basePath}/api/plugins/nobel-chat/leaf?sid=${encodeURIComponent(sessionId)}`, { headers: apiHeaders() });
  return res.json();
}

export async function loadThread(sessionId) {
  const { basePath } = getRuntime();
  if (!sessionId) return { ok: false, error: 'missing_session_id' };
  const res = await fetch(`${basePath}/api/plugins/nobel-chat/thread?sid=${encodeURIComponent(sessionId)}`, { headers: apiHeaders() });
  return res.json();
}

export function wsUrl() {
  const { basePath } = getRuntime();
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${window.location.host}${basePath}/api/ws`;
}

export class HermesGateway {
  constructor() {
    this.nextId = 1;
    this.pending = new Map();
    this.ws = null;
  }
  connect() {
    if (this.ws && this.ws.readyState <= 1) return Promise.resolve(this.ws);
    const headersToken = getRuntime().token;
    // Browser WebSocket cannot set custom headers; Hermes dashboard auth is normally same-origin/session-cookie aware.
    const url = headersToken ? `${wsUrl()}?session_token=${encodeURIComponent(headersToken)}` : wsUrl();
    this.ws = new WebSocket(url);
    this.ws.addEventListener('message', (event) => this.handle(event));
    return new Promise((resolve, reject) => {
      this.ws.addEventListener('open', () => resolve(this.ws), { once: true });
      this.ws.addEventListener('error', () => reject(new Error('websocket_connect_failed')), { once: true });
    });
  }
  handle(event) {
    let msg;
    try { msg = JSON.parse(event.data); } catch { return; }
    const id = msg.id || msg.request_id;
    if (!id || !this.pending.has(id)) return;
    const { resolve, reject } = this.pending.get(id);
    this.pending.delete(id);
    if (msg.error) reject(new Error(String(msg.error)));
    else resolve(msg.result || msg.payload || msg);
  }
  async request(method, params = {}) {
    await this.connect();
    const id = String(this.nextId++);
    const payload = { id, method, params };
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify(payload));
      setTimeout(() => {
        if (this.pending.has(id)) {
          this.pending.delete(id);
          reject(new Error(`rpc_timeout:${method}`));
        }
      }, 30000);
    });
  }
  createSession() { return this.request('session.create', {}); }
  submitPrompt(sessionId, text) { return this.request('prompt.submit', { session_id: sessionId, text }); }
}

export function sessionCapabilitySummary() {
  const rt = getRuntime();
  return {
    hasHermesHost: rt.hasHermes,
    ws: '/api/ws',
    create: 'session.create',
    submit: 'prompt.submit',
    recover: ['/api/plugins/nobel-chat/leaf', '/api/plugins/nobel-chat/thread'],
  };
}
