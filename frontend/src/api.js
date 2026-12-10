const isLocalHost =
  typeof window !== 'undefined' &&
  ['localhost', '127.0.0.1'].includes(window.location.hostname);

const DEFAULT_RENDER_URL = 'https://civicline.onrender.com';
const rawApiUrl = (
  import.meta.env.VITE_API_URL || (isLocalHost ? '' : DEFAULT_RENDER_URL)
)
  .trim()
  .replace(/\/$/, '');
const API_BASE = rawApiUrl ? `${rawApiUrl}/api` : '/api';

async function fetchJson(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`API ${path} failed (${res.status}): ${text}`);
  }
  return res.json();
}

export const api = {
  health: () => fetchJson('/health'),
  overview: () => fetchJson('/overview'),
  insights: () => fetchJson('/insights'),
  agencies: () => fetchJson('/agencies'),
  boroughs: () => fetchJson('/boroughs'),
  channels: () => fetchJson('/channels'),
  complaints: () => fetchJson('/complaints'),
  timeseries: () => fetchJson('/timeseries'),
  mapPoints: () => fetchJson('/map-points'),
  recommendations: () => fetchJson('/recommendations'),
  explorer: (params) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') qs.set(k, String(v));
    });
    return fetchJson(`/explorer?${qs.toString()}`);
  },
  triageOptions: () => fetchJson('/triage/options'),
  runTriage: (payload) =>
    fetchJson('/demo/triage', { method: 'POST', body: JSON.stringify(payload) }),
  listTickets: () => fetchJson('/demo/tickets'),
  updateTicketStatus: (id, status) =>
    fetchJson(`/demo/tickets/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  deleteTicket: (id) =>
    fetchJson(`/demo/tickets/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};
