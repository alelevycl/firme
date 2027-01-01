// La app abre desde el teléfono al instante, con o sin señal, y se actualiza entera por detrás. La API siempre va a la red.
// scripts/publish-static.py cambia __BUILD__ por la huella de public/: cada publicación es una versión nueva y completa.
const V = 'firme-__BUILD__', RT = 'firme-datos', MP = 'firme-mapa';
const SHELL = ['/', '/app.js', '/styles.css', '/guia3d.js', '/cielo.css', '/manifest.webmanifest', '/logo.png?v=9', '/icons/icon-192.png?v=9'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V && k !== RT && k !== MP).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
const shell = async (req, key) => (await (await caches.open(V)).match(key, { ignoreSearch: true })) || fetch(req);
const save = async (req, r) => { if (r.ok && !r.redirected) await (await caches.open(RT)).put(req, r.clone()).catch(() => {}); return r; };
// Miniaturas y letra: no cambian, se bajan una sola vez
const once = async req => (await (await caches.open(RT)).match(req)) || save(req, await fetch(req));
// Mapa: cada cuadro visto queda 30 días en el teléfono (se ve sin señal) y después se pide de nuevo; si no hay señal, sirve el viejo
const tile = async req => {
  const c = await caches.open(MP), m = await c.match(req); if (m && Date.now() - +(m.headers.get('X-At') || 0) < 30 * 864e5) return m;
  const r = await fetch(req).catch(() => null); if (!r?.ok || r.redirected) return m || r || Response.error();
  const b = await r.blob(), n = new Response(b, { headers: { 'Content-Type': b.type || 'image/png', 'X-At': String(Date.now()) } }); await c.put(req, n.clone()).catch(() => {});
  c.keys().then(k => { if (k.length > 1500) return Promise.all(k.slice(0, k.length - 1200).map(x => c.delete(x))); }).catch(() => {});
  return n;
};
// Videos: se bajan enteros una sola vez y después salen del teléfono. Safari los pide por partes (Range), así que se corta el pedazo que pide.
// Dos pedidos del mismo video a la vez comparten una sola descarga. Si algo falla (login vencido, video que no está), va a la red como siempre.
// Solo con copias propias de los videos (binding MEDIA); si las tienes, cambia también OWN_VIDEOS en app.js. Los de MoveKit se ven directo desde su sitio.
const OWN_VIDEOS = false;
const vids = new Map();
const video = async path => {
  const hit = await (await caches.open(RT)).match(path); if (hit) return hit.blob();
  if (!vids.has(path)) vids.set(path, fetch(path).then(async r => {
    if (r.status !== 200 || r.redirected || !(r.headers.get('Content-Type') || '').startsWith('video/')) throw new Error('sin video');
    const b = await r.blob();
    await (await caches.open(RT)).put(path, new Response(b, { headers: { 'Content-Type': 'video/mp4', 'Content-Length': String(b.size) } })).catch(() => {});
    return b;
  }).finally(() => vids.delete(path)));
  return vids.get(path);
};
const clip = (b, range) => {
  const h = { 'Content-Type': 'video/mp4', 'Accept-Ranges': 'bytes' }, m = (range || '').match(/^bytes=(\d*)-(\d*)$/);
  if (!m || !(m[1] || m[2])) return new Response(b, { headers: { ...h, 'Content-Length': String(b.size) } });
  const from = m[1] ? +m[1] : Math.max(0, b.size - +m[2]), to = m[1] && m[2] ? Math.min(+m[2], b.size - 1) : b.size - 1;
  if (from > to) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${b.size}` } });
  return new Response(b.slice(from, to + 1, 'video/mp4'), { status: 206, headers: { ...h, 'Content-Length': String(to - from + 1), 'Content-Range': `bytes ${from}-${to}/${b.size}` } });
};
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url), p = u.pathname;
  if (q.method !== 'GET') return;
  if (u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com') { e.respondWith(once(q)); return; }
  if (u.origin !== location.origin || p.startsWith('/api') || p.startsWith('/cdn-cgi')) return;
  if (p.endsWith('.mp4') && !OWN_VIDEOS) return;
  if (p.startsWith('/mk/') && p.endsWith('.mp4')) { e.respondWith(video(p).then(b => clip(b, q.headers.get('Range')), () => fetch(q))); return; }
  if (q.mode === 'navigate') { if (p === '/' && !u.searchParams.has('entrar')) e.respondWith(shell(q, '/')); return; }
  if (p.startsWith('/mk/')) { e.respondWith(once(q)); return; }
  if (p.startsWith('/mapa/') || p.startsWith('/relieve/')) { e.respondWith(tile(q)); return; }
  // Catálogo: el guardado al tiro, y el nuevo queda para la próxima
  if (p === '/catalog.json') { const net = fetch(q).then(r => save(q, r)); e.waitUntil(net.catch(() => {})); e.respondWith(caches.open(RT).then(c => c.match(q)).then(m => m || net)); return; }
  if (SHELL.some(s => s.split('?')[0] === p)) e.respondWith(shell(q, p));
});
