// Mi gimnasio: API + archivos estáticos en un solo Worker de Cloudflare.
// Base de datos: D1 (binding DB). Acceso: Cloudflare Access con código por correo ("Código por correo").
// Access está delante del Worker; aquí además se valida su token (JWT) para no depender solo de la configuración.

import { readPlate, talk, hear, PlateError, CATS, sentFoods } from './plate.js';
import { sha256 } from './salud-datos.js';
import { accessEmail, foreign } from './acceso.js';

const PUBLIC = new Set(['/manifest.webmanifest', '/sw.js']);

// Qué puede cargar la app. Si suma un dominio nuevo, hay que anotarlo aquí o el teléfono lo bloquea.
// script-src no lleva 'unsafe-inline': un texto con código escondido no se ejecuta. Por eso no se usan onclick= ni onchange= en el HTML.
// connect-src incluye las fuentes y MoveKit porque sw.js los descarga con fetch.
const MOVEKIT = 'https://previews.movekit.com', FONTS = 'https://fonts.googleapis.com https://fonts.gstatic.com';
const SECURITY = {
  'Content-Security-Policy': [
    "default-src 'none'", "script-src 'self' https://cdn.jsdelivr.net/npm/three@0.182.0/build/", "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com", 'font-src https://fonts.gstatic.com',
    `img-src 'self' data: blob: ${MOVEKIT}`, `media-src 'self' data: blob: ${MOVEKIT}`, `connect-src 'self' ${FONTS} ${MOVEKIT}`,
    "manifest-src 'self'", "worker-src 'self'", "base-uri 'none'", "form-action 'self'", "frame-ancestors 'none'"].join('; '),
  'X-Frame-Options': 'DENY',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Strict-Transport-Security': 'max-age=31536000',
  'Permissions-Policy': 'geolocation=(), payment=(), usb=(), microphone=(self), camera=(self)',
};

export default {
  async fetch(request, env) {
    const res = await handle(request, env), out = new Response(res.body, res);
    for (const [k, v] of Object.entries(SECURITY)) out.headers.set(k, v);
    return out;
  },
};

