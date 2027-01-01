// Quién puede entrar: valida el token (JWT) que deja Cloudflare Access y rechaza pedidos hechos desde otra página web.
// Lo usa src/worker.js.
// ACCESS_TEAM y ACCESS_AUD van en "vars" de wrangler.jsonc. Sin ellos nadie entra.

let certs = null, certsAt = 0;
const b64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - s.length % 4) % 4)), c => c.charCodeAt(0));
export async function accessEmail(request, env = {}) {
  const TEAM = env.ACCESS_TEAM, AUD = env.ACCESS_AUD;
  if (!TEAM || !AUD) return null;
  const c = request.headers.get('Cookie') || '';
  const jwt = request.headers.get('Cf-Access-Jwt-Assertion') || (c.match(/CF_Authorization=([^;]+)/) || [])[1];
  if (!jwt) return null;
  const [h, p, sig] = jwt.split('.');
  if (!sig) return null;
  const header = JSON.parse(new TextDecoder().decode(b64u(h))), claims = JSON.parse(new TextDecoder().decode(b64u(p)));
  if (!certs || Date.now() - certsAt > 3600e3) { certs = (await (await fetch(TEAM + '/cdn-cgi/access/certs')).json()).keys; certsAt = Date.now(); }
  const jwk = certs.find(k => k.kid === header.kid);
  if (!jwk) return null;
  const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64u(sig), new TextEncoder().encode(h + '.' + p));
  const aud = [].concat(claims.aud);
  if (!ok || header.alg !== 'RS256' || !aud.includes(AUD) || claims.iss !== TEAM || claims.exp * 1000 < Date.now()) return null;
  return claims.email || null;
}

// Otra página web abierta en el mismo teléfono no puede guardar, borrar ni gastar crédito a nombre del usuario
export function foreign(request, url) {
  if (request.method === 'GET' || request.method === 'HEAD') return false;
  const origin = request.headers.get('Origin'), site = request.headers.get('Sec-Fetch-Site');
  return (origin !== null && origin !== url.origin) || (site !== null && site !== 'same-origin');
}
