import api from './api';

const KEY = 'repairhub.oauth.next';
export function destinoSeguro(value) {
  if (typeof value !== 'string') return null;
  if (value === '/portal' || value === '/dashboard') return value;
  return /^\/(?:seguimiento|t)\/[A-Za-z0-9-]{1,180}$/.test(value) ? value : null;
}
export function enlaceLogin(next) {
  return `/login?next=${encodeURIComponent(destinoSeguro(next) || '/portal')}`;
}
export function guardarDestinoOAuth(next) {
  try { sessionStorage.setItem(KEY, destinoSeguro(next) || 'auto'); } catch { /* no storage */ }
}
export function leerDestinoOAuth() {
  try { return destinoSeguro(sessionStorage.getItem(KEY)); } catch { return null; }
}
export function borrarDestinoOAuth() {
  try { sessionStorage.removeItem(KEY); } catch { /* no storage */ }
}
export async function destinoDespuesLogin(next) {
  const destino = destinoSeguro(next);
  if (destino) return destino;
  try {
    const { data } = await api.get('/api/establecimientos');
    const negocios = Array.isArray(data) ? data : data.data || [];
    return negocios.length ? '/dashboard' : '/portal';
  } catch {
    // El portal también ofrece acceso al panel del taller.
    return '/portal';
  }
}