async function handle(request, env) {
  const url = new URL(request.url);
  const path = url.pathname;
  try {
    if (env.DEMO === '1') return await demo(request, env, url, path);
    const email = env.LOCAL_DEV === '1' ? 'local@dev' : await accessEmail(request, env).catch(() => null);
    if (!email && !PUBLIC.has(path) && !path.startsWith('/icons/')) {
      return path.startsWith('/api/') ? json({ error: 'no autorizado' }, 401) : new Response('Necesitas entrar con tu correo.', { status: 403 });
    }
    // 400 y no 403: la app lee el 403 como sesión vencida
    if (foreign(request, url)) return json({ error: 'pedido de otro sitio' }, 400);
    if (path.startsWith('/api/')) return await api(request, env, url);
    if (path === '/catalog.json') return catalog(request);
    if (path.startsWith('/mk/')) return media(request, env, path);
    if (/^\/(mapa|satelite|relieve)\//.test(path)) return tile(path);
    return env.ASSETS ? env.ASSETS.fetch(request) : serveStatic(path, env);
  } catch (e) {
    console.error(e); return json({ error: 'error interno' }, 500);
  }
}

/* ---------- catálogo MoveKit (CC BY 4.0) ---------- */
// Se arma desde la base pública de MoveKit en jsDelivr y queda en caché un día.
const MK = 'https://cdn.jsdelivr.net/gh/movekit-dev/exercise-database@main/data/';
async function catalog(request) {
  const cache = caches.default, key = new Request(new URL('/catalog.json?v=1', request.url));
  const hit = await cache.match(key);
  if (hit) return hit;
  const [exr, esr] = await Promise.all([fetch(MK + 'exercises.json'), fetch(MK + 'i18n/es.json')]);
  if (!exr.ok || !esr.ok) return json({ error: 'No se pudo leer MoveKit' }, 502);
  const ex = (await exr.json()).exercises, es = await esr.json();
  const { muscles: M = {}, equipment: E = {}, movementPatterns: P = {}, difficulties: D = {} } = es;
  const tr = (map, a) => (a || []).map(x => map[x] || x);
  const out = ex.map(x => { const t = es.exercises?.[x.slug] || {}; return {
    s: x.slug, n: t.name || x.name, en: x.name, a: [...(t.aliases || []), ...(x.aliases || [])].join(' '),
    p: tr(M, x.primaryMuscles), sm: tr(M, x.secondaryMuscles), eq: tr(E, x.equipment), mp: tr(P, x.movementPattern),
    d: D[x.difficulty] || x.difficulty || '', u: !!x.isUnilateral, desc: t.description || '' }; });
  out.sort((a, b) => a.n.localeCompare(b.n, 'es'));
  const res = new Response(JSON.stringify({ license: 'CC BY 4.0 · MoveKit, https://movekit.com', exercises: out }), {
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=86400' } });
  await cache.put(key, res.clone());
  return res;
}

/* ---------- mapa ---------- */
// Los cuadros del mapa pasan por aquí: OpenStreetMap ve al Worker, nunca el teléfono ni la dirección del usuario, y la ruta no sale de la base.
// Sus reglas (operations.osmfoundation.org/policies/tiles): nombre propio en User-Agent, guardar los cuadros 7 días o más, no bajar zonas por adelantado y mostrar el crédito.
// El cerro en 3D usa dos fuentes: altura de Terrain Tiles (AWS) y foto satelital de Esri World Imagery, con su crédito a la vista.
const TILES = {
  mapa: [18, 604800, (z, x, y) => `https://tile.openstreetmap.org/${z}/${x}/${y}.png`],
  relieve: [14, 2592000, (z, x, y) => `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`],
  satelite: [17, 86400, (z, x, y) => `https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${x}?blankTile=false`],
};
async function tile(path) {
  const m = path.match(/^\/(mapa|satelite|relieve)\/(\d{1,2})\/(\d{1,6})\/(\d{1,6})\.(?:png|jpg)$/), [top, age, url] = m ? TILES[m[1]] : [-1], z = m ? +m[2] : 99;
  if (z > top || +m[3] >= 2 ** z || +m[4] >= 2 ** z) return new Response('No encontrado', { status: 404 });
  const r = await fetch(url(z, +m[3], +m[4]), { headers: { 'User-Agent': 'FIRME/1.0 (personal training app)' }, cf: { cacheEverything: true } }).catch(() => null), type = r?.headers.get('Content-Type') || '';
  if (!r?.ok || !/^image\/(png|jpeg)/.test(type)) return new Response('Sin mapa', { status: 502, headers: { 'Cache-Control': 'no-store' } });
  return new Response(r.body, { headers: { 'Content-Type': type, 'Cache-Control': `private, max-age=${age}` } });
}

/* ---------- archivos estáticos ---------- */
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', webmanifest: 'application/manifest+json', png: 'image/png', ico: 'image/x-icon' };
// Sin binding ASSETS, los archivos de public/ se leen de la tabla static_files de D1 (ver scripts/publish-static.py).
async function serveStatic(path, env) {
  const ic = path.match(/^\/icons\/(?:icon-(\d+)|apple-touch-icon)\.png$/);
  // Ícono APEX: PNG guardado en static_files como base64; si no está, se dibuja el de la mancuerna
  if (ic) { const png = await env.DB.prepare('SELECT body FROM static_files WHERE path = ?').bind(path).first();
    if (png?.body?.startsWith('b64:')) return new Response(Uint8Array.from(atob(png.body.slice(4)), c => c.charCodeAt(0)), { headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=86400' } }); }
  if (ic) return new Response(await iconPng(+(ic[1] || 180)), { headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=604800' } });
  if (path === '/') path = '/index.html';
  const f = await env.DB.prepare('SELECT body FROM static_files WHERE path = ?').bind(path).first();
  if (!f) return new Response('No encontrado', { status: 404 });
  if (f.body.startsWith('parts:')) { const n = +f.body.slice(6), rs = await env.DB.prepare('SELECT path, body FROM static_files WHERE path > ? AND path < ? ORDER BY path').bind(path + '#', path + '#~').all();
    if (rs.results.length !== n) return new Response('Archivo incompleto', { status: 503 }); f.body = rs.results.map(r => r.body).join(''); }
  const ext = path.split('.').pop();
  if (f.body.startsWith('b64:')) return new Response(Uint8Array.from(atob(f.body.slice(4)), c => c.charCodeAt(0)), { headers: { 'Content-Type': TYPES[ext] || 'application/octet-stream', 'Cache-Control': 'public, max-age=86400' } });
  return new Response(f.body, { headers: { 'Content-Type': TYPES[ext] || 'application/octet-stream', 'Cache-Control': ext === 'png' || ext === 'ico' ? 'public, max-age=604800' : 'no-cache' } });
}

/* ---------- ícono de la app (PNG dibujado en el Worker: mancuerna naranja sobre fondo oscuro) ---------- */
const CRC = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc32 = b => { let c = 0xffffffff; for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
async function iconPng(n) {
  n = Math.min(Math.max(n || 192, 16), 512);
  // Rectángulos de la mancuerna en una grilla de 24 (igual que el ícono de Rutinas)
  const R = [[2, 10, 4, 14], [4, 8, 6, 16], [6, 6, 9, 18], [9, 11, 15, 13], [15, 6, 18, 18], [18, 8, 20, 16], [20, 10, 22, 14]];
  const sc = 0.62, off = n * (1 - sc) / 2, u = n / 24 * sc, rad = u * 0.6;
  const inside = (x, y) => R.some(([a, b, c, d]) => { const x0 = off + a * u, y0 = off + b * u, x1 = off + c * u, y1 = off + d * u;
    if (x < x0 || x > x1 || y < y0 || y > y1) return false;
    const cx = Math.min(Math.max(x, x0 + rad), x1 - rad), cy = Math.min(Math.max(y, y0 + rad), y1 - rad);
    return (x - cx) ** 2 + (y - cy) ** 2 <= rad * rad; });
  const raw = new Uint8Array(n * (n * 3 + 1));
  for (let y = 0; y < n; y++) { raw[y * (n * 3 + 1)] = 0;
    for (let x = 0; x < n; x++) { let h = 0; for (const [dx, dy] of [[.25, .25], [.75, .25], [.25, .75], [.75, .75]]) h += inside(x + dx, y + dy) ? 1 : 0; h /= 4;
      const i = y * (n * 3 + 1) + 1 + x * 3; raw[i] = 12 + (255 - 12) * h; raw[i + 1] = 13 + (90 - 13) * h; raw[i + 2] = 15 + (31 - 15) * h; } }
  const z = new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());
  const chunk = (type, data) => { const out = new Uint8Array(12 + data.length), dv = new DataView(out.buffer);
    dv.setUint32(0, data.length); out.set(new TextEncoder().encode(type), 4); out.set(data, 8); dv.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length))); return out; };
  const ihdr = new Uint8Array(13), dv = new DataView(ihdr.buffer); dv.setUint32(0, n); dv.setUint32(4, n); ihdr.set([8, 2, 0, 0, 0], 8);
  const parts = [new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', z), chunk('IEND', new Uint8Array())];
  return new Blob(parts).arrayBuffer();
}

/* ---------- helpers ---------- */
function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers } });
}
const id = () => crypto.randomUUID().slice(0, 8);
const num = v => (v === '' || v === null || v === undefined || isNaN(+v)) ? null : +v;
const KINDS = ['fuerza', 'asistida', 'cardio', 'tiempo'];
async function logChange(env, kind, ref, payload) {
  await env.DB.prepare('INSERT INTO changes (kind, ref, payload) VALUES (?, ?, ?)').bind(kind, ref ?? null, payload ? JSON.stringify(payload) : null).run();
}

/* ---------- API ---------- */
const brief = foods => (foods || []).map(f => ({ name: f.name, grams: f.grams, kcal: f.kcal, sure: f.sure, basis: f.basis }));
const foodQueries = DB => [
  DB.prepare('SELECT id, date, meal, name, qty, kcal, protein, carbs, fat, menu_id, portions FROM food_logs ORDER BY date, position, created_at'),
  DB.prepare('SELECT date, kcal, protein, spend FROM food_goals ORDER BY date'),
  DB.prepare('SELECT id, name, cat, qty, kcal, protein, carbs, fat FROM food_menu WHERE archived = 0 ORDER BY name'),
  DB.prepare('SELECT id, text FROM food_facts ORDER BY updated_at DESC'),
];
// Lo que Claude recibe al calcular: la lista de comidas y lo que el usuario ya le ha contado
const knownQueries = DB => [
  DB.prepare('SELECT id, name FROM food_menu WHERE archived = 0 ORDER BY name LIMIT 200'),
  DB.prepare('SELECT id, text FROM food_facts ORDER BY updated_at DESC LIMIT 100'),
];
async function api(request, env, url) {
  const DB = env.DB;
  const p = url.pathname.replace(/^\/api/, '');
  const m = request.method;
  const body = ['POST', 'PUT', 'PATCH'].includes(m) ? await request.json().catch(() => ({})) : null;
  let r;

  // Todo lo que la app necesita al abrir
  if (p === '/state' && m === 'GET') {
    const [routines, exercises, plan, sessions, sets, days, opens, body, groups, foods, goals, menu, facts] = await DB.batch([
      DB.prepare('SELECT * FROM routines WHERE archived = 0 ORDER BY position, created_at'),
      DB.prepare('SELECT * FROM routine_exercises ORDER BY routine_id, position'),
      DB.prepare('SELECT * FROM plan'),
      DB.prepare('SELECT * FROM sessions ORDER BY date'),
      DB.prepare('SELECT * FROM set_logs'),
      DB.prepare("SELECT * FROM day_overrides WHERE date >= date('now', '-7 days')"),
      DB.prepare('SELECT day, COUNT(*) AS n FROM app_opens GROUP BY day'),
      DB.prepare('SELECT date, key, value FROM body_metrics ORDER BY date'),
      DB.prepare('SELECT * FROM routine_groups ORDER BY position, created_at'),
      ...foodQueries(DB),
    ]);
    return json({ routines: routines.results, exercises: exercises.results, plan: plan.results, sessions: sessions.results, sets: sets.results, days: days.results, opens: opens.results, body: body.results, groups: groups.results, foods: foods.results, goals: goals.results, menu: menu.results, facts: facts.results, ai: !!env.ANTHROPIC_API_KEY });
  }

  // Comidas, techo de calorías y lista de comidas. La lista y el techo se editan desde el chat, directo en la base de datos.
  if (p === '/food' && m === 'GET') {
    const [foods, goals, menu, facts] = await DB.batch(foodQueries(DB));
    return json({ foods: foods.results, goals: goals.results, menu: menu.results, facts: facts.results, ai: !!env.ANTHROPIC_API_KEY });
  }
  // Anotar una comida elegida en la app. El id viene del teléfono (día, momento y comida), así reintentar no duplica.
  if ((r = p.match(/^\/food\/([\w-]{1,80})$/)) && m === 'PUT') {
    const pos = v => { const n = num(v); return n !== null && n >= 0 && isFinite(n) ? n : null; };
    const name = String(body.name || '').trim().slice(0, 120), kcal = pos(body.kcal), portions = pos(body.portions);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(body.date || '') || !['desayuno', 'almuerzo', 'once', 'cena', 'snack'].includes(body.meal) || !name || kcal === null || !portions) return json({ error: 'comida no válida' }, 400);
    await DB.prepare(`INSERT INTO food_logs (id, date, meal, name, qty, kcal, protein, carbs, fat, menu_id, portions) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET name = excluded.name, qty = excluded.qty, kcal = excluded.kcal, protein = excluded.protein, carbs = excluded.carbs, fat = excluded.fat, portions = excluded.portions`)
      .bind(r[1], body.date, body.meal, name, String(body.qty || '').slice(0, 120), kcal, pos(body.protein), pos(body.carbs), pos(body.fat), body.menu_id ? String(body.menu_id).slice(0, 40) : null, portions).run();
    await logChange(env, 'food.save', r[1], body);
    return json({ ok: true });
  }
  if (r && m === 'DELETE') {
    const old = await DB.prepare('SELECT * FROM food_logs WHERE id = ?').bind(r[1]).first();
    await DB.prepare('DELETE FROM food_logs WHERE id = ?').bind(r[1]).run();
    if (old) await logChange(env, 'food.delete', r[1], old);
    return json({ ok: true });
  }

  // Foto del plato: devuelve la estimación para que el usuario la corrija. Aquí no se anota nada.
  if (p === '/food/photo' && m === 'POST') {
    const [menu, facts] = (await DB.batch(knownQueries(DB))).map(x => x.results);
    try {
      const out = await readPlate(env, { images: Array.isArray(body.images) ? body.images : body.data ? [body.data] : [], hint: String(body.hint || '').trim().slice(0, 12000), previous: sentFoods(body.previous), menu, facts });
      await logChange(env, 'food.photo', null, { ...out.usage, foods: brief(out.foods) }); // queda lo estimado, para revisar cálculos raros
      return json(out, out.error ? 502 : 200);
    } catch (e) {
      if (e instanceof PlateError) return json({ error: e.message }, e.status);
      throw e;
    }
  }
  // Preguntas a Claude sobre la comida que está en pantalla. No anota nada: la conversación no se guarda.
  if (p === '/food/chat' && m === 'POST') {
    const date = /^\d{4}-\d{2}-\d{2}$/.test(body.date || '') ? body.date : '';
    const [menu, facts, eaten, goal] = (await DB.batch([
      ...knownQueries(DB),
      DB.prepare('SELECT COUNT(*) AS n, COALESCE(SUM(kcal), 0) AS kcal, COALESCE(SUM(protein), 0) AS protein FROM food_logs WHERE date = ?').bind(date),
      DB.prepare('SELECT kcal, protein FROM food_goals WHERE date <= ? ORDER BY date DESC LIMIT 1').bind(date),
    ])).map(x => x.results);
    const day = `Totales de ese día, sin contar esta comida: ${Math.round(eaten[0].kcal)} kcal y ${Math.round(eaten[0].protein)} g de proteína en ${eaten[0].n} alimentos anotados.${goal[0] ? ` Techo diario: ${goal[0].kcal} kcal.${goal[0].protein ? ` Meta de proteína: ${goal[0].protein} g.` : ''}` : ''}`;
    try {
      const out = await talk(env, { images: Array.isArray(body.images) ? body.images : [], hint: String(body.hint || '').trim().slice(0, 12000), foods: sentFoods(body.foods), chat: Array.isArray(body.chat) ? body.chat : [], day, menu, facts });
      await logChange(env, 'food.chat', null, { ...out.usage, foods: brief(out.foods) });
      return json(out, out.error ? 502 : 200);
    } catch (e) {
      if (e instanceof PlateError) return json({ error: e.message }, e.status);
      throw e;
    }
  }
  // Audio con lo que el usuario comió: vuelve como texto para corregirlo antes de calcular. No anota nada ni guarda el audio.
  if (p === '/food/audio' && m === 'POST') {
    try {
      const out = await hear(env, body.data);
      await logChange(env, 'food.audio', null, { seconds: out.seconds });
      return json({ text: out.text });
    } catch (e) {
      if (e instanceof PlateError) return json({ error: e.message }, e.status);
      throw e;
    }
  }
  // Guardar en la lista una comida que salió de una foto o un audio. No pisa las que ya existen.
  if ((r = p.match(/^\/menu\/([\w-]{1,40})$/)) && m === 'PUT') {
    const pos = v => { const n = num(v); return n !== null && n >= 0 && isFinite(n) ? n : null; };
    const name = String(body.name || '').trim().slice(0, 120), kcal = pos(body.kcal);
    if (!name || kcal === null || !CATS.includes(body.cat)) return json({ error: 'comida no válida' }, 400);
    await DB.prepare('INSERT INTO food_menu (id, name, cat, qty, kcal, protein, carbs, fat) VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO NOTHING')
      .bind(r[1], name, body.cat, String(body.qty || '').slice(0, 120), kcal, pos(body.protein), pos(body.carbs), pos(body.fat)).run();
    await logChange(env, 'menu.add', r[1], body);
    return json({ ok: true });
  }

  // Datos del usuario para las próximas estimaciones. El id viene del teléfono, así reintentar no duplica.
  if ((r = p.match(/^\/fact\/([\w-]{1,60})$/)) && m === 'PUT') {
    const text = String(body.text || '').trim().slice(0, 200);
    if (!text) return json({ error: 'dato vacío' }, 400);
    await DB.prepare("INSERT INTO food_facts (id, text) VALUES (?, ?) ON CONFLICT(id) DO UPDATE SET text = excluded.text, updated_at = datetime('now')").bind(r[1], text).run();
    await logChange(env, 'fact.save', r[1], { text });
    return json({ ok: true });
  }
  if (r && m === 'DELETE') {
    await DB.prepare('DELETE FROM food_facts WHERE id = ?').bind(r[1]).run();
    await logChange(env, 'fact.delete', r[1]);
    return json({ ok: true });
  }

  // Apple Health: los datos entran por otro Worker (src/salud.js); aquí el usuario los ve y crea la clave de envío
  if (p === '/health' && m === 'GET') {
    if (await DB.prepare("SELECT 1 FROM app_flags WHERE key = 'salud' AND value = 'off'").first()) return json({ off: true });
    const [daily, workouts, link, weight, routes] = await DB.batch([
      DB.prepare("SELECT date, key, value FROM health_daily WHERE date >= date('now', '-180 days') OR key = 'vo2' ORDER BY date"),
      DB.prepare("SELECT id, date, name, start, minutes, kcal, km, hr_avg, hr_max, CASE WHEN EXISTS (SELECT 1 FROM health_pulse p WHERE p.workout_id = health_workouts.id) THEN updated_at END pulse FROM health_workouts ORDER BY start DESC"),
      DB.prepare('SELECT created_at, last_at, last_ok, last_note FROM health_link WHERE id = 1'),
      DB.prepare("SELECT date, value FROM body_metrics WHERE key = 'peso' ORDER BY date"),
      DB.prepare('SELECT workout_id id, up, down, alt_min, alt_max, moving, temp, humidity, effort, mini, updated_at FROM health_routes'),
    ]);
    return json({ daily: daily.results, workouts: workouts.results, link: link.results[0] || null, weight: weight.results, routes: routes.results });
  }
  // La app abierta pregunta esto cada pocos segundos para saber si llegó un envío nuevo: lee una sola fila
  if (p === '/health/last' && m === 'GET') return json({ link: await DB.prepare('SELECT last_at, last_ok, last_note FROM health_link WHERE id = 1').first() });
  // Pulso dentro de los entrenamientos de un día; va aparte porque son cientos de filas y solo lo usa la pantalla de la sesión
  if ((r = p.match(/^\/pulse\/(\d{4}-\d{2}-\d{2})$/)) && m === 'GET') {
    const { results } = await DB.prepare("SELECT p.workout_id, p.at, p.avg, p.max FROM health_pulse p JOIN health_workouts w ON w.id = p.workout_id WHERE w.date = ? AND p.avg IS NOT NULL AND NOT EXISTS (SELECT 1 FROM app_flags WHERE key = 'salud' AND value = 'off') ORDER BY p.at").bind(r[1]).all();
    return json({ pulse: results });
  }
  // Una salida con su ruta y su pulso (pantalla #/ruta/<id>)
  if ((r = p.match(/^\/route\/([^/]{1,200})$/)) && m === 'GET') {
    let wid; try { wid = decodeURIComponent(r[1]); } catch (e) { return json({ error: 'salida no válida' }, 400); }
    const [ro, pu] = await DB.batch([
      DB.prepare("SELECT start, points FROM health_routes WHERE workout_id = ? AND NOT EXISTS (SELECT 1 FROM app_flags WHERE key = 'salud' AND value = 'off')").bind(wid),
      DB.prepare('SELECT at, avg, max FROM health_pulse WHERE workout_id = ? AND avg IS NOT NULL ORDER BY at').bind(wid)]);
    if (!ro.results[0]) return json({ error: 'sin ruta' }, 404);
    const t0 = Date.parse(ro.results[0].start);
    return json({ points: JSON.parse(ro.results[0].points), pulse: pu.results.map(x => [Math.round((Date.parse(x.at) - t0) / 1000), Math.round(x.avg), Math.round(x.max ?? x.avg)]) });
  }
  if (p === '/health/key' && m === 'POST') {
    // Se muestra una sola vez y solo se guarda su huella. Crear otra deja sin efecto la anterior.
    const key = 'firme_' + [...crypto.getRandomValues(new Uint8Array(24))].map(b => b.toString(16).padStart(2, '0')).join('');
    await DB.prepare("INSERT INTO health_link (id, key_hash) VALUES (1, ?) ON CONFLICT(id) DO UPDATE SET key_hash = excluded.key_hash, created_at = datetime('now'), last_at = NULL, last_ok = NULL, last_note = NULL").bind(await sha256(key)).run();
    await logChange(env, 'health.key');
    return json({ key });
  }
  // Techo de calorías que el usuario acepta en la app a partir de su gasto medido. Rige desde ese día.
  if (p === '/goal' && m === 'PUT') {
    const kcal = num(body.kcal), spend = num(body.spend), protein = num(body.protein);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(body.date || '') || !(kcal >= 1200 && kcal <= 6000) || !(spend >= kcal && spend <= 9000)) return json({ error: 'techo no válido' }, 400);
    await DB.prepare('INSERT INTO food_goals (date, kcal, protein, spend) VALUES (?, ?, ?, ?) ON CONFLICT(date) DO UPDATE SET kcal = excluded.kcal, protein = excluded.protein, spend = excluded.spend').bind(body.date, kcal, protein, spend).run();
    await logChange(env, 'goal.save', body.date, body);
    return json({ ok: true });
  }
  if (p === '/health/key' && m === 'DELETE') {
    await DB.prepare('DELETE FROM health_link').run();
    await logChange(env, 'health.off');
    return json({ ok: true });
  }

  // Fotos de progreso: privadas, nunca en la demo
  if (p === '/photos' && m === 'GET') {
    const rs = await DB.prepare('SELECT id, date, view, created_at FROM body_photos ORDER BY date, created_at').all();
    return json({ photos: rs.results });
  }
  if (p === '/photos' && m === 'POST') {
    const view = ['frente', 'perfil'].includes(body.view) ? body.view : null, date = /^\d{4}-\d{2}-\d{2}$/.test(body.date || '') ? body.date : null;
    const b64 = String(body.data || '').replace(/^data:image\/\w+;base64,/, '');
    if (!view || !date || !b64 || b64.length > 1900000) return json({ error: 'foto no válida' }, 400);
    const bytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
    if (!(bytes[0] === 0xff && bytes[1] === 0xd8)) return json({ error: 'solo JPEG' }, 400);
    const pid = id();
    await DB.prepare('INSERT INTO body_photos (id, date, view, mime, data) VALUES (?, ?, ?, ?, ?)').bind(pid, date, view, 'image/jpeg', bytes.buffer).run();
    await logChange(env, 'photo.add', pid, { date, view, bytes: bytes.length });
    return json({ id: pid });
  }
  if ((r = p.match(/^\/photos\/([\w-]+)$/))) {
    if (m === 'GET') {
      const row = await DB.prepare('SELECT mime, data FROM body_photos WHERE id = ?').bind(r[1]).first();
      if (!row) return json({ error: 'no existe' }, 404);
      return new Response(new Uint8Array(row.data), { headers: { 'Content-Type': row.mime, 'Cache-Control': 'private, max-age=31536000, immutable' } });
    }
    if (m === 'DELETE') { await DB.prepare('DELETE FROM body_photos WHERE id = ?').bind(r[1]).run(); await logChange(env, 'photo.delete', r[1]); return json({ ok: true }); }
  }

  // Grupos de rutinas: solo uno activo
  if (p === '/groups' && m === 'POST') {
    const gid = id();
    const pos = (await DB.prepare('SELECT COALESCE(MAX(position), -1) + 1 AS n FROM routine_groups').first()).n;
    await DB.prepare('INSERT INTO routine_groups (id, name, position, active) VALUES (?, ?, ?, 0)').bind(gid, String(body.name || 'Nuevo grupo').slice(0, 60), pos).run();
    await logChange(env, 'group.create', gid, body);
    return json({ id: gid });
  }
  if ((r = p.match(/^\/groups\/([\w-]+)$/)) && m === 'PUT') {
    const st = [];
    if (body.name) st.push(DB.prepare("UPDATE routine_groups SET name = ?, updated_at = datetime('now') WHERE id = ?").bind(String(body.name).slice(0, 60), r[1]));
    if (body.active) st.push(DB.prepare("UPDATE routine_groups SET active = CASE WHEN id = ? THEN 1 ELSE 0 END, updated_at = datetime('now')").bind(r[1]));
    if (st.length) await DB.batch(st);
    await logChange(env, 'group.update', r[1], body);
    return json({ ok: true });
  }

  // Rutinas
  if (p === '/routines' && m === 'POST') {
    const rid = id();
    const pos = (await DB.prepare('SELECT COALESCE(MAX(position), -1) + 1 AS n FROM routines').first()).n;
    const gid = body.group_id || (await DB.prepare('SELECT id FROM routine_groups WHERE active = 1').first())?.id || 'g1';
    await DB.prepare('INSERT INTO routines (id, name, sub, color, position, group_id) VALUES (?, ?, ?, ?, ?, ?)').bind(rid, body.name || 'Nueva rutina', body.sub || '', body.color || '#ff5a1f', pos, gid).run();
    await logChange(env, 'routine.create', rid, body);
    return json({ id: rid });
  }
  if ((r = p.match(/^\/routines\/([\w-]+)$/))) {
    if (m === 'PUT') {
      await DB.prepare("UPDATE routines SET name = COALESCE(?, name), sub = COALESCE(?, sub), color = COALESCE(?, color), updated_at = datetime('now') WHERE id = ?")
        .bind(body.name ?? null, body.sub ?? null, body.color ?? null, r[1]).run();
      await logChange(env, 'routine.update', r[1], body);
      return json({ ok: true });
    }
    if (m === 'DELETE') {
      // Se archiva para no perder el historial
      await DB.batch([
        DB.prepare("UPDATE routines SET archived = 1, updated_at = datetime('now') WHERE id = ?").bind(r[1]),
        DB.prepare('UPDATE plan SET routine_id = NULL WHERE routine_id = ?').bind(r[1]),
      ]);
      await logChange(env, 'routine.archive', r[1]);
      return json({ ok: true });
    }
  }
  if ((r = p.match(/^\/routines\/([\w-]+)\/exercises$/)) && m === 'POST') {
    const eid = /^e[a-z0-9]{8,30}$/.test(body.id || '') ? body.id : id(); // el teléfono puede traer su id: así un reintento sin señal no duplica
    const pos = (await DB.prepare('SELECT COALESCE(MAX(position), -1) + 1 AS n FROM routine_exercises WHERE routine_id = ?').bind(r[1]).first()).n;
    const kind = KINDS.includes(body.kind) ? body.kind : 'fuerza';
    await DB.prepare('INSERT OR IGNORE INTO routine_exercises (id, routine_id, position, slug, name, kind, sets, rep_lo, rep_hi, target_kg, target_min, target_km, target_sec) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)')
      .bind(eid, r[1], pos, body.slug, body.name || body.slug, kind, num(body.sets) ?? 3, num(body.rep_lo) ?? 15, num(body.rep_hi) ?? 20, num(body.target_kg), num(body.target_min), num(body.target_km), num(body.target_sec)).run();
    await logChange(env, 'exercise.add', eid, { routine: r[1], ...body });
    return json({ id: eid });
  }
  if ((r = p.match(/^\/routines\/([\w-]+)\/order$/)) && m === 'PUT') {
    await DB.batch((body.ids || []).map((eid, i) => DB.prepare('UPDATE routine_exercises SET position = ? WHERE id = ? AND routine_id = ?').bind(i, eid, r[1])));
    await logChange(env, 'exercise.order', r[1], body);
    return json({ ok: true });
  }
  if (p === '/routines/order' && m === 'PUT') {
    await DB.batch((body.ids || []).map((rid, i) => DB.prepare('UPDATE routines SET position = ? WHERE id = ?').bind(i, rid)));
    return json({ ok: true });
  }

  // Ejercicio de una rutina: cambiar series, peso, minutos, km...
  if ((r = p.match(/^\/exercises\/([\w-]+)$/))) {
    if (m === 'PUT') {
      const cur = await DB.prepare('SELECT * FROM routine_exercises WHERE id = ?').bind(r[1]).first();
      if (!cur) return json({ error: 'no existe' }, 404);
      const f = k => (k in body ? body[k] : cur[k]);
      const kind = KINDS.includes(f('kind')) ? f('kind') : cur.kind;
      const slug = typeof body.slug === 'string' && /^[a-z0-9-]{2,80}$/.test(body.slug) ? body.slug : cur.slug;
      await DB.prepare("UPDATE routine_exercises SET slug = ?, name = ?, kind = ?, sets = ?, rep_lo = ?, rep_hi = ?, target_kg = ?, target_min = ?, target_km = ?, target_sec = ?, note = ?, updated_at = datetime('now') WHERE id = ?")
        .bind(slug, String(f('name') || cur.name), kind, num(f('sets')) ?? 3, num(f('rep_lo')) ?? 15, num(f('rep_hi')) ?? 20, num(f('target_kg')), num(f('target_min')), num(f('target_km')), num(f('target_sec')), String(f('note') ?? ''), r[1]).run();
      await logChange(env, 'exercise.update', r[1], body);
      return json({ ok: true });
    }
    if (m === 'DELETE') {
      await DB.prepare('DELETE FROM routine_exercises WHERE id = ?').bind(r[1]).run();
      await logChange(env, 'exercise.remove', r[1]);
      return json({ ok: true });
    }
  }

  // Plan semanal
  if (p === '/plan' && m === 'PUT') {
    const wd = +body.weekday;
    if (!(wd >= 0 && wd <= 6)) return json({ error: 'día inválido' }, 400);
    await DB.prepare('INSERT INTO plan (weekday, routine_id) VALUES (?, ?) ON CONFLICT(weekday) DO UPDATE SET routine_id = excluded.routine_id').bind(wd, body.routine_id || null).run();
    await logChange(env, 'plan.update', String(wd), body);
    return json({ ok: true });
  }

  // Apertura de la app: { day: 'YYYY-MM-DD' } (fecha local del teléfono)
  if (p === '/open' && m === 'POST') {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(body.day || '')) return json({ error: 'fecha inválida' }, 400);
    await DB.prepare('INSERT INTO app_opens (day) VALUES (?)').bind(body.day).run();
    return json({ ok: true });
  }

  // Medidas personales: { date, values: { peso: 80, cintura: null, ... } }; null borra la medida de ese día
  if (p === '/body' && m === 'PUT') {
    const KEYS = ['peso', 'estatura', 'nacimiento', 'sexo', 'cintura', 'cadera', 'grasa', 'brazo', 'muslo', 'pecho'];
    if (!/^\d{4}-\d{2}-\d{2}$/.test(body.date || '')) return json({ error: 'fecha inválida' }, 400);
    const L = Object.entries(body.values || {}).filter(([k, v]) => KEYS.includes(k) && (v === null || isFinite(+v)));
    if (L.length) await DB.batch(L.map(([k, v]) => v === null || v === ''
      ? DB.prepare('DELETE FROM body_metrics WHERE date = ? AND key = ?').bind(body.date, k)
      : DB.prepare("INSERT INTO body_metrics (date, key, value) VALUES (?, ?, ?) ON CONFLICT(date, key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')").bind(body.date, k, +v)));
    await logChange(env, 'body.update', body.date, body.values);
    return json({ ok: true });
  }

  // Mover entrenamientos: { days: [{ date, routine_id: 'id' | '' | null }] }; '' = descanso, null borra el cambio
  if (p === '/days' && m === 'PUT') {
    const L = (body.days || []).filter(d => /^\d{4}-\d{2}-\d{2}$/.test(d.date));
    if (L.length) await DB.batch(L.map(d => d.routine_id === null || d.routine_id === undefined
      ? DB.prepare('DELETE FROM day_overrides WHERE date = ?').bind(d.date)
      : DB.prepare('INSERT INTO day_overrides (date, routine_id) VALUES (?, ?) ON CONFLICT(date) DO UPDATE SET routine_id = excluded.routine_id').bind(d.date, String(d.routine_id))));
    await logChange(env, 'plan.move', L.map(d => d.date).join(','), body);
    return json({ ok: true });
  }

  // Sesión del día: se guarda completa cada vez (idempotente, sirve para reintentos sin señal)
  if ((r = p.match(/^\/sessions\/(\d{4}-\d{2}-\d{2})_([\w-]+)$/)) && m === 'PUT') {
    const sid = `${r[1]}_${r[2]}`;
    const stmts = [
      DB.prepare(`INSERT INTO sessions (id, date, routine_id, routine_name, done, updated_at) VALUES (?, ?, ?, ?, ?, datetime('now'))
        ON CONFLICT(id) DO UPDATE SET done = excluded.done, routine_name = excluded.routine_name, updated_at = datetime('now')`).bind(sid, r[1], r[2], body.routine_name || '', body.done ? 1 : 0),
      DB.prepare('DELETE FROM set_logs WHERE session_id = ?').bind(sid),
      ...(body.sets || []).map(s => DB.prepare('INSERT INTO set_logs (session_id, re_id, slug, set_index, reps, kg, minutes, km, seconds, incline, ok, done_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)')
        .bind(sid, s.re_id, s.slug, s.set_index, num(s.reps), num(s.kg), num(s.minutes), num(s.km), num(s.seconds), num(s.incline), s.ok ? 1 : 0, s.ok && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?Z$/.test(s.at) ? s.at : null)),
    ];
    await DB.batch(stmts);
    await logChange(env, 'session.save', sid, { done: !!body.done, ok_sets: (body.sets || []).filter(s => s.ok).length });
    return json({ ok: true });
  }
  if ((r = p.match(/^\/sessions\/([\w-]+)$/)) && m === 'DELETE') {
    await DB.batch([DB.prepare('DELETE FROM set_logs WHERE session_id = ?').bind(r[1]), DB.prepare('DELETE FROM sessions WHERE id = ?').bind(r[1])]);
    await logChange(env, 'session.delete', r[1]);
    return json({ ok: true });
  }

  // Historial de cambios
  if (p === '/changes' && m === 'GET') {
    const { results } = await DB.prepare('SELECT * FROM changes ORDER BY id DESC LIMIT ?').bind(Math.min(+url.searchParams.get('limit') || 100, 500)).all();
    return json({ changes: results });
  }

  return json({ error: 'ruta no encontrada' }, 404);
}

/* ---------- demo pública (env.DEMO = '1'): sin ingreso y sin datos reales ---------- */
// Se despliega como otro Worker con su propia base, que solo guarda los archivos de la interfaz.
// La API devuelve datos de ejemplo y no guarda nada: lo que marque cada visitante queda en su teléfono.
const DEMO_R = [["dia-a", "Piernas", "Cuádriceps, glúteos e isquios", "#ff5a1f"], ["dia-b", "Empuje", "Pecho, hombros y tríceps", "#3b82f6"], ["dia-c", "Tirón", "Espalda y bíceps", "#f3f4f6"]];
const DEMO_E = [["dia-a-1", "dia-a", "machine-leg-press", "Prensa de piernas", "fuerza", 3, 15, 20, 40, null, null, ""], ["dia-a-2", "dia-a", "machine-leg-extension", "Extensión de piernas", "fuerza", 3, 15, 20, 20, null, null, ""], ["dia-a-3", "dia-a", "seated-leg-curl", "Curl de piernas sentado", "fuerza", 3, 15, 20, 20, null, null, ""], ["dia-a-4", "dia-a", "front-plank", "Plancha", "tiempo", 3, 15, 20, null, null, 30, ""], ["dia-b-1", "dia-b", "incline-treadmill-walk", "Caminadora", "cardio", 3, 15, 20, null, 15, null, ""], ["dia-b-2", "dia-b", "machine-chest-press", "Press de pecho en máquina", "fuerza", 3, 15, 20, 20, null, null, ""], ["dia-b-3", "dia-b", "dumbbell-lateral-raise", "Elevaciones laterales", "fuerza", 3, 15, 20, 5, null, null, ""], ["dia-b-4", "dia-b", "cable-bar-pushdown", "Tríceps en polea", "fuerza", 3, 15, 20, 10, null, null, ""], ["dia-c-1", "dia-c", "incline-treadmill-walk", "Caminadora", "cardio", 3, 15, 20, null, 15, null, ""], ["dia-c-2", "dia-c", "lat-pulldown", "Jalón al pecho", "fuerza", 3, 15, 20, 20, null, null, ""], ["dia-c-3", "dia-c", "machine-seated-cable-row", "Remo sentado en polea", "fuerza", 3, 15, 20, 20, null, null, ""], ["dia-c-4", "dia-c", "dumbbell-curl", "Curl de bíceps con mancuernas", "fuerza", 3, 15, 20, 5, null, null, ""]];

const NOINDEX = { 'X-Robots-Tag': 'noindex, nofollow' };
const DEMO_F = [
  [['desayuno', 'Yogur con avena y plátano', '1 bol', 340, 16, 58, 6], ['almuerzo', 'Pollo a la plancha con arroz', '180 g y 1 taza', 560, 52, 58, 11], ['almuerzo', 'Ensalada con aceite de oliva', '1 plato', 140, 2, 9, 11], ['once', 'Marraqueta con palta', '1/2 unidad', 290, 7, 38, 12], ['cena', 'Tortilla de verduras', '2 huevos', 280, 17, 12, 18]],
  [['desayuno', 'Huevos revueltos con pan integral', '2 huevos, 2 rebanadas', 360, 21, 30, 17], ['almuerzo', 'Porotos con riendas', '1 plato', 620, 27, 92, 16], ['snack', 'Manzana', '1 unidad', 90, 0, 24, 0], ['once', 'Pan con quesillo', '1 unidad', 260, 14, 38, 6], ['cena', 'Salmón con verduras', '150 g', 430, 34, 16, 25]],
  [['desayuno', 'Café con leche y tostadas', '2 rebanadas', 280, 11, 38, 9], ['almuerzo', 'Hamburguesa con papas fritas', '1 combo', 1150, 42, 110, 58], ['snack', 'Helado', '2 bolas', 290, 5, 34, 15], ['cena', 'Pizza', '3 trozos', 810, 33, 96, 32]],
];
const DEMO_CAT = { 'Yogur con avena y plátano': 'Lácteos', 'Marraqueta con palta': 'Panes y cereales', 'Pan con quesillo': 'Panes y cereales', 'Café con leche y tostadas': 'Panes y cereales', 'Huevos revueltos con pan integral': 'Carnes, pescados y huevos', 'Ensalada con aceite de oliva': 'Frutas y verduras', Manzana: 'Frutas y verduras', Helado: 'Dulces y snacks' };
async function demo(request, env, url, path) {
  if (path === '/robots.txt') return new Response('User-agent: *\nDisallow: /\n', { headers: { 'Content-Type': 'text/plain', ...NOINDEX } });
  if (path === '/api/state') return json(demoState(), 200, NOINDEX);
  if (path === '/api/food') { const { foods, goals, menu } = demoState(); return json({ foods, goals, menu }, 200, NOINDEX); }
  if (path.startsWith('/api/photos')) return json({ photos: [] }, 200, NOINDEX);
  if (path.startsWith('/api/')) return json({ ok: true, id: id(), demo: true }, 200, NOINDEX);
  const res = path === '/catalog.json' ? await catalog(request) : await serveStatic(path, env);
  const out = new Response(res.body, res); Object.entries(NOINDEX).forEach(([k, v]) => out.headers.set(k, v)); return out;
}
function demoState() {
  const routines = DEMO_R.map(([id, name, sub, color], position) => ({ id, name, sub, color, position, archived: 0, group_id: 'g1' }));
  const exercises = DEMO_E.map(([id, routine_id, slug, name, kind, sets, rep_lo, rep_hi, target_kg, target_min, target_sec, note], position) => ({ id, routine_id, position, slug, name, kind, sets, rep_lo, rep_hi, target_kg, target_min, target_km: null, target_sec, note }));
  const plan = [{ weekday: 1, routine_id: 'dia-a' }, { weekday: 3, routine_id: 'dia-b' }, { weekday: 5, routine_id: 'dia-c' }];
  const byDay = Object.fromEntries(plan.map(p => [p.weekday, p.routine_id])), sessions = [], sets = [];
  // Hora de Chile para que "hoy" y "ayer" calcen
  const now = new Date(Date.now() - 3 * 3600e3), today = now.toISOString().slice(0, 10);
  for (let back = 24; back >= 1; back--) {
    const d = new Date(now.getTime() - back * 864e5), rid = byDay[d.getUTCDay()], date = d.toISOString().slice(0, 10);
    if (!rid || date >= today) continue;
    const r = routines.find(x => x.id === rid), sid = date + '_' + rid, step = (24 - back) / 24;
    sessions.push({ id: sid, date, routine_id: rid, routine_name: r.name, done: 1 });
    exercises.filter(e => e.routine_id === rid).forEach(e => {
      for (let j = 0; j < (e.kind === 'cardio' ? 1 : e.sets); j++) {
        const kg = e.target_kg ? Math.round(e.target_kg * (0.85 + 0.15 * step) / 2.5) * 2.5 : null;
        sets.push({ session_id: sid, re_id: e.id, slug: e.slug, set_index: j, ok: 1,
          reps: e.kind === 'fuerza' || e.kind === 'asistida' ? e.rep_lo + ((j + back) % 4) : null, kg: e.kind === 'cardio' ? null : kg,
          minutes: e.kind === 'cardio' ? (e.target_min || 15) : null, km: e.kind === 'cardio' ? 1.2 + (back % 3) / 10 : null, seconds: e.kind === 'tiempo' ? (e.target_sec || 30) : null });
      }
    });
  }
  const opens = sessions.map((x, i) => ({ day: x.date, n: 2 + (i % 3) })), body = [{ date: sessions[0]?.date || today, key: 'estatura', value: 170 }, { date: sessions[0]?.date || today, key: 'nacimiento', value: 1990 }, { date: sessions[0]?.date || today, key: 'sexo', value: 1 }, { date: sessions[0]?.date || today, key: 'peso', value: 71 }, { date: today, key: 'peso', value: 70 }];
  const foods = Array.from({ length: 20 }, (_, back) => { const date = new Date(now.getTime() - back * 864e5).toISOString().slice(0, 10), L = DEMO_F[back % 7 === 5 ? 2 : back % 2];
    return (back ? L : L.slice(0, 3)).map(([meal, name, qty, kcal, protein, carbs, fat], i) => ({ id: `f${back}-${i}`, date, meal, name, qty, kcal: kcal + (back * 37 % 9) * 5, protein, carbs, fat })); }).flat();
  const menu = DEMO_F.flat().map(([, name, qty, kcal, protein, carbs, fat], i) => ({ id: 'm' + i, name, cat: DEMO_CAT[name] || 'Platos', qty, kcal, protein, carbs, fat }));
  return { routines, exercises, plan, sessions, sets, opens, body, menu, groups: [{ id: 'g1', name: 'Mis rutinas', position: 0, active: 1 }], foods, goals: [{ date: '2026-01-01', kcal: 2000, protein: 120, spend: 2400 }], demo: true };
}

/* ---------- videos y miniaturas de MoveKit ---------- */
// Sin el binding MEDIA (lo normal), redirige a MoveKit. Con él, sirve copias propias, solo si tienes licencia de MoveKit para guardarlas.
// Base D1 aparte (binding MEDIA): files(path, type, size, chunks) y chunks(path, idx, data) en trozos de CHUNK bytes.
// Soporta Range, que Safari en iPhone exige para reproducir video. Si falta algo, redirige a MoveKit.
const CHUNK = 40000;
async function media(request, env, path) {
  const rel = path.slice(4), m = rel.match(/^([a-z0-9-]+)\/(video\.mp4|poster-thumb\.webp|luz(?:-a|-t)?\.webp|luz\.mp4)$/);
  if (!m) return new Response('No encontrado', { status: 404 });
  // luz*: la figura con su propia luz (scripts/figuras.py). MoveKit no la tiene, así que si falta no hay respaldo.
  const own = m[2].startsWith('luz'), { MEDIA } = env;
  const fallback = () => own ? new Response('No encontrado', { status: 404, headers: { 'Cache-Control': 'no-store' } }) : Response.redirect('https://previews.movekit.com/exercises/' + rel, 302);
  if (!MEDIA) return fallback();
  const f = await MEDIA.prepare('SELECT type, size, chunks FROM files WHERE path = ?').bind(rel).first();
  if (!f) return fallback();
  let start = 0, end = f.size - 1, partial = false;
  const r = (request.headers.get('Range') || '').match(/^bytes=(\d*)-(\d*)$/);
  if (r && (r[1] || r[2])) {
    partial = true;
    if (r[1] === '') { start = Math.max(0, f.size - +r[2]); } else { start = +r[1]; if (r[2] !== '') end = Math.min(+r[2], f.size - 1); }
    if (start > end || start >= f.size) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${f.size}` } });
  }
  const a = Math.floor(start / CHUNK), b = Math.floor(end / CHUNK);
  const rows = (await MEDIA.prepare('SELECT idx, data FROM chunks WHERE path = ? AND idx BETWEEN ? AND ? ORDER BY idx').bind(rel, a, b).all()).results;
  if (rows.length !== b - a + 1) return fallback();
  const buf = new Uint8Array((b - a + 1) * CHUNK); let off = 0;
  for (const row of rows) { const d = new Uint8Array(row.data); buf.set(d, off); off += d.length; }
  const body = buf.slice(start - a * CHUNK, end - a * CHUNK + 1);
  const h = { 'Content-Type': f.type, 'Accept-Ranges': 'bytes', 'Content-Length': String(body.length), 'Cache-Control': 'private, max-age=2592000' };
  if (partial) h['Content-Range'] = `bytes ${start}-${end}/${f.size}`;
  return new Response(body, { status: partial ? 206 : 200, headers: h });
}
