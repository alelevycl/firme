// Mi gimnasio: app del teléfono. Lee y guarda todo en la base de datos (D1) por la API del Worker.
'use strict';
{
const DN = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'], DL = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const COLORS = ['#ff5a1f', '#3b82f6', '#f3f4f6', '#a855f7', '#eab308', '#ec4899', '#14b8a6'];
const inkOn = c => { const m = /^#?([0-9a-f]{6})$/i.exec(c || ''); if (!m) return '#fff'; const n = parseInt(m[1], 16), l = (0.299 * (n >> 16) + 0.587 * (n >> 8 & 255) + 0.114 * (n & 255)) / 255; return l > 0.62 ? '#111317' : '#fff'; };
const KIND = { fuerza: 'Fuerza', asistida: 'Asistida', cardio: 'Cardio', tiempo: 'Tiempo' };
const RESTS = [30, 60, 90, 120], restSec = () => +localStorage.getItem('mg-rest') || 90, CACHE = 'mg-state-v1', QUEUE = 'mg-queue-v1';
// En la app los videos pasan por /mk/, que redirige a MoveKit; la demo los toma directo de MoveKit
const MKB = /(^|\.)mi-gimnasio-demo\./.test(location.hostname) ? 'https://previews.movekit.com/exercises/' : '/mk/';
// Cambia a true solo si guardas copias propias de los videos, con licencia de MoveKit (binding MEDIA). Con los de MoveKit se bajarían una y otra vez sin guardarse.
const OWN_VIDEOS = false;
const PREVIEW = s => `${MKB}${s}/video.mp4`;
const POSTER = s => `${MKB}${s}/poster-thumb.webp`;
const I = {
  cards: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="10.5" width="16" height="10.5" rx="2.5"/><path d="M6 6.7h12M8.5 3h7"/></svg>',
  list: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 6h8.5M12 12h8.5M12 18h8.5"/><path d="M3.5 6 5 7.500 8 4.500M3.500 12 5 13.500 8 10.5"/><path d="M5.500 18h.01" stroke-width="3.4"/></svg>',
  swap: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4 3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7"/></svg>',
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m15 5-7 7 7 7"/></svg>',
  arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>',
  chev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 5 7 7-7 7"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
  spark: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l1.8 6.2L20 10l-6.2 1.8L12 18l-1.8-6.2L4 10l6.2-1.8zM19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9z"/></svg>',
  cal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4m8-4v4M7.5 13.5h2m2.5 0h2m2.5 0h2M7.5 17h2m2.5 0h2"/></svg>',
  fire: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2s1 3.5-1.5 6.5C8.6 10.8 7 12.6 7 15.5A5 5 0 0 0 12 21a5 5 0 0 0 5-5.3c0-2.2-1-3.7-2-4.8.1 1.6-.5 2.9-1.6 3.4.4-3.6-.7-7.1-1.4-12.3z"/></svg>',
  info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-9.5v.5" stroke-linecap="round"/></svg>',
  down: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" class="ch"><path d="m6 9 6 6 6-6"/></svg>',
  bell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  up: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m6 15 6-6 6 6"/></svg>',
  dn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>',
  cam: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.4"/></svg>',
  mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="2.500" width="6" height="11.500" rx="3"/><path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3.500"/></svg>',
  trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V4h6v3m-8 0 1 13h8l1-13"/></svg>',
  minus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/></svg>',
  ext: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7M9 7h8v8"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 6 12 12M18 6 6 18"/></svg>',
  body: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="5" r="2.5"/><path d="M5 10h14M12 10v5m-3 6 1.5-6h3L15 21"/></svg>',
  flag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 21V4h11l-2 4 2 4H6"/></svg>',
  clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
  grip: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="9" cy="6" r="1.7"/><circle cx="15" cy="6" r="1.7"/><circle cx="9" cy="12" r="1.7"/><circle cx="15" cy="12" r="1.7"/><circle cx="9" cy="18" r="1.7"/><circle cx="15" cy="18" r="1.7"/></svg>',
  gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
};

/* ---------- utilidades ---------- */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const pd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
let today = ymd(new Date());
// Crear un formato de fecha o número es lento en el iPhone y cada pantalla usa cientos: se crea uno por tipo y se reutiliza
const DFS = {}, NFS = {};
const dfmt = (d, o) => (DFS[JSON.stringify(o)] ||= new Intl.DateTimeFormat('es', o)).format(d);
const nfmt = (v, o) => (NFS[o ? JSON.stringify(o) : ''] ||= new Intl.NumberFormat('es', o)).format(v);
const fmtD = (s, o = { weekday: 'long', day: 'numeric', month: 'long' }) => dfmt(pd(s), o);
const cap = s => s.replace(/^./, c => c.toUpperCase());
const shortToday = () => cap(fmtD(today, { weekday: 'long', day: 'numeric', month: 'short' })).replace('.', '');
const fmtK = v => v >= 1000 ? nfmt(Math.round(v / 100) / 10) + 'k' : String(Math.round(v));
const fmtN = v => nfmt(Math.round(v * 10) / 10);
const $ = id => document.getElementById(id);
// En los campos los decimales se ven con coma, como en los textos; por dentro van con punto
const dc = v => v === null || v === undefined ? '' : String(v).replace('.', ',');
const num = v => (v === '' || v === null || v === undefined || isNaN(+v)) ? null : +v;
// Texto en que se busca un ejercicio: se arma la primera vez que se usa, no al abrir la app
const hay = x => x._t ||= norm([x.n, x.en, x.a, x.p.join(' '), x.sm.join(' '), x.eq.join(' ')].join(' '));
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

/* ---------- estado ---------- */
let R = [], RALL = [], G = [], GACT = 'g1', RB = {}, REX = {}, PLAN = {}, DAYS = {}, SES = {}, CAT = [], CB = {}, OPENS = {}, BODY = {}, FOOD = [], GOALS = [], MENU = [], FACTS = [];
let timer = null, cal = new Date(), fzR = 'all', T = {}, pick = { q: '', eq: 'Todos', mus: '' , n: 60};

function ingest(st) {
  RB = {}; REX = {};
  // Grupos de rutinas: R = rutinas del grupo activo (lo que se entrena y planifica); RB tiene todas, para ver los grupos archivados.
  G = (st.groups && st.groups.length ? st.groups : [{ id: 'g1', name: 'Mis rutinas', position: 0, active: 1 }]).map(g => ({ ...g }));
  GACT = (G.find(g => +g.active) || G[0]).id;
  RALL = st.routines.map(r => ({ ...r, group_id: r.group_id || 'g1', ex: [] }));
  RALL.forEach(r => RB[r.id] = r);
  st.exercises.forEach(e => { REX[e.id] = e; RB[e.routine_id]?.ex.push(e); });
  RALL.forEach(r => r.ex.sort((a, b) => a.position - b.position));
  setActiveR();
  PLAN = {}; st.plan.forEach(p => { if (p.routine_id && RB[p.routine_id]) PLAN[p.weekday] = p.routine_id; });
  DAYS = {}; (st.days || []).forEach(d => DAYS[d.date] = d.routine_id);
  OPENS = {}; (st.opens || []).forEach(o => OPENS[o.day] = +o.n || 0);
  BODY = {}; (st.body || []).forEach(b => (BODY[b.key] ||= []).push({ date: b.date, v: +b.value })); Object.values(BODY).forEach(a => a.sort((x, y) => x.date < y.date ? -1 : 1));
  ingestFood(st);
  SES = {};
  st.sessions.forEach(s => SES[s.id] = { id: s.id, date: s.date, r: s.routine_id, name: s.routine_name, done: !!s.done, ex: {} });
  st.sets.forEach(x => { const s = SES[x.session_id]; if (!s) return; (s.ex[x.re_id] ||= []); s.ex[x.re_id][x.set_index] = { slug: x.slug, reps: x.reps ?? '', kg: x.kg ?? '', minutes: x.minutes ?? '', km: x.km ?? '', incline: x.incline ?? '', seconds: x.seconds ?? '', ok: !!x.ok, at: x.done_at || '' }; });
  Object.values(SES).forEach(s => Object.keys(s.ex).forEach(k => { s.ex[k] = Array.from(s.ex[k], x => x || { reps: '', kg: '', ok: false }); }));
}
function setActiveR() { R = RALL.filter(r => r.group_id === GACT).sort((a, b) => a.position - b.position); }
const gOf = r => G.find(g => g.id === (r?.group_id || 'g1')), isArch = r => !!r && r.group_id !== GACT;
function snapshot() {
  return { foods: FOOD, goals: GOALS, menu: MENU, facts: FACTS, ai: AI, groups: G, routines: RALL.map(({ ex, ...r }) => r), exercises: Object.values(REX).filter(e => !e.extra), plan: Object.entries(PLAN).map(([weekday, routine_id]) => ({ weekday: +weekday, routine_id })), days: Object.entries(DAYS).map(([date, routine_id]) => ({ date, routine_id })), opens: Object.entries(OPENS).map(([day, n]) => ({ day, n })), body: Object.entries(BODY).flatMap(([key, a]) => a.map(x => ({ date: x.date, key, value: x.v }))),
    sessions: Object.values(SES).map(s => ({ id: s.id, date: s.date, routine_id: s.r, routine_name: s.name, done: s.done })),
    sets: Object.values(SES).flatMap(s => Object.entries(s.ex).flatMap(([re, a]) => a.map((x, i) => ({ session_id: s.id, re_id: re, set_index: i, ...x })))) };
}
// La copia del teléfono se escribe cuando dejas de tocar (escribir todo en cada tecla trababa el teclado) y siempre al salir de la app
let edits = 0, cacheT = null;
const cacheNow = () => { if (!cacheT) return; clearTimeout(cacheT); cacheT = null; try { localStorage.setItem(CACHE, JSON.stringify(snapshot())); } catch (e) {} setTimeout(warmVideos, 1500); };
const cacheState = () => { edits++; clearTimeout(cacheT); cacheT = setTimeout(cacheNow, 300); };
// Guardados que esperan a que termines de escribir. settle() los hace todos ya: al salir de la app o antes de traer datos.
const WAIT = {};
function later(k, ms, f) { edits++; clearTimeout(WAIT[k]?.t); WAIT[k] = { f, t: setTimeout(() => { delete WAIT[k]; f(); }, ms) }; }
function settle() { Object.keys(WAIT).forEach(k => { const w = WAIT[k]; clearTimeout(w.t); delete WAIT[k]; w.f(); }); cacheNow(); }

/* ---------- API y cola sin conexión ---------- */
// Demo pública: nada sale del teléfono salvo la carga inicial de datos de ejemplo
const DEMO = /(^|\.)mi-gimnasio-demo\./.test(location.hostname) || /[?&]demo\b/.test(location.search) || localStorage.getItem('mg-demo') === '1';
if (DEMO) localStorage.setItem('mg-demo', '1');
async function api(method, path, body) {
  if (DEMO && method !== 'GET') return { ok: true, id: 'd' + Date.now().toString(36) };
  // Con señal mala una petición puede quedar colgada para siempre: se corta y se reintenta
  const ac = new AbortController(), t = setTimeout(() => ac.abort(), path === '/food/photo' || path === '/food/chat' ? 180e3 : path === '/photos' || path === '/food/audio' ? 90e3 : 20e3);
  try {
    const data = body ? JSON.stringify(body) : undefined;
    const r = await fetch('/api' + path, { method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: data, credentials: 'same-origin', redirect: 'manual', signal: ac.signal, keepalive: document.hidden && method !== 'GET' && (data || '').length < 2e4 });
    if (r.status === 401 || r.status === 403 || r.type === 'opaqueredirect') { login(); throw new Error('no autorizado'); }
    if (!r.ok) throw Object.assign(new Error((await r.json().catch(() => ({}))).error || r.statusText), { status: r.status });
    return await r.json();
  } finally { clearTimeout(t); }
}
// Sesión vencida: ?entrar hace que sw.js deje pasar la página a la red, donde Cloudflare pide el código. Máximo una vez por minuto.
function login() {
  settle(); const last = +sessionStorage.getItem('mg-login') || 0; if (Date.now() - last < 60e3) return;
  sessionStorage.setItem('mg-login', Date.now()); location.replace('/?entrar=1' + location.hash);
}
if (/[?&]entrar\b/.test(location.search)) window.history.replaceState(null, '', '/' + location.hash);
const queue = () => { try { return JSON.parse(localStorage.getItem(QUEUE) || '{}'); } catch (e) { return {}; } };
const setQueue = q => localStorage.setItem(QUEUE, JSON.stringify(q));
function enqueue(key, method, path, body) { edits++; if (DEMO) return; const q = queue(); q[key] = { method, path, body, at: Date.now() }; setQueue(q); flush(); }
// Envía lo pendiente en orden, también lo que se agrega mientras envía. Sin señal reintenta solo, cada vez más espaciado.
// Un cambio que el servidor rechaza (4xx) se aparta en mg-rechazados para que no tape a los que vienen detrás.
let flushing = null, retryT = null, retryN = 0;
const flush = () => flushing ||= sendAll();
async function sendAll() {
  await null; clearTimeout(retryT); const skip = new Set();
  try { for (;;) {
    const next = Object.entries(queue()).filter(([k]) => !skip.has(k)).sort((a, b) => a[1].at - b[1].at)[0]; if (!next) break;
    const [k, v] = next, drop = () => { const q = queue(); if (q[k]?.at === v.at) { delete q[k]; setQueue(q); } };
    try { await api(v.method, v.path, v.body); drop(); }
    catch (e) {
      if (!e.status) break;
      if (e.status < 500 && e.status !== 408 && e.status !== 429) { try { const L = JSON.parse(localStorage.getItem('mg-rechazados') || '[]'); localStorage.setItem('mg-rechazados', JSON.stringify([...L, { k, ...v, error: e.message }].slice(-20))); } catch (x) {} drop(); }
      else skip.add(k);
    }
  } } finally { flushing = null; }
  const n = Object.keys(queue()).length; showOffline(n > 0); retryN = n ? retryN + 1 : 0;
  if (n) retryT = setTimeout(flush, Math.min(60e3, 4e3 * 2 ** Math.min(retryN, 4)));
  else if (!fresh && !loading) loadState(); // se había quedado con la copia del teléfono hasta enviar lo pendiente
}
// Va escrito en la franja de arriba, sin tapar la barra de la sesión. En pleno entrenamiento solo cabe "Sin señal"; lo demás se explica una vez.
let offAt = 0;
function showOffline(on) {
  const e = $('offline'), t = $('top'); if (on === !!e) return; t.classList.toggle('sin', on); if (!on) { e.remove(); return; }
  t.querySelector('.tw').insertAdjacentHTML('beforeend', '<small id="offline" role="status"><span>Sin señal<i>, se guarda en tu teléfono</i></span></small>');
  if (t.classList.contains('on') && Date.now() - offAt > 6e5) { offAt = Date.now(); toast('Sin señal. Lo que marques queda en tu teléfono y se envía solo cuando vuelva.'); }
}
addEventListener('online', () => { flush(); if (!fresh) loadState(); });
addEventListener('pagehide', settle);

/* ---------- historial y cálculos ---------- */
const sid = (d, r) => d + '_' + r;
const C = e => CB[e.slug] || { n: e.name, p: [], sm: [], eq: [], mp: [] };
const isCardio = e => e.kind === 'cardio', isTime = e => e.kind === 'tiempo', isAssist = e => e.kind === 'asistida';
const setsFor = (s, e) => s.ex[e.id] || [];
function sessionsForSlug(slug) {
  // Todas las sesiones de cada ejercicio de una pasada, porque una pantalla pregunta por varios
  return once('slugs', () => { const M = {}; Object.values(SES).sort((a, b) => a.date < b.date ? -1 : 1).forEach(s => new Set(Object.values(s.ex).flatMap(a => a.filter(x => x.ok).map(x => x.slug))).forEach(k => (M[k] ||= []).push(s))); return M; })[slug] || [];
}
const okSetsSlug = (s, slug) => Object.values(s.ex).flatMap(a => a.filter(x => x.ok && x.slug === slug));
function lastFor(slug, before = today) { const l = sessionsForSlug(slug).filter(s => s.date < before); return l[l.length - 1]; }
const lastKg = e => { const l = lastFor(e.slug); if (!l) return null; const d = okSetsSlug(l, e.slug).filter(x => x.kg !== '' && x.kg !== null); return d.length ? d[d.length - 1].kg : null; };
// Siempre mandan los últimos kilos que hiciste. target_kg solo sirve si nunca has hecho el ejercicio.
// La excepción es un peso que aceptaste en "Para tu próxima vez": vale una sola vez, hasta que haces el ejercicio.
const ACC = 'mg-acc-v1';
const accs = () => { try { return JSON.parse(localStorage.getItem(ACC) || '{}'); } catch (e) { return {}; } };
const accKg = slug => { const a = accs()[slug]; return a && a.s === lastFor(slug)?.id ? a.kg : null; };
function acceptKg(slug, kg) { const o = accs(); o[slug] = { kg, s: lastFor(slug)?.id }; localStorage.setItem(ACC, JSON.stringify(o)); }
const kgOf = e => accKg(e.slug) ?? lastKg(e) ?? e.target_kg ?? '';
// Kilos de la última vez si fuiste subiendo serie a serie (20, 30, 35); en máquinas con ayuda, bajándola. Si no hubo subida, null.
function rampOf(e) {
  if (isCardio(e) || isTime(e)) return null; const l = lastFor(e.slug); if (!l) return null;
  const a = okSetsSlug(l, e.slug).map(x => x.kg === '' || x.kg == null ? NaN : +x.kg), up = isAssist(e) ? -1 : 1;
  return a.length > 1 && !a.some(isNaN) && a.every((k, i) => !i || (k - a[i - 1]) * up >= 0) && a[0] !== a[a.length - 1] ? a : null;
}
// Kilos con que parte la serie j: los que hiciste en esa misma serie la última vez.
function kgSet(e, j) {
  const l = lastKg(e) == null ? null : okSetsSlug(lastFor(e.slug), e.slug), acc = accKg(e.slug);
  return !l ? kgOf(e) : acc != null ? kgMove(e, j, acc) : (l[j] || l[l.length - 1]).kg ?? '';
}
// Solo cuando tocas "Usar X kg" o "Aceptar": X es la última serie, y si venías subiendo serie a serie la subida se mantiene.
function kgMove(e, j, kg) { const a = rampOf(e); return a ? Math.max(0, +((a[j] ?? a[a.length - 1]) + kg - a[a.length - 1]).toFixed(2)) : kg; }
function suggest(e) {
  if (isCardio(e) || isTime(e)) return null; const s = lastFor(e.slug); if (!s) return null;
  const sets = okSetsSlug(s, e.slug); if (!sets.length) return null;
  const kg = +sets[sets.length - 1].kg || 0, reps = sets.map(x => +x.reps || 0), HI = e.rep_hi, LO = e.rep_lo;
  if (!kg && !isAssist(e)) return null; // sin peso (peso corporal): no hay kilos que sugerir
  const step = kg < 30 ? 2.5 : 5, minR = Math.min(...reps), all = sets.length >= e.sets && reps.every(r => r >= HI);
  if (all) { const nk = isAssist(e) ? Math.max(0, kg - step) : kg + step; return { kg: nk, h: `${isAssist(e) ? 'Baja la ayuda' : 'Sube'} a ${fmtN(nk)} kg`, t: `La última vez hiciste ${HI} reps con ${fmtN(kg)} kg.` }; }
  if (minR && minR < LO - 3) { const nk = isAssist(e) ? kg + step : Math.max(0, kg - step); return { kg: nk, h: `${isAssist(e) ? 'Sube la ayuda' : 'Baja'} a ${fmtN(nk)} kg`, t: `La última vez una serie quedó en ${minR} reps.` }; }
  const rp = rampOf(e);
  return { kg, h: `Mantén ${rp ? rp.slice(0, -1).map(k => fmtN(k)).join(', ') + ' y ' + fmtN(rp[rp.length - 1]) : fmtN(kg)} kg`, t: `Busca llegar a ${HI} reps en las ${e.sets} series.`, keep: true };
}
const newSets = e => isCardio(e) ? [{ slug: e.slug, minutes: e.target_min ?? '', km: e.target_km ?? '', ok: false }]
  : Array.from({ length: e.sets }, (_, j) => ({ slug: e.slug, reps: '', kg: isTime(e) ? '' : kgSet(e, j), seconds: isTime(e) ? (e.target_sec ?? '') : '', ok: false }));
function getS(r) {
  const id = sid(today, r.id);
  if (!SES[id]) SES[id] = { id, date: today, r: r.id, name: r.name, done: false, ex: {} };
  const s = SES[id];
  r.ex.forEach(e => { const a = s.ex[e.id]; if (!a) s.ex[e.id] = newSets(e); else if (!isCardio(e) && a.length !== e.sets) { s.ex[e.id] = Array.from({ length: e.sets }, (_, i) => a[i] || newSets(e)[i]); } });
  return s;
}
const isStarted = s => s && Object.values(s.ex || {}).some(a => a.some(x => x.ok));
// Lo que vale de una serie: si el reloj grabó ese cardio, sus datos en vez de los anotados (cross). Lo guardado no se toca. La inclinación no llega del reloj.
const cardioSets = s => Object.values(s.ex || {}).flatMap(a => a.filter(x => x.ok && isCardioSet(x)));
const crossed = () => once('cruce', () => { const D = groupBy(Object.values(SES), 'date'), M = new Map(); HX.forEach(h => { if (h.w && D.has(h.date)) cross(D.get(h.date).flatMap(cardioSets), h.w).forEach((w, x) => M.set(x, w)); }); return M; });
const eff = x => { const w = x.ok && isCardioSet(x) ? crossed().get(x) : null; return w ? { ...x, minutes: Math.round(w.minutes), km: w.km ?? x.km, w } : x; };
const cardioTxt = x => { const { w } = x = eff(x); return [x.minutes ? fmtN(x.minutes) + ' min' : '', x.km ? fmtN(x.km) + ' km' : '', inclTxt(x), w?.kcal ? kc(w.kcal) + ' kcal' : '', w?.hr_avg ? 'pulso ' + Math.round(w.hr_avg) : '', w ? 'según tu reloj' : ''].filter(Boolean).join(', '); };
const vol = s => { let v = 0, n = 0, km = 0, min = 0; Object.values(s.ex || {}).forEach(a => a.forEach(x => { if (!x.ok) return; if (isCardioSet(x)) { x = eff(x); min += +x.minutes || 0; km += +x.km || 0; } else { n++; v += (+x.reps || 0) * (+x.kg || 0); } })); return { v, n, km, min }; };
// Terminada: la cerraste tú. Lo que faltó ya no está pendiente y solo vuelve a estarlo con "Retomar"
const isClosed = s => !!s?.done && isStarted(s);
const doneOn = d => sesOn(d).filter(isStarted);
const exDone = (s, e) => setsFor(s, e).length > 0 && setsFor(s, e).every(x => x.ok);
// Ejercicios agregados solo a la sesión de hoy: viven en la sesión con re_id "x-<slug>" y no cambian la rutina
function mkExtra(k, a) {
  const slug = a[0]?.slug || k.slice(2).replace(/-\d+$/, ''), c = CB[slug], cardio = c ? c.mp.includes('Cardio') : isCardioSet(a[0] || {});
  const e = REX[k] && REX[k].extra ? REX[k] : { id: k, extra: true, slug, routine_id: null, kind: cardio ? 'cardio' : 'fuerza', rep_lo: 15, rep_hi: 20, note: '', target_min: null, target_km: null, target_sec: null };
  e.kind = cardio ? 'cardio' : 'fuerza'; e.name = c?.n || e.name || slug; e.sets = a.length || 3; e.target_kg = [...a].reverse().find(x => x.kg !== '' && x.kg != null)?.kg ?? null;
  REX[k] = e; return e;
}
const isCardioSet = x => x.minutes !== '' && x.minutes != null && (x.reps === '' || x.reps == null) && (x.kg === '' || x.kg == null);
const extras = s => s ? Object.keys(s.ex).filter(k => k.startsWith('x-')).map(k => mkExtra(k, s.ex[k])) : [];
const ORDER = 'mg-order-v1';
const dayOrders = () => { try { return JSON.parse(localStorage.getItem(ORDER) || '{}'); } catch (e) { return {}; } };
function setDayOrder(id, ids) { const o = dayOrders(); Object.keys(o).forEach(k => { if (k.slice(0, 10) < today) delete o[k]; }); if (ids) o[id] = ids; else delete o[id]; localStorage.setItem(ORDER, JSON.stringify(o)); }
// Reemplazos solo por hoy: { "<fecha>_<rutina>": { idOriginal: claveDelEjercicioDeHoy } }
const SWAP = 'mg-swap-v1';
const daySwaps = () => { try { return JSON.parse(localStorage.getItem(SWAP) || '{}'); } catch (e) { return {}; } };
function setDaySwap(id, from, to) { const o = daySwaps(); Object.keys(o).forEach(k => { if (k.slice(0, 10) < today) delete o[k]; }); (o[id] ||= {})[from] = to; localStorage.setItem(SWAP, JSON.stringify(o)); }
const hiddenToday = r => { const s = SES[sid(today, r.id)], w = daySwaps()[sid(today, r.id)] || {}; return new Set(Object.keys(w).filter(k => w[k] === '-' || (s && s.ex[w[k]]))); };
/* Cambios de la sesión de hoy: se agrega, quita, reemplaza y ordena sin preguntar, y al terminar se pregunta
   una sola vez si son solo para hoy o para todas las que vienen. En mg-swap-v1, '-' significa quitado hoy. */
let modR = null; // rutina cuya lista está en modo "Modificar"
const ASKED = 'mg-mod-ok';
const rootToday = (r, k) => { const w = daySwaps()[sid(today, r.id)] || {}; let x = k, n = 0; for (;;) { const p = Object.keys(w).find(y => w[y] === x); if (!p || n++ > 20) return x; x = p; } };
const lastToday = (r, k) => { const w = daySwaps()[sid(today, r.id)] || {}; let x = k, n = 0; while (w[x] && w[x] !== '-' && n++ < 20) x = w[x]; return w[x] === '-' ? '-' : x; };
function todayMods(r) {
  const s = SES[sid(today, r.id)], hid = hiddenToday(r), L = xs(r), roots = new Set(r.ex.map(e => e.id)), swaps = [], removed = [];
  r.ex.forEach(e => { if (!hid.has(e.id)) return; const k = lastToday(r, e.id); if (k === '-' || !s?.ex[k]) removed.push(e); else swaps.push({ e, x: REX[k] }); });
  const added = L.filter(e => e.extra && !roots.has(rootToday(r, e.id))), order = orderChanged(r);
  return { swaps, removed, added, order, n: swaps.length + removed.length + added.length + (order ? 1 : 0), sig: JSON.stringify([swaps.map(v => [v.e.id, v.x.id]), removed.map(e => e.id), added.map(e => e.id), order && L.map(e => e.id)]) };
}
// Quita de hoy. Lo que ya marcaste sigue anotado en la sesión.
function removeToday(r, k) {
  const s = getS(r), root = rootToday(r, k), any = (s.ex[k] || []).some(x => x.ok);
  if (REX[k]?.extra && !any) { delete s.ex[k]; if (root === k) dropSwap(r, k); else setDaySwap(s.id, rootBefore(r, k), '-'); } else setDaySwap(s.id, k, '-');
  saveSession(s);
}
const rootBefore = (r, k) => { const w = daySwaps()[sid(today, r.id)] || {}; return Object.keys(w).find(y => w[y] === k) || k; };
function dropSwap(r, k) { const o = daySwaps(), w = o[sid(today, r.id)]; if (w) { delete w[k]; localStorage.setItem(SWAP, JSON.stringify(o)); } }
// Vuelve al ejercicio original de la rutina: deshace un "Quitar" o un reemplazo
function restoreToday(r, id) {
  const s = getS(r), w = daySwaps()[s.id] || {}; let k = id, n = 0;
  while (k && k !== '-' && n++ < 20) { const nx = w[k]; if (k !== id && !(s.ex[k] || []).some(x => x.ok)) delete s.ex[k]; dropSwap(r, k); k = nx; }
  if (s.done && modR !== r.id) s.done = false; saveSession(s);
}
// Orden de hoy: lo que arrastraste en la sesión; si no tocaste nada, el de la rutina
const xs = r => { const hid = hiddenToday(r), L = r.ex.concat(extras(SES[sid(today, r.id)])).filter(e => !hid.has(e.id)), o = dayOrders()[sid(today, r.id)]; if (!o) return L; const p = id => { const i = o.indexOf(id); return i < 0 ? 1e3 : i; }; return L.map((e, k) => [e, k]).sort((a, b) => p(a[0].id) - p(b[0].id) || a[1] - b[1]).map(x => x[0]); };
const orderChanged = r => { const hid = hiddenToday(r), a = xs(r).filter(e => !e.extra).map(e => e.id).join(), b = r.ex.filter(e => !hid.has(e.id)).map(e => e.id).join(); return a !== b; };
// Ejercicio en curso: el de la última serie marcada, mientras le falten series; si no, uno a medias; si no, el primero pendiente
const exBegun = (s, e) => setsFor(s, e).some(x => x.ok);
const curEx = r => { try { const c = JSON.parse(localStorage.getItem('mg-cur') || 'null'); return c && c.d === today && c.r === r.id ? c.e : null; } catch (e) { return null; } };
// "Terminar este ejercicio aquí": lo dejaste a medias a propósito. Deja de estar pendiente hoy y
// solo cuentan las series marcadas: no se marca ninguna de más, así que tampoco sugiere subir la carga. { "<fecha>_<rutina>": [ids] }
const ENDED = 'mg-fin-ej';
const dayEnded = () => { try { return JSON.parse(localStorage.getItem(ENDED) || '{}'); } catch (e) { return {}; } };
function setEnded(s, id, on) { const o = dayEnded(); Object.keys(o).forEach(k => { if (k.slice(0, 10) < today) delete o[k]; }); const a = (o[s.id] || []).filter(x => x !== id); if (on) a.push(id); if (a.length) o[s.id] = a; else delete o[s.id]; localStorage.setItem(ENDED, JSON.stringify(o)); }
const exEnded = (s, e) => exBegun(s, e) && !exDone(s, e) && (dayEnded()[s.id] || []).includes(e.id);
const exOver = (s, e) => exDone(s, e) || exEnded(s, e);
const nextIdx = (r, s) => { const L = xs(r), c = curEx(r), at = f => L.findIndex(e => !exOver(s, e) && f(e)); return Math.max(0, [e => e.id === c, e => exBegun(s, e), () => true].map(at).find(i => i >= 0) ?? 0); };
const lastDate = id => Object.values(SES).filter(s => s.r === id && isStarted(s)).map(s => s.date).sort().pop() || '0';
const monOf = d => { const m = new Date(d); m.setDate(m.getDate() - ((m.getDay() + 6) % 7)); m.setHours(0, 0, 0, 0); return m; };
const sumBetween = (a, b, k) => Object.values(SES).filter(s => s.date >= ymd(a) && s.date < ymd(b)).reduce((x, s) => x + vol(s)[k], 0);
const rColor = id => RB[id]?.color || '#6b7280', rName = (id, fb) => RB[id]?.name || fb || 'Rutina';

/* ---------- guardar ---------- */
function saveSession(s) {
  cacheState();
  later(s.id, 500, () => {
    const sets = Object.entries(s.ex).flatMap(([re_id, a]) => a.map((x, i) => ({ re_id, slug: x.slug || REX[re_id]?.slug || '', set_index: i, reps: x.reps, kg: x.kg, minutes: x.minutes, km: x.km, incline: x.incline, seconds: x.seconds, ok: x.ok, at: x.at })));
    enqueue('ses:' + s.id, 'PUT', '/sessions/' + s.id, { routine_name: s.name, done: s.done, sets });
  });
}
function saveExercise(e, fields, delay = 500) {
  Object.assign(e, fields); if (e.extra) return; cacheState();
  later('ex' + e.id, delay, () => enqueue('ex:' + e.id, 'PUT', '/exercises/' + e.id, { slug: e.slug, name: e.name, kind: e.kind, sets: e.sets, rep_lo: e.rep_lo, rep_hi: e.rep_hi, target_kg: e.target_kg, target_min: e.target_min, target_km: e.target_km, target_sec: e.target_sec, note: e.note }));
}

/* ---------- piezas de interfaz ---------- */
// Línea con el valor de cada punto encima y su fecha debajo.
// P = [{ v, l }] con v null si ese día no hay dato; o = { lo, hi } fija la escala, ref dibuja una línea de referencia.
function dots(P, w, h, col, fmt, o = {}) {
  const V = P.filter(x => x.v !== null).map(x => x.v); if (!V.length) return '';
  const fs = o.fs || 11, m = o.pad || 17, top = fs + 9, bot = h - fs - 12, lo = o.lo ?? Math.min(...V), hi = o.hi ?? Math.max(...V), px = i => P.length < 2 ? w / 2 : m + i * (w - 2 * m) / (P.length - 1), py = v => hi === lo ? (top + bot) / 2 : bot - (v - lo) / (hi - lo) * (bot - top), at = P.map((x, i) => ({ ...x, x: px(i).toFixed(1), y: x.v === null ? 0 : py(x.v) })), on = at.filter(x => x.v !== null);
  return `<svg class="dts" viewBox="0 0 ${w} ${h}" role="img" aria-label="${on.map(x => `${x.l}: ${fmt(x.v)}`).join(', ')}">${o.ref ? `<line x1="0" x2="${w}" y1="${py(o.ref).toFixed(1)}" y2="${py(o.ref).toFixed(1)}" stroke="var(--mute)" stroke-dasharray="3 3" opacity=".6"/>` : ''}<polyline fill="none" stroke="${col}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" points="${on.map(x => x.x + ',' + x.y.toFixed(1)).join(' ')}"/>${on.map(x => `<circle cx="${x.x}" cy="${x.y.toFixed(1)}" r="3.4" fill="${col}" stroke="var(--card)" stroke-width="1.5"/><text x="${x.x}" y="${(x.y - 7).toFixed(1)}" text-anchor="middle" font-size="${fs}" font-weight="600" fill="var(--ink)" stroke="var(--card)" stroke-width="3" paint-order="stroke">${fmt(x.v)}</text>`).join('')}${at.map(x => `<text x="${x.x}" y="${h - 2}" text-anchor="middle" font-size="${fs - 0.5}" fill="var(--mute)">${x.l}</text>`).join('')}</svg>`;
}
const dShort = d => { const [, m, x] = d.split('-'); return `${+x}/${+m}`; };
function dock(h = '') { if (peekHash) return; const d = $('dockin'); $('dock').hidden = !h; if (d._h !== h) d.innerHTML = d._h = h; }
// Dibujar una pantalla. Si es la misma que ya se ve, solo cambia lo que cambió: el video sigue corriendo, el teclado
// no se cierra y las imágenes no parpadean. Si es otra, se reemplaza y entra con una transición corta.
const pageKey = () => { const h = peekHash ?? (location.hash || '#/'); return h === '#/progreso' ? h + ':' + proV : h; };
const VIEW = { set html(h) { paint($('view'), h, pageKey()); } };
function paint(el, html, k) {
  const t = document.createElement('template'); t.innerHTML = html;
  if (el._k === k && k !== '#/guia-foto') { morph(el, t.content); if (stepOn()) placeStep(); return; }
  const other = el._k && el._k.split(':')[0] !== k.split(':')[0]; el._k = k; el.replaceChildren(t.content);
  if (other && !peekHash) enter(el);
}
function morph(a, b) {
  const A = [...a.childNodes].filter(n => n.id !== 'stepper'), B = [...b.childNodes];
  B.forEach((n, i) => {
    const o = A[i]; if (!o) { a.appendChild(n); return; }
    if (o.nodeType !== n.nodeType || o.nodeName !== n.nodeName || o.id !== n.id) { o.replaceWith(n); return; }
    if (n.nodeType !== 1) { if (o.nodeValue !== n.nodeValue) o.nodeValue = n.nodeValue; return; }
    if (n.nodeName === 'VIDEO') { if (o.dataset.src !== n.dataset.src) o.replaceWith(n); return; }
    const val = o.getAttribute('value') !== n.getAttribute('value'), txt = n.nodeName === 'TEXTAREA' && o.defaultValue !== n.defaultValue;
    // Lo que abriste (open) queda abierto
    for (const x of [...o.attributes]) if (!n.hasAttribute(x.name) && x.name !== 'open') o.removeAttribute(x.name);
    for (const x of n.attributes) if (o.getAttribute(x.name) !== x.value) o.setAttribute(x.name, x.value);
    morph(o, n);
    if (o === document.activeElement) return; // no tocar lo que se está escribiendo
    if (n.nodeName === 'SELECT' || txt) o.value = n.value;
    else if (n.nodeName === 'INPUT' && n.type !== 'file') { if (n.type === 'checkbox' || n.type === 'radio') o.checked = n.checked; else if ((val || o.dataset.f || o.dataset.w) && o.value !== n.value) o.value = n.value; }
  });
  A.slice(B.length).forEach(n => n.remove());
}
// Entrada de una pantalla nueva: hacia el lado al que se avanza (navDir), corta y solo con propiedades que no recalculan la página
let navDir = 0;
const calm = matchMedia('(prefers-reduced-motion:reduce)');
function enter(el) { const d = navDir; navDir = 0; if (calm.matches || !el.animate || $('boot')) return; el.animate([{ opacity: 0, transform: `translate3d(${d * 28}px,0,0)` }, { opacity: 1, transform: 'none' }], { duration: 200, easing: 'cubic-bezier(.2,.8,.2,1)' }); }
// Resultados que se repiten dentro de un mismo dibujo (sesiones por día, historial de fuerza...) se calculan una sola vez.
// Se olvidan al terminar, así nunca quedan viejos.
let PASS = null;
const once = (k, f) => { if (!PASS) return f(); if (!PASS.has(k)) PASS.set(k, f()); return PASS.get(k); };
function pass(f) { if (PASS) return f(); PASS = new Map(); try { return f(); } finally { PASS = null; } }
const groupBy = (L, k) => { const M = new Map(); L.forEach(x => { const a = M.get(x[k]); if (a) a.push(x); else M.set(x[k], [x]); }); return M; };
const sesOn = d => once('ses', () => groupBy(Object.values(SES), 'date')).get(d) || [];
const foodOn = d => once('food', () => groupBy(FOOD, 'date')).get(d) || [];
/* ---------- piezas del diseño de enero de 2027 ----------
   Una respuesta grande por pantalla, una sola acción principal y el logo como barra: se estira al entrenar, aprieta los discos en el descanso y al
   terminar muestra lo que cargaste. */
// Figuras recortadas de su fondo blanco y con su propia luz (luz.mp4, luz.webp, luz-a.webp y luz-t.webp en la base MEDIA). Cuánto ocupa cada una en su video, en % del ancho y del alto:
// izquierda, arriba, derecha y abajo. Sirve para acercar las chicas. Un ejercicio que no está aquí usa el video de siempre, en negativo.
const LUZ = {}; // ejemplo: { crunches: [9, 34, 93, 88] }
const conLuz = s => OWN_VIDEOS && MKB === '/mk/' && !!LUZ[s], figV = s => conLuz(s) ? `/mk/${s}/luz.mp4` : PREVIEW(s), figP = s => conLuz(s) ? `/mk/${s}/luz.webp` : POSTER(s);
const figBox = s => { const [a, b, c, d] = conLuz(s) ? LUZ[s] : [16, 4, 84, 97]; return `--fx:${(a + c) / 200};--fy:${(b + d) / 200};--bw:${(c - a) / 100};--bh:${(d - b) / 100}`; };
const figT = s => conLuz(s) ? `<span class="f-th"><img src="/mk/${s}/luz-t.webp" alt="" loading="lazy"></span>` : `<span class="f-th neg"><img src="${POSTER(s)}" alt="" loading="lazy"></span>`;
// El logo dibujado por piezas, con las medidas del original
const PESA = (() => { const b = (x, y, w, h, r = 18) => `M${x + w} ${y}H${x + r}a${r} ${r} 0 0 0-${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 0 ${r} ${r}H${x + w}z`, d = `<path d="${b(0, 112, 47, 238)}${b(68, 54, 66, 355)}"/><rect x="152" width="94" height="463" rx="20"/>`;
  return { l: `<svg class="pl" viewBox="0 0 246 463" fill="currentColor" aria-hidden="true">${d}</svg>`, r: `<svg class="pr" viewBox="0 0 246 463" fill="currentColor" aria-hidden="true"><g transform="matrix(-1 0 0 1 246 0)">${d}</g></svg>` }; })();
const mmss = t => { t = Math.max(0, Math.floor(t)); const h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60; return `${h ? `${h}:${pad(m)}` : m}:${pad(t % 60)}`; };
const dMes = d => fmtD(d, { day: 'numeric', month: 'short' }).replace('.', ''), dMesL = d => fmtD(d, { day: 'numeric', month: 'long' });
// Tamaño de un título: el más grande de la lista con que cabe en una línea (menos: lo que ocupa el botón del lado)
const MT = document.createElement('canvas').getContext('2d'), tam = (s, L, menos = 0) => L.find(px => { MT.font = `800 ${px}px "Plus Jakarta Sans",system-ui,sans-serif`; return MT.measureText(s).width - .042 * px * s.length <= Math.min(innerWidth, 620) - 37 - menos; }) || L[L.length - 1];
const nMas = (n, a, b) => `${n} ${n === 1 ? a : b}`;
// Hora de cada serie marcada y hora en que partió la sesión de hoy: al tocar Empezar o, si no quedó anotada, con la primera serie
const setsAt = s => Object.values(s?.ex || {}).flat().filter(x => x.ok && x.at).map(x => +new Date(x.at)).filter(Boolean).sort((a, b) => a - b);
function liveT0(r) {
  let l = null; try { l = JSON.parse(localStorage.getItem('mg-live') || 'null'); } catch (e) {}
  const a = setsAt(SES[sid(today, r.id)])[0] || 0, t = l && l.d === today && l.r === r.id ? l.at : 0; return t && a ? Math.min(t, a) : t || a;
}
// Minutos que duró una sesión: de Empezar (o la primera serie) a la última serie marcada
function sesMin(s) { const A = setsAt(s), t = s.date === today && RB[s.r] ? liveT0(RB[s.r]) : A[0]; const m = A.length > 1 ? Math.round((A[A.length - 1] - (t || A[0])) / 6e4) : 0; return m > 0 && m < 300 ? m : 0; }
// Franja de arriba: el logo se estira y es la barra de la sesión, con un tramo por ejercicio que se llena con sus series
function strip() {
  const r = liveR(), L = r ? xs(r) : [], on = L.length > 0, t = $('top'); if (!$('rod')) $('bb').innerHTML = `${PESA.l}<div id="rod"></div>${PESA.r}`; t.classList.toggle('on', on);
  if (!on) { clearInterval(T.clk); T.clk = 0; return; }
  const s = SES[sid(today, r.id)], rod = $('rod'); if (rod.children.length !== L.length) rod.innerHTML = '<i><u></u></i>'.repeat(L.length);
  L.forEach((e, i) => { const a = s ? setsFor(s, e) : [], f = s && exOver(s, e) ? 1 : a.length ? a.filter(x => x.ok).length / a.length : 0; rod.children[i].firstChild.style.width = `${f * 100}%`; });
  clock(); T.clk ||= setInterval(clock, 1000);
}
function clock() { const r = liveR(), t = r && liveT0(r); $('clk').textContent = t ? mmss((Date.now() - t) / 1000) : ''; }
// Hoja que sube desde abajo, para elegir algo sin salir de la pantalla
let onSheetOff = null;
function sheet(h, role = 'dialog') {
  sheetOff(true); const v = document.createElement('div'), d = document.createElement('div'); v.className = 'f-velo'; d.className = 'f-hoja'; d.setAttribute('role', role); d.innerHTML = h; document.body.append(v, d); d.offsetWidth; v.classList.add('on'); d.classList.add('on'); return d;
}
function sheetOff(now) { const f = onSheetOff; onSheetOff = null; document.querySelectorAll('.f-velo,.f-hoja').forEach(n => { n.classList.remove('on'); if (now === true) n.remove(); else setTimeout(() => n.remove(), 320); }); f?.(); }
const sheetOpt = (ic, t, attr, sub = '') => `<button class="f-opt" ${attr}>${ic}<span>${esc(t)}${sub ? `<small>${esc(sub)}</small>` : ''}</span></button>`;

// Con una rutina iniciada hoy y sin terminar, el botón Rutinas pasa a ser "Ejercicios" y abre su lista.
// Cuenta desde que tocas Empezar; si no marcas ninguna serie en 2 horas, vuelve a ser Rutinas.
function liveR() {
  const s = Object.values(SES).filter(s => s.date === today && !s.done && isStarted(s) && RB[s.r]).pop(); if (s) return RB[s.r];
  let l = null; try { l = JSON.parse(localStorage.getItem('mg-live') || 'null'); } catch (e) {}
  return l && l.d === today && Date.now() - l.at < 72e5 && RB[l.r] && !SES[sid(today, l.r)]?.done ? RB[l.r] : null;
}
// Iniciada pero sin ninguna serie marcada: se puede cerrar sin dejar nada anotado
const openEmpty = r => liveR() === r && !isStarted(SES[sid(today, r.id)]);
function setLive() {
  const b = $('n-rut'); if (!b) return; const r = liveR(), k = r ? r.id : ''; if (b.dataset.live === k) return;
  b.dataset.live = k; b.dataset.go = r ? '#/rutina/' + r.id : '#/rutinas'; b.innerHTML = r ? I.list + 'Ejercicios' : I.cards + 'Rutinas';
  if (r) b.setAttribute('aria-label', `Ejercicios de ${r.name}, en curso`); else b.removeAttribute('aria-label');
}
document.addEventListener('click', e => { const b = e.target.closest?.('[data-start]'); if (b) localStorage.setItem('mg-live', JSON.stringify({ d: today, r: b.dataset.start, at: Date.now() })); }, true);
function tab(id) { if (peekHash) return; setLive(); ['n-home', 'n-rut', 'n-com', 'n-pro', 'n-sal'].forEach(x => { const b = $(x); if (!b) return; if (x === id) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); }); if (!sw?.on) menuTo(MAINT.indexOf(id)); }
// Sin botón de volver; todas las páginas llevan el header con el logo. Se sale con el swipe o el menú de abajo.
const back = (go, label, mid) => `<div class="phead">${mid ? `<span class="mid">${esc(mid)}</span>` : ''}</div>`;
const thumb = slug => `<span class="thumb"><img src="${POSTER(slug)}" alt="" loading="lazy"></span>`;
const target = e => isCardio(e) ? [e.target_min ? `${fmtN(e.target_min)} min` : '', e.target_km ? `${fmtN(e.target_km)} km` : ''].filter(Boolean).join(' · ') || 'Cardio'
  : isTime(e) ? `${e.sets} × ${e.target_sec || 30} s` : `${e.sets} × ${e.rep_lo} a ${e.rep_hi}${kgOf(e) !== '' ? ` · ${esc(fmtN(kgOf(e)))} kg` : ''}`;
function ydayTxt() {
  const y = new Date(); y.setDate(y.getDate() - 1); const dn = doneOn(ymd(y));
  if (dn.length) return 'Ayer hiciste ' + dn.map(s => { const v = vol(s); return `${rName(s.r, s.name)}: ${[v.n ? `${v.n} series y ${nfmt(Math.round(v.v))} kg` : '', v.km ? `${fmtN(v.km)} km` : v.min ? `${fmtN(v.min)} min de cardio` : ''].filter(Boolean).join(', ')}`; }).join('; ') + '.';
  const all = Object.values(SES).filter(s => isStarted(s) && s.date < today).sort((a, b) => a.date < b.date ? 1 : -1);
  if (!all.length) return 'Todavía no tienes sesiones registradas.';
  const d = all[0].date; return `Ayer descansaste. Última sesión: ${rName(all[0].r, all[0].name)}, ${d > addDays(today, -7) ? `el ${fmtD(d, { weekday: 'long' })}` : `el ${fmtD(d, { day: 'numeric', month: 'long' })}`}.`;
}

/* ---------- pantallas ---------- */
// Cambios puntuales (DAYS): rutina fijada ese día, o '' = día bloqueado. El plan semanal marca los días que puedes ir.
// Lo automático deja al menos un día de descanso entre rutinas (GAP) y usa el primer día libre después de eso,
// así nunca queda más tiempo del necesario entre una y otra. Un día fijado a mano manda siempre.
const GAP = 2, dayN = ds => Math.round(new Date(ds + 'T12:00').getTime() / 864e5);
const canGo = (ds, d = new Date(ds + 'T12:00')) => !!PLAN[d.getDay()];
function moveTraining(from, to) {
  if (from === to || to < today) return;
  const fc = forecast(400), r = fc[from]; if (!r) return;
  const busy = fc[to], set = {};
  const put = (ds, v) => { if (v === null) delete DAYS[ds]; else DAYS[ds] = v; set[ds] = v; };
  // Desde el primer día tocado en adelante todo se vuelve a calcular
  const lo = from < to ? from : to; Object.keys(DAYS).forEach(k => { if (k >= lo) put(k, null); });
  if (to > from) { const d = new Date(from + 'T12:00'); while (ymd(d) < to) { put(ymd(d), ''); d.setDate(d.getDate() + 1); } }
  put(to, r.id);
  cacheState(); enqueue('days:' + Date.now(), 'PUT', '/days', { days: Object.entries(set).map(([date, routine_id]) => ({ date, routine_id })) });
  navigator.vibrate?.(10); rerender();
  toast(`${r.name} pasa al ${fmtD(to, { weekday: 'long', day: 'numeric' })}. ${to > from ? 'Lo que viene se corre detrás.' : 'Lo que viene se acerca para no dejar días vacíos.'}`);
}
// Qué rutina toca cada día desde hoy: en cada día que puedes ir (y con un día de descanso desde la anterior)
// va la rutina que llevas más tiempo sin hacer (empate: orden de tus rutinas). Se recalcula con cada sesión.
function forecast(days = 70) {
  const last = Object.fromEntries(R.map(r => [r.id, lastDate(r.id)])), out = {}, d = new Date();
  if (!R.length) return out;
  let prev = Object.values(last).sort().pop();
  for (let k = 0; k < days; k++, d.setDate(d.getDate() + 1)) {
    const ds = ymd(d), started = k === 0 && R.find(x => isStarted(SES[sid(today, x.id)]));
    if (started) { out[ds] = started; last[started.id] = prev = ds; continue; }
    const pinned = R.includes(RB[DAYS[ds]]) ? RB[DAYS[ds]] : null, pinOld = !!RB[DAYS[ds]] && !pinned;
    if (!pinned && ((ds in DAYS && !pinOld) || !canGo(ds, d) || (prev > '0' && dayN(ds) - dayN(prev) < GAP))) continue;
    // Una rutina fijada en un día próximo no se adelanta a otro día antes de esa fecha
    const soon = new Set(Object.entries(DAYS).filter(([x, id]) => id && x > ds && x <= ymd(new Date(d.getTime() + 10 * 864e5))).map(([, id]) => id));
    const r = pinned || [...R].filter(x => !soon.has(x.id)).sort((a, b) => last[a.id].localeCompare(last[b.id]) || a.position - b.position)[0] || [...R].sort((a, b) => last[a.id].localeCompare(last[b.id]))[0];
    out[ds] = r; last[r.id] = prev = ds;
  }
  return out;
}
/* ---------- un gráfico por vez ----------
   Los números van en una fila; el que tocas se ve grande debajo.
   Todo punto y toda barra lleva su valor y su fecha. */
const gW = () => Math.min(innerWidth, 620) - 36;
// D: [{ l, v, sub }]. line: curva; si no, barras desde cero. goal: línea de meta. over: sobre ese valor, en rojo. min: rango mínimo de la curva.
function graf(D, o = {}) {
  D = D.slice(-Math.max(4, Math.floor(gW() / 38))); // solo las que caben con su fecha entera
  const V = D.filter(d => d.v != null).map(d => d.v); if (!V.length) return ''; const W = gW(), n = D.length, w = W / n, T = o.fmt || fmtN, H = o.h || (o.line ? 126 : 146), last = D.findLastIndex(d => d.v != null), txt = (c, x, y, t) => `<text class="${c}" x="${x.toFixed(1)}" y="${y.toFixed(1)}">${t}</text>`; let g = '', lab = '';
  if (o.line) {
    const pad = Math.max(0, (o.min || 0) - (Math.max(...V) - Math.min(...V))) / 2, mx = Math.max(...V) + pad, mn = Math.min(...V) - pad, y = v => mx === mn ? H / 2 - 6 : 28 + (mx - v) / (mx - mn) * (H - 74), P = D.map((d, i) => d.v == null ? null : [w * i + w / 2, y(d.v), i]).filter(Boolean);
    if (o.ref != null && o.ref >= mn && o.ref <= mx) g += `<path class="m" d="M0 ${y(o.ref).toFixed(1)}H${W}"/>`;
    g += `<path d="M${P.map(p => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('L')}" fill="none" stroke="${o.c}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>`;
    P.forEach(([x, yy, i]) => { const z = i === last; g += `<circle cx="${x.toFixed(1)}" cy="${yy.toFixed(1)}" r="${z ? 6 : 4}" fill="${z ? '#fff' : o.c}"${z ? ` stroke="${o.c}" stroke-width="4"` : ''}/>`; lab += txt(z ? 'h' : 'v', x, yy - 12, T(D[i].v)); });
  } else {
    const sub = D.some(d => d.sub), bh = H - (sub ? 58 : 42), mx = Math.max(...V, o.goal || 0) || 1, bw = Math.min(40, w - 10);
    if (o.goal) g += `<path class="m" d="M0 ${(18 + bh - o.goal / mx * bh).toFixed(1)}H${W}"/>`;
    D.forEach((d, i) => { const x = w * i + (w - bw) / 2, z = i === last, hot = o.over && d.v > o.over; if (d.v == null) { lab += txt('', x + bw / 2, 12 + bh, '–'); return; } const h = Math.max(3, d.v / mx * bh), y = 18 + bh - h, r = Math.min(5, h);
      g += `<path d="M${x.toFixed(1)} ${18 + bh}v${(r - h).toFixed(1)}q0-${r} ${r}-${r}h${(bw - 2 * r).toFixed(1)}q${r} 0 ${r} ${r}v${(h - r).toFixed(1)}z" fill="${hot ? OVER : o.c}"${z || hot || d.on ? '' : ' opacity=".45"'}/>`; lab += txt(z ? 'h' : 'v', x + bw / 2, y - 6, d.t || T(d.v)); if (d.sub) lab += txt('s', x + bw / 2, 18 + bh + 34, d.sub); });
  }
  const by = o.line ? H - 4 : H - (D.some(d => d.sub) ? 58 : 42) + 35; D.forEach((d, i) => { lab += txt(i === last ? 'h' : '', w * i + w / 2, by, d.l); });
  return `<svg class="f-gr" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(D.filter(d => d.v != null).map(d => `${d.l}: ${d.t || T(d.v)}${d.sub ? `, ${d.sub}` : ''}`).join('; '))}">${g}${lab}</svg>`;
}
// Fila de números con uno elegido. Cada pantalla recuerda el suyo.
const numK = {};
const numOn = (key, L) => { const k = numK[key] ??= localStorage.getItem('mg-num-' + key) || ''; return L.find(x => x.k === k) || L[0]; };
function numeros(key, L) {
  L = L.filter(Boolean); if (!L.length) return ''; const on = numOn(key, L), c = L.length > 4 ? Math.min(Math.ceil(L.length / 2), innerWidth < 360 ? 3 : 4) : L.length;
  return `<div class="f-nm">${L.length > 1 ? `<div class="f-kp" role="group" aria-label="Qué número ver" style="--n:${c}">${L.map(x => `<button data-num="${key}" data-k="${x.k}" aria-pressed="${x === on}"><small>${x.n}</small><b class="num">${x.v}</b></button>`).join('')}</div>` : ''}${on.g}<p class="f-cn">${on.t}${on.go ? ` <button class="linkbtn" data-go="${on.go}"${on.pv ? ` data-pv="${on.pv}"` : ''}>Ver más</button>` : ''}</p>${on.how ? `<details class="ixhow"><summary>Cómo leerlo</summary>${on.how}</details>` : ''}</div>`;
}
const d7 = () => Array.from({ length: 7 }, (_, j) => addDays(today, j - 6)), lHoy = d => d === today ? 'Hoy' : dShort(d), lDia = d => d === today ? 'Hoy' : `${innerWidth < 360 ? DL[pd(d).getDay()][0].toUpperCase() : DN[pd(d).getDay()]} ${pd(d).getDate()}`; // en un teléfono angosto, L 25
// Kilos movidos cada 7 días, en toneladas
function nCarga(r, n = 6) {
  const W = weeksBack(n).map(w => ({ l: w.l, v: sumBetween(w.a, w.b, 'v') / 1000 })), f = W.findIndex(w => w.v); if (f < 0) return null; const L = W.slice(Math.min(f, n - 1)), v = L[L.length - 1].v, B = L.slice(0, -1), mx = Math.max(0, ...B.map(w => w.v)), one = x => fmtN(Math.round(x * 10) / 10);
  const pv = r && Object.values(SES).filter(s => s.r === r.id && s.date < today && isStarted(s)).sort((a, b) => a.date < b.date ? 1 : -1)[0], more = pv ? vol(pv).v / 1000 : 0, b7 = B[B.length - 1]?.v || 0;
  const t = B.length > 1 && v > mx ? '<b>Son tus 7 días más cargados hasta ahora.</b>' : more ? `Con ${esc(r.name)} de hoy llegas cerca de ${one(v + more)}.` : b7 ? `${one(Math.abs(v - b7))} ${v >= b7 ? 'más' : 'menos'} que en los 7 días anteriores.` : '';
  return { k: 'carga', n: 'Carga', v: tons(v * 1000), g: graf(L, { c: '#ff5a1f', fmt: x => tons(x * 1000) }), t: `Toneladas cada 7 días. ${t}`, go: '#/progreso', pv: 'fuerza' };
}
function nPeso(weekly) {
  const o = weightNow(); if (!o) return null; const wk = weekly && o.weeks.length, P = wk ? o.weeks : o.days, x = o.tot;
  return { k: 'peso', n: 'Peso', v: wKg(wk && o.a.v ? o.a.v : o.l.v), g: graf(P, { line: 1, c: '#ff5a1f', fmt: wKg, min: 2 }), t: `Kilos. ${x === null ? 'Este es tu punto de partida.' : !x ? `Igual que el ${esc(dMesL(o.s.date))}.` : `<b${x < 0 ? ' class="mej"' : ''}>${wKg(Math.abs(x))} kg ${x < 0 ? 'menos' : 'más'}</b>${o.byAvg ? ' en promedio' : ''} desde el ${esc(dMesL(o.s.date))}.`}`, go: '#/progreso', pv: 'cuerpo' };
}
// Pasos de cada día y, en verde, los minutos de cardio. Debajo, pisos y horas de pie.
function nPasos() {
  const D = HL?.D || {}, W = d7().map(d => ({ d, p: D[d]?.pasos || 0, m: Math.round(cardioMin(d)) })); if (!HL || !W.some(x => x.p || x.m)) return null;
  const P = W.filter(x => x.p && x.d < today), avg = P.length ? P.reduce((a, x) => a + x.p, 0) / P.length : 0, min = W.reduce((a, x) => a + x.m, 0), av = k => { const L = W.filter(x => x.d < today && D[x.d]?.[k] !== undefined).map(x => D[x.d][k]); return L.length ? fmtN(Math.round(L.reduce((a, b) => a + b, 0) / L.length * 10) / 10) : ''; }, pi = av('pisos'), pie = av('pie');
  return { k: 'pasos', n: 'Pasos', v: avg ? kc(avg) : '–', g: graf(W.map(x => ({ l: lDia(x.d), v: x.p || null, sub: x.m ? `${x.m} min` : '' })), { c: CSTEP, fmt: kc, goal: 7000, h: 152 }), t: `Al día en promedio${W[6].p ? ', sin contar hoy' : ''}; la línea es tu meta de 7.000. En verde, tus minutos de cardio: <b${min >= 150 ? ' class="mej"' : ''}>${min} de 150</b>.${pi ? ` Subes ${pi} pisos al día${pie ? ` y pasas ${pie} horas de pie` : ''}.` : ''}`, go: '#/progreso', pv: 'cuerpo' };
}
function nVo2() {
  const o = vo2Now(); if (!o) return null;
  return { k: 'vo2', n: 'VO2 máx', v: fmtN(o.l.v), g: graf(o.V.slice(-7).map(x => ({ v: x.v, l: lHoy(x.d) })), { line: 1, c: '#0ea48f', min: 1 }), t: `${o.name ? `${o.name}. ` : ''}${o.dif ? `${o.dif > 0 ? 'Subió' : 'Bajó'} <b${o.dif > 0 ? ' class="mej"' : ''}>${fmtN(Math.abs(o.dif))}</b> desde que empezaste. ` : ''}${vo2Goal(o)}`, go: '#/progreso', pv: 'cuerpo' };
}
/* ---------- Firme ----------
   Primero lo de hoy, grande: qué te toca, cómo amaneciste y un botón. Después la semana, por qué amaneciste así, el índice, lo que va del día y tus
   números, de a uno por vez. El detalle de cada cosa vive en su pestaña, a un toque. */
// Figura que presenta una rutina: la más reconocible de sus ejercicios
const HFIG = ['machine-hip-thrust', 'machine-pec-fly', 'machine-assisted-pull-up', 'bodyweight-squat', 'bodyweight-knee-push-ups', 'incline-push-up'];
const figR = r => { const L = r ? xs(r).filter(e => conLuz(e.slug)) : [], S = L.map(e => e.slug); return HFIG.find(s => S.includes(s)) || (L.find(e => !isCardio(e)) || L[0])?.slug || ''; };
// Escala y lugar de la figura en la portada, según lo que ocupa en su video. Las anchas se salen un poco por la derecha.
function hFig(s) {
  if (!conLuz(s)) return ''; const [a, b, c, d] = LUZ[s], h = (d - b) / 100, w = (c - a) / 100, k = Math.min(1.64 / h, 1.2 / w), H = k / 1.8 * h;
  return `<img class="h-fig" src="/mk/${s}/luz-a.webp" alt="" style="--fw:${k.toFixed(3)};--fx:${((a + c) / 200).toFixed(3)};--fy:${(.15 + Math.max(0, .7 - H) / 2 - k / 1.8 * b / 100).toFixed(3)};--cx:${H * 1.8 * w / h > 1.05 ? 58 : 54}%">`;
}
// Título de la portada: en una línea si cabe grande; si no, en dos
function hTit(s) {
  const W = Math.min(innerWidth, 620) - 37, one = tam(s, [76, 68, 60, 54, 48]), fit = px => { MT.font = `800 ${px}px "Plus Jakarta Sans",system-ui,sans-serif`; return t => MT.measureText(t).width - .045 * px * t.length <= W; };
  if (fit(one)(s)) return one; const P = s.split(' ');
  return [48, 44, 40, 36].find(px => { const f = fit(px); let l = '', n = 1; for (const p of P) { if (!f(p)) return false; const t = l ? `${l} ${p}` : p; if (f(t)) l = t; else { n++; l = p; } } return n < 3; }) || 32;
}
const hero = (o, fig) => `<section class="h-hero${o.cls || ''}" style="--rc:${o.c || 'var(--acc)'}"><div class="h-glow"></div>${hFig(fig)}<div class="h-sh"></div>
  <div class="h-hr"><span>${esc(cap(fmtD(today)))}</span><button id="bell" aria-label="Recordatorio de hoy">${I.bell}</button><button data-go="#/medidas" aria-label="Tus medidas"><i>F</i></button></div>
  <div class="h-ht"><small>${o.tag}</small><h1 style="font-size:${hTit(o.t)}px">${esc(o.t)}</h1><p>${o.p}</p></div></section>`;
// Cómo amaneciste, en una línea bajo la portada. En un día libre dice para qué te alcanza, no cuánto levantar.
function hReady(libre) {
  const r = readyNow(), v = r && r.score !== null ? r : null, row = (ic, b, s) => `<button class="h-rl" data-go="#/salud">${ic}<span><b>${b}</b><small>${s}</small></span></button>`;
  if (!v) return !r && waits() ? row(readyIcon({ score: 0, none: true, lv: {} }), HL ? 'Esperando tus datos de hoy' : 'Buscando tus datos', HL ? 'Llegan de tu reloj al despertar.' : 'De tu Apple Watch.') : '';
  if (v.old) return row(readyIcon({ ...v, lv: { c: '#767d88' } }), 'Falta la preparación de hoy', `Ayer tuviste ${v.score} de 10. La de hoy llega al despertar.`);
  const { bad } = v, w = [bad.s && 'dormiste poco', bad.p && 'tu pulso está alto', bad.v && (bad.p ? 'su variabilidad está baja' : 'la variabilidad de tu pulso está baja'), bad.r && 'respiraste más rápido', bad.t && 'tu temperatura subió'].filter(Boolean);
  const yv = libre ? doneOn(addDays(today, -1)).reduce((n, s) => n + vol(s).v, 0) : 0, name = !libre ? v.t : v.score >= 5 ? 'Bien para caminar' : v.score >= 2 ? 'Ve con calma' : 'Mejor descansa';
  return row(readyIcon(v), name, `Amaneciste ${v.score} de 10${w.length ? `: ${esc(yList(w))}` : ''}. ${libre ? yv ? `Ayer moviste ${tons(yv)} toneladas.` : '' : v.tip}`);
}
// Recién terminada la rutina, lo que sigue es comer
function hFood() {
  const fd = foodDay(), g = goalAt(fd); if (!g || fd !== today) return ''; const e = foodSum(foodOn(fd)), k = Math.round(g.kcal - e.kcal), p = Math.round((g.protein || 0) - e.protein); if (k < 100) return '';
  return `<div class="h-rl h-fd"><span><b>Ahora toca comer</b><small>${p > 4 ? `Te faltan ${p} g de proteína y te quedan ${kc(k)} kcal.` : `Te quedan ${kc(k)} kcal y ya cumpliste la proteína.`}</small></span><button class="f-btn p" data-go="#/foto/${foodDay()}">${I.cam || I.plus} Anotar</button></div>`;
}
function home() {
  tab('n-home'); dock();
  // Lo que toca se adapta a lo que hiciste: la rutina que llevas más tiempo sin hacer (empate: orden de tus rutinas).
  // Si hoy ya empezaste una, se muestra esa. El plan semanal solo decide si hoy es día de entrenar o de descanso.
  const lv = liveR(), FC = once('fc70', () => forecast()), t = (lv && R.includes(lv) ? lv : FC[today]) || null, nd = Object.keys(FC).filter(d => d > today).sort()[0], nx = nd ? FC[nd] : [...R].sort((a, b) => lastDate(a.id).localeCompare(lastDate(b.id)) || a.position - b.position)[0];
  const ses = t && SES[sid(today, t.id)], on = isStarted(ses), mode = !R.length ? 'nada' : !t ? 'libre' : ses?.done ? 'lista' : on || t === lv ? 'curso' : 'toca', cta = b => `<div class="h-cta">${b}</div>`, go = (txt, url, c = 'p', a = '') => `<button class="f-btn ${c}" data-go="${url}"${a}>${txt}${c === 'p' ? ' ' + I.arrow : ''}</button>`;
  const what = r => { const l = lastDate(r.id); return `${nMas(r.ex.length, 'ejercicio', 'ejercicios')}, unos ${routineMin(r)} minutos. ${l > '0' ? `Última vez ${esc(dMes(l))}.` : 'Es tu primera vez con ella.'}`; };
  const top = {
    nada: () => hero({ tag: 'Para empezar', t: 'Arma tu rutina', p: 'Elige tus ejercicios y define series, peso o minutos.' }, 'machine-hip-thrust') + cta(go('Configurar rutinas', '#/config')),
    toca: () => hero({ tag: 'Hoy te toca', t: t.name, p: what(t), c: t.color }, figR(t)) + hReady() + cta(go('Empezar', `#/ej/${t.id}/0`, 'p', ` data-start="${t.id}"`)),
    libre: () => hero({ cls: ' off', tag: 'Hoy no te toca', t: 'Descansa', p: `${nd === addDays(today, 1) ? 'Mañana' : nd ? esc(cap(fmtD(nd, { weekday: 'long' }))) : 'Después'} sigue ${esc(nx.name)}, ${nMas(nx.ex.length, 'ejercicio', 'ejercicios')}.`, c: nx.color }, figR(nx)) + hReady(true) + cta(go(nd === addDays(today, 1) ? 'Adelantar la de mañana' : 'Hacerla hoy', `#/rutina/${nx.id}`, 'g')),
    curso: () => {
      const L = xs(t), i = on ? nextIdx(t, ses) : 0, e = L[i], all = on && L.every(x => exOver(ses, x)), a = on && e ? setsFor(ses, e) : [], j = a.findIndex(x => !x.ok), x = a[j], P = on ? prog(t, ses) : null, v = on ? vol(ses) : null, full = on ? L.filter(x => exOver(ses, x)).length : 0, m = Math.max(1, Math.round((Date.now() - liveT0(t)) / 6e4));
      const goal = !x || isCardio(e) ? esc(e ? target(e).replace(' · ', ', ') : '') : `Serie ${j + 1} de ${a.length}: ${esc(serTxt(e, { ...x, reps: valOf(e, x, 'reps'), seconds: valOf(e, x, 'seconds') }))}`;
      return all ? hero({ tag: 'Ya marcaste todo', t: t.name, p: 'Solo falta terminar la rutina para guardarla.', c: t.color }, figR(t)) + cta(go('Terminar', `#/rutina/${t.id}`)) + hStats(full, L.length, v, m, P)
        : hero({ tag: on ? `${esc(t.name)}: vas en` : `${esc(t.name)}: partes con`, t: e?.name || t.name, p: goal, c: t.color }, conLuz(e?.slug) ? e.slug : figR(t)) + cta(go('Continuar', `#/ej/${t.id}/${i}`) + (on ? '' : '<button class="f-btn n" data-unlive>Cerrar sin hacerla</button>')) + (on ? hStats(full, L.length, v, m, P) : '');
    },
    lista: () => {
      const D = discos(ses), v = vol(ses), min = sesMin(ses), sel = D.find(x => x.k === discOn) || null, T = sesTot(D, v), sum = `${esc(t.name)}: ${v.n ? nMas(v.n, 'serie', 'series') : fmtN(v.km) + ' km'}${min ? ` en ${nMas(min, 'minuto', 'minutos')}` : ''}`, txt = `${T[0]} ${T[1]}`;
      return `<section class="h-hero des" style="--rc:${t.color}"><div class="h-glow"></div><div class="h-hr"><span>${esc(cap(fmtD(today)))}</span><button id="bell" aria-label="Recordatorio de hoy">${I.bell}</button><button data-go="#/medidas" aria-label="Tus medidas"><i>F</i></button></div>
        <div class="h-ht"><small>Listo por hoy</small><h1 class="num" style="font-size:${tam(txt, [54, 50, 46, 42, 38, 34, 30])}px">${txt}</h1><p>${sel ? `<b>${esc(sel.name)}</b> ${esc(sel.txt)}` : sum}</p></div>${D.length ? barra(D, sel, false) : ''}</section>` + cta(go('Ver la sesión', `#/sesion/${ses.id}`, 'g')) + hFood();
    } }[mode]();
  const wk = R.length ? `<section class="h-wk">${weekStrip(FC)}<div class="h-wc"><span><b>${monthN()}</b> ${monthN() === 1 ? 'sesión' : 'sesiones'} este mes</span><span>${I.fire}<b>${nMas(weekStreak(), 'semana', 'semanas')}</b> de racha</span></div></section>` : '';
  const S = { p: hWhy(), i: hIdx(), d: hDay(), n: hNum(mode === 'toca' ? t : null) }, order = mode === 'toca' || mode === 'libre' ? 'pidn' : 'dipn';
  VIEW.html = `${top}${wk}${[...order].map(k => S[k]).join('')}`;
}
const hStats = (full, n, v, m, P) => `<div class="f-est h-est"><span><b class="num">${full} de ${n}</b><small>ejercicios</small></span><span><b class="num">${v.v ? kc(v.v) : P.d}</b><small>${v.v ? 'kg movidos' : P.d === 1 ? 'serie' : 'series'}</small></span><span><b class="num">${m < 300 ? m : '–'} min</b><small>entrenando</small></span></div>`;
const hSec = (t, h, go = '') => `<section class="h-sec"><h2>${t}</h2>${go ? `<button class="h-in" data-go="${go}">${h}</button>` : h}</section>`;
// Los tres rangos que explican el puntaje
function hWhy() {
  const v = readyNow(); if (!v) return ''; const { h, S, P, V, bad, old } = v;
  return hSec(old ? 'Así amaneciste ayer' : v.score === null ? 'Cómo amaneciste' : `Por qué amaneciste con ${v.score}`, `<span class="h-rg${old ? ' old' : ''}">${rangeRow(old ? 'Sueño' : 'Sueño anoche', h.sueno && hm(h.sueno), 'h', h.sueno, S, bad.s, hm)}${rangeRow('Pulso en reposo', Math.round(h.pulso), 'lpm', h.pulso, P, bad.p, Math.round)}${rangeRow('Variabilidad', Math.round(h.vfc), 'ms', h.vfc, V, bad.v, Math.round)}</span>`, '#/salud');
}
function hIdx() {
  if (!R.length) return ''; const c = ixNow(), D = ixHist(c);
  return `<section class="h-sec"><button class="h-ix" data-go="#/progreso" aria-label="Índice FIRME ${c.idx} de 100, ${idxName(c.idx)}. Ver detalle"><span><small>Índice FIRME</small><strong class="num" style="color:${idxCol(c.idx)}">${c.idx}</strong><b>${idxName(c.idx)}</b></span>${D.length > 1 ? ixBars(D, 62) : '<span class="h-nx">Recién empieza</span>'}</button></section>`;
}
// Lo que va de hoy: tres números, cada uno lleva a su pestaña. Sin datos del reloj todavía, muestra los de ayer y lo dice.
function hDay() {
  const D = HL?.D || {}, some = x => x && (x.pasos || x.activa), h = D[today] || {}, y = D[addDays(today, -1)], old = !some(h) && some(y), m = old ? y : h, wait = waits();
  const fd = foodDay(), g = goalAt(fd), t = foodSum(foodOn(fd)).kcal, A = spendDays(28).map(d => D[d].activa), mn = A.length >= 7 ? median(A) : 0;
  const c = (go, n, val, of, p, col = 'var(--acc)', was) => `<button data-go="${go}"${go === '#/progreso' ? ' data-pv="cuerpo"' : ''}${was ? ' class="old"' : ''}><small>${n}${was ? ' ayer' : ''}</small><b class="num">${val}</b>${p === null ? '' : pctBar(p, col)}<small>${of}</small></button>`;
  const L = [g && c('#/comidas', 'Comida', kc(t), `de ${kc(g.kcal)} kcal`, t / g.kcal, t > g.kcal ? OVER : 'var(--acc)', fd !== today), (m.pasos || wait) && c('#/progreso', 'Pasos', m.pasos ? kc(m.pasos) : '–', m.pasos ? 'de 7.000' : 'sin datos aún', (m.pasos || 0) / 7000, CSTEP, old && m.pasos), (m.activa || wait) && c('#/progreso', 'Movimiento', m.activa ? kc(m.activa) : '–', m.activa ? (mn ? `normal ${kc(mn)} kcal` : 'kcal') : 'sin datos aún', m.activa && !mn ? null : (m.activa || 0) / (mn || 1), CMOVE, old && m.activa)].filter(Boolean);
  return L.length ? hSec('Lo que va de hoy', `<div class="h-td" style="grid-template-columns:repeat(${L.length},minmax(0,1fr))">${L.join('')}</div>`) : '';
}
const hNum = r => { const h = numeros('firme', [nCarga(r), nPeso(), nPasos(), nVo2()]); return h && hSec('Tus números', h); };
// Mismos cuadros, íconos y colores que Historial: lleno = lo que hizo, contorno = le toca. Un día que toca se puede arrastrar a otro.
// Se ve la semana, y con la flecha el mes completo con lo que viene; arrastrar funciona igual en los dos.
// Un solo calendario para Firme y Plan. Tocar un día no saca de la pantalla: dice debajo qué hay ese día.
let calOpen = false, calSel = null;
function daySel(FC) {
  if (!calSel) return ''; const d = calSel, A = actsOn(d), r = d >= today && !doneOn(d).length ? FC[d] : null, col = AK.gym[1], ico = r ? gIco(zoneR(r)) : '';
  const inner = `<i${r ? ` style="--k:${col}"` : ''}>${ico}</i><span><small>${esc(d === today ? 'Hoy' : cap(fmtD(d)))}</small><b>${esc(r ? `Te toca ${r.name}` : d < today ? 'Sin entrenamiento' : 'Descanso')}</b></span>`;
  return `<div class="dsel" aria-live="polite">${A.length ? `<div class="hsel">${A.map(actRow).join('')}</div>` : ''}${r ? `<button class="wsel due" data-go="#/rutina/${r.id}">${inner}${I.chev}</button>` : A.length ? '' : `<div class="wsel">${inner}</div>`}</div>`;
}
function weekStrip(FC, full) {
  const open = full || calOpen; if (open) FC = once('fc400', () => forecast(400));
  const mon = monOf(new Date()), y = cal.getFullYear(), m = cal.getMonth(), seen = [], due = [];
  // Un cuadro por día: manda lo que toca, si falta hacerlo; si no, lo primero que hizo. Otro tipo de actividad el mismo día va como punto en la esquina
  const cell = (ds, name) => { const A = actsOn(ds), rr = ds >= today && !doneOn(ds).length ? FC[ds] : null, k = rr ? 'gym' : A.length ? actK(A[0]) : '', x = A.map(actK).find(q => q !== k || rr); seen.push(...A); if (rr) due.push(rr);
    return `<button class="dc${ds === today ? ' now' : ''}${rr ? ' due' : k ? ' did' : ds > today ? ' fut' : ''}" data-day="${ds}"${rr ? ' data-fc="1"' : ''}${k ? ` style="--k:${AK[k][1]}"` : ''} aria-pressed="${ds === calSel}" aria-label="${esc(`${fmtD(ds)}: ${[...A.map(actName), rr ? 'te toca ' + rr.name : ''].filter(Boolean).join(' y ') || (ds < today ? 'sin entrenamiento' : 'descanso')}`)}">${name ? `<small>${ds === today ? 'Hoy' : DN[pd(ds).getDay()]}</small>` : ''}<i>${rr ? gIco(zoneR(rr)) : k ? actIco(A[0]) : ''}<b>${pd(ds).getDate()}</b>${x ? `<u style="background:${AK[x][1]}"></u>` : ''}</i></button>`; };
  const grid = open ? [1, 2, 3, 4, 5, 6, 0].map(d => `<small>${DN[d]}</small>`).join('') + '<span></span>'.repeat((new Date(y, m, 1).getDay() + 6) % 7) + Array.from({ length: new Date(y, m + 1, 0).getDate() }, (_, i) => cell(`${y}-${pad(m + 1)}-${pad(i + 1)}`)).join('')
    : Array.from({ length: 7 }, (_, i) => { const d = new Date(mon); d.setDate(mon.getDate() + i); return cell(ymd(d), true); }).join('') + `<button class="wmore" data-cal aria-expanded="false" aria-label="Ver el mes completo">${I.down}</button>`;
  if (!open) return `<div class="week">${grid}</div>${daySel(FC)}`;
  return `<div class="mhead"><b>${esc(cap(dfmt(new Date(y, m, 1), { month: 'long', year: 'numeric' })))}</b><span><button data-m="-1" aria-label="Mes anterior">${I.chev}</button><button data-m="1" aria-label="Mes siguiente">${I.chev}</button>${full ? '' : `<button class="wless" data-cal aria-expanded="true" aria-label="Ver solo la semana">${I.down}</button>`}</span></div><div class="week all">${grid}</div>
    ${calLg(seen, due)}${daySel(FC) || '<p class="whint">Toca un día para verlo. Mantenlo presionado para moverlo.</p>'}`;
}
// Kilos movidos cada 7 días, en toneladas
const tons = v => nfmt(v / 1000, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
// Sesiones del mes y racha: en Rendimiento, y en Firme con totalsHome()
const monthN = () => Object.values(SES).filter(s => isStarted(s) && s.date.slice(0, 7) === today.slice(0, 7)).length;
function weekStreak() { const ds = new Set(Object.values(SES).filter(isStarted).map(s => ymd(monOf(pd(s.date))))); let n = 0; const d = monOf(new Date()); if (!ds.has(ymd(d))) d.setDate(d.getDate() - 7); while (ds.has(ymd(d))) { n++; d.setDate(d.getDate() - 7); } return n; }
const rutSeg = p => `<div class="seg f-top" role="group" aria-label="Rutinas o plan"><button data-go="#/rutinas" aria-pressed="${!p}">Rutinas</button><button data-go="#/plan" aria-pressed="${p}">Plan</button></div>`;
const fRow = (t, sub, go, a = '') => `<button class="f-rw" data-go="${go}"${a}><span><b>${t}</b>${sub ? `<small>${sub}</small>` : ''}</span>${I.chev}</button>`;
/* ---------- Rutinas ----------
   Un afiche por rutina: la que toca, grande; las demás en el orden en que vienen. */
function poster(r, i, n, FC, lv) {
  const nd = Object.keys(FC).filter(d => FC[d] === r).sort()[0], ld = lastDate(r.id), big = !i, dia = nd && fmtD(nd, { weekday: 'long', day: 'numeric', ...(nd.slice(0, 7) === today.slice(0, 7) ? {} : { month: 'short' }) }).replace('.', '');
  const when = r === lv ? 'En curso' : ld === today ? 'Hecha hoy' : nd === today ? 'Te toca hoy' : nd === addDays(today, 1) ? (big ? 'Te toca mañana' : 'Mañana') : nd ? (big ? `Sigue el ${dia}` : cap(dia)) : 'Sin fecha', last = ld > '0' ? `Última vez ${esc(dMes(ld))}` : 'Sin entrenar todavía', s = figR(r), wide = i === n - 1 && i % 2 === 1; // la última sola ocupa las dos columnas
  return `<button class="p-r${big ? ' one' : wide ? ' p-w' : ''}" data-go="#/rutina/${r.id}" style="--rc:${r.color}"><i class="h-glow"></i>${pFig(s, big ? [1.16, .84, 62, .03] : wide ? [1.25, 1.02, 74, .02] : [.92, .7, 55, .04])}<i class="p-sh"></i><span class="p-t"><em>${esc(when)}</em><b${big ? ` style="font-size:${tam(r.name, [46, 42, 38, 34, 30, 26, 23], 108)}px"` : ''}>${esc(r.name)}</b><small>${nMas(r.ex.length, 'ejercicio', 'ejercicios')}${big ? `. ${last}` : ''}</small></span>${big ? `<i class="p-go">${I.arrow}</i>` : ''}</button>`;
}
// Figura dentro de un afiche: ancho y alto máximos según el alto del afiche, dónde queda su centro y cuánto aire lleva arriba
function pFig(s, [W, H, cx, y]) {
  if (!conLuz(s)) return ''; const [a, b, c, d] = LUZ[s], k = Math.min(H * 1.8 / ((d - b) / 100), W / ((c - a) / 100)), h = k / 1.8 * (d - b) / 100;
  return `<img class="p-f" src="/mk/${s}/luz-a.webp" alt="" style="--fw:${k.toFixed(3)};--fx:${((a + c) / 200).toFixed(3)};--fy:${(y + (H - h) / 2 - k / 1.8 * b / 100).toFixed(3)};--cx:${cx}%">`;
}
function routines() {
  tab('n-rut'); dock();
  const g = gOf({ group_id: GACT }), lv = liveR(), FC = once('fc70', () => forecast()), nd = r => Object.keys(FC).filter(d => FC[d] === r).sort()[0] || '9', hoy = r => r === lv ? '0' : lastDate(r.id) === today ? '8' + nd(r) : nd(r);
  const L = [...R].sort((a, b) => hoy(a).localeCompare(hoy(b)) || lastDate(a.id).localeCompare(lastDate(b.id)) || a.position - b.position);
  VIEW.html = `${rutSeg(false)}${L.length ? `<div class="p-gr">${L.map((r, i) => poster(r, i, L.length, FC, lv)).join('')}</div>` : `<div class="card mute">Este grupo todavía no tiene rutinas. <button class="linkbtn" id="newr">Crear una rutina</button></div>`}
  <div class="f-rws">${fRow('Grupos de rutinas', `Activo: ${esc(g.name)}`, '#/grupos')}${fRow('Configurar rutinas', 'Crear, ordenar y editar', '#/config')}${fRow('Historial', 'Todo lo que has entrenado', '#/progreso', ' data-pv="historial"')}</div>`;
}
const gLast = g => RALL.filter(r => r.group_id === g.id).map(r => lastDate(r.id)).sort().pop() || '';
// Encender un grupo apaga el que estaba activo. Al apagar el activo vuelve el anterior: siempre queda uno.
const gSwitch = g => G.length < 2 ? '' : `<button class="gtog" role="switch" aria-checked="${g.id === GACT}" aria-label="${esc(g.name)}" data-gtog="${g.id}"><i></i></button>`;
function prevGroup() {
  const others = G.filter(x => x.id !== GACT), pv = others.find(x => x.id === localStorage.getItem('mg-prevg'));
  return pv || others.sort((a, b) => gLast(b).localeCompare(gLast(a)) || a.position - b.position)[0];
}
function activateGroup(g) {
  localStorage.setItem('mg-prevg', GACT);
  G.forEach(x => x.active = x.id === g.id ? 1 : 0); GACT = g.id; setActiveR(); cacheState(); enqueue('gact', 'PUT', '/groups/' + g.id, { active: 1 }); toast(`Activo: ${g.name}`);
  if (location.hash === '#/rutinas') rerender(); else go('#/rutinas');
}
function gCard(g) { const rs = RALL.filter(r => r.group_id === g.id), ld = gLast(g);
  return `<div class="grow"><button class="rcard" data-go="#/grupo/${g.id}"><span class="bar" style="background:${g.id === GACT ? 'var(--acc)' : '#4b5058'}"></span><span><h3>${esc(g.name)}</h3><span class="small">${rs.length} rutina${rs.length === 1 ? '' : 's'}${ld > '0' ? ` · última vez ${esc(fmtD(ld, { day: 'numeric', month: 'short', year: 'numeric' }))}` : ''}</span></span>${I.chev}</button>${gSwitch(g)}</div>`; }
function groups() {
  tab('n-rut'); dock();
  // Todo lo de grupos vive aquí; en Rutinas solo queda el enlace del grupo activo
  const A = G.filter(g => g.id !== GACT).sort((a, b) => a.position - b.position), one = G.length < 2;
  VIEW.html = `${back('#/rutinas', 'Rutinas')}<h1>Grupos de rutinas</h1><p class="lead">${one ? 'El grupo activo es el que entrenas.' : 'Entrenas con un grupo a la vez. Enciende otro para cambiarte: el actual se archiva sin perder nada.'}</p>
  <h2>Activo</h2>${gCard(gOf({ group_id: GACT }))}
  ${A.length ? `<h2>Archivados</h2>${A.map(gCard).join('')}` : ''}
  <h2>Nuevo grupo</h2><div class="newg"><input id="gname" maxlength="60" placeholder="Nombre del grupo" aria-label="Nombre del grupo nuevo"><button class="primary" id="newg" style="flex:none;padding:0 18px">${I.plus} Crear</button></div>
  <p class="small" style="margin-top:14px">Los pesos y récords de cada ejercicio se mantienen entre grupos: si repites un ejercicio, parte desde tu último peso.</p>`;
}
const nEx = x => `<span class="rnx"><b>${x.ex.length}</b><small>${x.ex.length === 1 ? 'ejercicio' : 'ejercicios'}</small></span>`;
function group(g) {
  tab('n-rut'); const act = g.id === GACT, rs = RALL.filter(r => r.group_id === g.id);
  VIEW.html = `${back('#/grupos', 'Grupos')}<h1>${esc(g.name)}</h1><p class="lead">${act ? 'Grupo activo' : 'Grupo archivado: puedes ver cómo era y dónde quedaste'}</p>
  <label class="small" for="gn">Nombre</label><input id="gn" class="gname" value="${esc(g.name)}" maxlength="60" data-gname="${g.id}">
  <h2>Rutinas</h2>
  ${rs.map(x => { const ld = lastDate(x.id); return `<button class="rcard" style="--rc:${x.color}" data-go="#/rutina/${x.id}"><span class="bar"></span><span><h3>${esc(x.name)}</h3><span class="small">${ld > '0' ? `Última vez ${esc(fmtD(ld, { day: 'numeric', month: 'short', year: 'numeric' }))}` : 'Sin entrenar'}</span></span>${nEx(x)}${I.chev}</button>`; }).join('') || '<div class="card mute">Este grupo no tiene rutinas todavía.</div>'}
  ${act ? `<button class="ghostbtn" id="newr" style="width:100%">${I.plus} Nueva rutina en este grupo</button>` : ''}`;
  dock(!act ? `<button class="primary" data-gact="${g.id}">Activar este grupo</button>` : G.length > 1 ? `<button class="secondary" style="flex:1" data-gact="${g.id}">Desactivar este grupo</button>` : '');
}
function prog(r, s) { let d = 0, t = 0; xs(r).forEach(e => setsFor(s, e).forEach(x => { t++; if (x.ok) d++; })); const v = vol(s); return { d, t, v: Math.round(v.v), pct: t ? d / t * 100 : 0 }; }
const hoyTag = (r, e) => e.extra ? `<span class="kindtag hoy">${rootToday(r, e.id) === e.id ? 'Agregado hoy' : 'Cambiado hoy'}</span> ` : '';
function routine(r) {
  tab('n-rut');
  if (isArch(r)) return archRoutine(r);
  const mod = modR === r.id; if (mod) return modRoutine(r);
  const s = getS(r), st = isStarted(s), L = xs(r), lv = liveR() === r, shut = isClosed(s), all = L.length > 0 && L.every(e => exOver(s, e)), now = (lv || st) && !all && !shut ? nextIdx(r, s) : -1, p = prog(r, s), v = L.map(e => exLoad(s, e)), mx = Math.max(1, ...v), min = routineMin(r);
  // La barra parada: cada ejercicio es un disco, más ancho mientras más kilos mueve, y se pinta a medida que avanzas
  VIEW.html = `<div class="l-h"><h1 style="font-size:${tam(r.name, [40, 34, 26], 92)}px">${esc(r.name)}</h1><button class="linkbtn" data-mod="${r.id}">Modificar</button></div>
  <p class="l-p">${shut ? 'Terminada. ' : ''}${st ? `${p.d} de ${nMas(p.t, 'serie', 'series')}${p.v ? `, ${kc(p.v)} kg movidos` : ''}` : [nMas(p.t, 'serie', 'series'), min ? `unos ${min} minutos` : ''].filter(Boolean).join(', ')}</p>
  ${L.length ? `<ol class="l-rod" style="--n:${L.length}"><u style="height:${shut ? 100 : p.pct}%"></u>${L.map((e, i) => { const a = setsFor(s, e), d = a.filter(x => x.ok).length, end = exEnded(s, e), over = exOver(s, e), x0 = a[0], g = exKg(a);
    const txt = isCardio(e) ? (x0?.ok ? cardioTxt(x0) : target(e).replace(' · ', ', ')) : over ? `${g ? `${kc(g)} kg en ` : ''}${end ? `${d} de ${a.length}` : d} ${d === 1 && !end ? 'serie' : 'series'}` : shut ? (d ? `${d} de ${a.length} series` : 'No hecho') : i === now ? (d ? `Vas en la serie ${d + 1} de ${a.length}` : 'Sigue') : `${isTime(e) ? `${e.sets} × ${e.target_sec || 30} s` : `${e.sets} × ${e.rep_lo} a ${e.rep_hi}`}${kgOf(e) !== '' && !isTime(e) ? `, ${fmtN(kgOf(e))} kg` : ''}`;
    return `<li class="${over ? 'done' : i === now ? 'now' : ''}"><button${i === now ? ' aria-current="step"' : ''} data-go="#/ej/${r.id}/${i}"${lv || st ? '' : ` data-start="${r.id}"`}><i class="d" style="--w:${(v[i] / mx).toFixed(2)}"></i><span><b${e.name.length > 28 ? ' class="lg"' : ''}>${esc(e.name)}</b><small>${e.extra ? `${rootToday(r, e.id) === e.id ? 'Agregado hoy' : 'Cambiado hoy'}. ` : ''}${esc(txt)}</small></span><span class="k">${over ? I.check : ''}${figT(e.slug)}</span></button></li>`; }).join('')}</ol>`
    : `<div class="card mute" style="margin-top:14px">Esta rutina no tiene ejercicios. <button class="linkbtn" data-go="#/elegir/${r.id}">Agregar ejercicios</button></div>`}
  ${shut ? zoneSes(s) + pulseCard(s) : ''}${lv || shut ? '<button class="linkbtn verrut" data-go="#/rutinas">Ver todas tus rutinas</button>' : ''}`;
  const go1 = (t, k) => `<button class="primary" data-start="${r.id}" data-go="#/ej/${r.id}/${k}">${t} ${I.arrow}</button>`;
  dock(!L.length ? '' : openEmpty(r) ? `<button class="secondary" data-unlive>Cerrar</button>${go1('Continuar', nextIdx(r, s))}` : shut ? `${all ? '' : '<button class="secondary" data-reopen>Retomar</button>'}<button class="primary" data-go="#/sesion/${s.id}">Ver la sesión</button>` : all ? '<button class="primary" data-fin>Terminar rutina</button>' : st ? `<button class="secondary" data-fin>Terminar</button>${go1('Continuar', nextIdx(r, s))}` : go1('Empezar', 0));
}
// Modificar: agregar, cambiar, quitar o arrastrar. La pregunta de si es solo por hoy se hace una vez, al final.
function modRoutine(r) {
  const M = todayMods(r), s = getS(r), L = xs(r);
  VIEW.html = `<div class="l-h"><h1 style="font-size:${tam(r.name, [40, 34, 26], 92)}px">${esc(r.name)}</h1><button class="linkbtn" data-go="#/config/${r.id}">Series y nombre</button></div><p class="l-p">Agrega, cambia, quita o arrastra. ${liveR() === r ? 'Al terminar' : 'Al tocar Listo'} te pregunto si es solo para hoy o para todas las que vienen.</p>
  <div class="l-mod">${L.map((e, i) => `<div class="exwrap" data-id="${e.id}"><div class="exrow">${figT(e.slug)}<span><b>${esc(e.name)}</b>${hoyTag(r, e)}<span class="modb"><button data-go="#/sim/${r.id}/${i}">Cambiar</button><button data-modrm="${e.id}">Quitar</button></span></span></div><button class="grip" data-grip="${e.id}" aria-label="Mover ${esc(e.name)}. Usa las flechas arriba y abajo">${I.grip}</button></div>`).join('')}</div>
  ${M.removed.length ? `<div class="modout">${M.removed.map(e => `<p><span>Quitaste ${esc(e.name)}</span><button class="linkbtn" data-modback="${e.id}">Deshacer</button></p>`).join('')}</div>` : ''}<button class="ghostbtn addhoy" data-modadd="${r.id}" data-go="#/hoy/${r.id}">${I.plus} Agregar ejercicio</button>`;
  dock('<button class="primary" data-modok>Listo</button>');
}
// Kilos que mueve un ejercicio en su rutina: los de hoy si ya está hecho; si no, los de la última vez o lo planeado
function exLoad(s, e) {
  if (isCardio(e)) return 0; const g = exKg(setsFor(s, e)); if (g && exOver(s, e)) return g;
  const l = lastFor(e.slug), h = l ? okSetsSlug(l, e.slug).reduce((n, x) => n + (+x.reps || 0) * (+x.kg || 0), 0) : 0; return h || (+kgOf(e) || 0) * e.sets * (e.rep_lo || 15);
}
// Minutos que suele tomar: la mitad de tus últimas sesiones de esa rutina; sin historia, unos 2 minutos y medio por serie más el cardio
function routineMin(r) {
  const A = Object.values(SES).filter(s => s.r === r.id && s.date < today && isStarted(s)).sort((a, b) => a.date < b.date ? 1 : -1).slice(0, 4).map(sesMin).filter(m => m > 9); if (A.length) return Math.round(median(A));
  return Math.round(r.ex.reduce((n, e) => n + (isCardio(e) ? +e.target_min || 15 : e.sets * 2.5), 0));
}

// Rutina de un grupo archivado: solo lectura, con lo último que hiciste en cada ejercicio.
function archRoutine(r) {
  const g = gOf(r), ld = lastDate(r.id), ls = ld > '0' ? SES[sid(ld, r.id)] : null;
  VIEW.html = `${back('#/grupo/' + g.id, g.name)}<h1>${esc(r.name)}</h1><p class="lead" style="margin-bottom:10px">${esc(r.sub || '')}</p>
  <div class="card mute" style="margin-bottom:12px">Grupo archivado. ${ld > '0' ? `Última vez: ${esc(fmtD(ld, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))}.` : 'No alcanzaste a entrenarla.'}</div>
  ${r.ex.map(e => { const a = (ls?.ex[e.id] || []).filter(x => x.ok); const last = a.length ? (isCardio(e) ? a.map(cardioTxt).join('; ') : a.map(x => `${isTime(e) ? (x.seconds || '?') + ' s' : (x.reps || '?') + ' rep'}${x.kg !== '' && x.kg != null ? ' × ' + fmtN(x.kg) + ' kg' : ''}`).join(' · ')) : '';
    return `<div class="exrow" style="cursor:default">${thumb(e.slug)}<span><b>${esc(e.name)}</b><span class="small">${target(e)}${last ? `<br>Quedaste en: ${esc(last)}` : ''}</span></span></div>`; }).join('') || '<div class="card mute">Sin ejercicios.</div>'}`;
  dock(`<button class="primary" data-gact="${g.id}">Activar ${esc(g.name)}</button>`);
}
// Caminadora: con o sin inclinación, y cuántos grados. '' = sin indicar, 0 = sin inclinación.
const isTread = e => /treadmill/.test(e.slug);
const inclTxt = x => x.incline === '' || x.incline == null ? '' : +x.incline ? `inclinación ${fmtN(x.incline)}°` : 'sin inclinación';
function inclHtml(e, x, p) {
  const v = x.incline, con = v !== '' && v != null && +v > 0 || x.inclOn, sin = v !== '' && v != null && +v === 0 && !x.inclOn;
  return `<div class="incl"><span>Inclinación</span><button class="restb" data-incl="0" data-k="${e.id}" aria-pressed="${sin}">Sin</button><button class="restb" data-incl="on" data-k="${e.id}" aria-pressed="${!!con}">Con</button>${con ? `<label class="inclv"><input id="inc-${e.id}" inputmode="decimal" pattern="[0-9]*[.,]?[0-9]*" enterkeyhint="done" autocomplete="off" aria-label="Grados de inclinación" value="${+v > 0 ? esc(dc(v)) : ''}" placeholder="${p && +p.incline > 0 ? esc(dc(p.incline)) : '0'}" data-k="${e.id}" data-j="0" data-f="incline"> °</label>` : ''}</div>`;
}
function exercise(r, i) {
  tab('n-rut'); dock();
  const s = getS(r), L = xs(r), e = L[i], c = C(e), sets = setsFor(s, e), end = exEnded(s, e), over = exDone(s, e) || end, shut = isClosed(s), car = isCardio(e), tim = isTime(e), f = tim ? 'seconds' : 'reps',
    prev = lastFor(e.slug), pv = prev ? okSetsSlug(prev, e.slug) : [], n = shut ? -1 : nextEx(r, s, i), j = openJ(s, e), did = sets.filter(x => x.ok), url = `#/ej/${r.id}/`;
  // Reps (o segundos) prellenados con lo de la última vez, serie por serie. Solo cuentan cuando se marca la serie.
  if (!car) sets.forEach((x, k) => { const p = pv[k] || pv[pv.length - 1]; if (!x.ok && (x[f] === '' || x[f] == null) && p && p[f] !== '' && p[f] != null) x[f] = p[f]; });
  const goal = car ? [target(e) === 'Cardio' ? '' : target(e).replace(' · ', ', ')].filter(Boolean).map(t => `Tu meta: ${t}`)[0] || 'Anota lo que hiciste' : `${nMas(e.sets, 'serie', 'series')} de ${tim ? `${e.target_sec || 30} segundos` : `${e.rep_lo} a ${e.rep_hi} reps`}`;
  const org = e.extra ? r.ex.find(y => y.id === rootToday(r, e.id)) : null, extra = e.extra ? `<p class="x-nt">${org ? 'Hoy, en lugar de ' + esc(org.name) : 'Agregado hoy'}</p>` : '';
  const rest = !shut && !abre && restLeft() > 0 && !car, fl = flash && flash.h === url + i ? flash : null;
  VIEW.html = `<div class="x-ex">
    <div class="x-st" style="${figBox(e.slug)}"><video class="x-v${conLuz(e.slug) ? '' : ' neg'}" data-src="${figV(e.slug)}" poster="${figP(e.slug)}" playsinline muted loop preload="none" aria-label="Video de ${esc(e.name)}"></video><div class="x-sh"></div>
      <a class="x-tc" href="https://movekit.com/exercises/${e.slug}" target="_blank" rel="noopener">Ver técnica ${I.ext}</a><span class="x-no" aria-label="Ejercicio ${i + 1} de ${L.length}">${i + 1} de ${L.length}</span>
      ${fl ? `<button class="x-fl" data-corr="${fl.i}">${I.check}<span><b>${esc(fl.name)}</b>${esc(fl.txt)}</span><u>Corregir</u></button>` : ''}
      <div class="x-et"><h1${tam(e.name, [34, 26]) > 26 ? '' : ' class="lg"'}>${esc(e.name)}</h1><p>${esc(goal)}</p>${extra}${e.note ? `<p class="x-nt">${esc(e.note)}</p>` : ''}${exTip(e, s, { over, end, did, prev, pv })}</div></div>
    <div class="x-low"><div class="x-ss">${car ? cardCard(e, sets[0], pv[0], prev, over, shut) : sets.map((x, k) => setRow(e, x, k, sets.length, k === j, end, pv[k], prev)).join('')}</div>
      <div class="x-go"><button class="f-btn p" data-hecha>${goTxt(s, e, j, n, shut)}</button><div class="x-op"><button data-go="#/rutina/${r.id}">Ejercicios</button>${end && !shut ? `<button data-exopen="${e.id}">Retomar</button>` : car ? '' : `<button data-rsheet>Descanso <b class="num">${mmss(restSec())}</b></button>`}<button data-more="${i}">Más</button></div></div>
      ${restHtml(r, s, e, i, rest)}</div></div>`;
  watchVideos();
}
/* Una serie grande a la vez y un solo botón. Las demás van en una línea; tocar una la abre, y si ya estaba hecha es para corregirla.
   abre: serie elegida a mano { k, j }. edit: número elegido { k, j, f, w }; w = con el teclado abierto. flash: aviso del ejercicio que acabas de terminar.
   Se guarda igual que siempre: cada serie marcada escribe la sesión completa (saveSession). */
let abre = null, edit = null, flash = null;
const conPeso = new Set(); // ejercicios de peso corporal en los que elegiste anotar kilos
const bodyEx = e => (C(e).eq || []).includes('Peso corporal');
const sinKg = (e, x) => !conPeso.has(e.id) && (x.kg === '' || x.kg == null) && (isTime(e) || bodyEx(e));
const openJ = (s, e) => { const a = setsFor(s, e); if (abre && abre.k === e.id && a[abre.j]) return abre.j; return exOver(s, e) || isClosed(s) ? -1 : a.findIndex(x => !x.ok); };
const nextEx = (r, s, i) => { const L = xs(r); for (let d = 1; d < L.length; d++) { const k = (i + d) % L.length; if (!exOver(s, L[k])) return k; } return -1; };
const exKg = a => a.reduce((n, x) => n + (x.ok ? (+x.reps || 0) * (+x.kg || 0) : 0), 0);
// "57,5 kg × 18", "18 reps" o "30 s"
const serTxt = (e, x) => { const k = x.kg !== '' && x.kg != null ? `${fmtN(x.kg)} kg` : ''; return isTime(e) ? [k, `${x.seconds || '–'} s`].filter(Boolean).join(' × ') : k ? `${k} × ${x.reps || '–'}` : `${x.reps || e.rep_lo || '–'} reps`; };
const goTxt = (s, e, j, n, shut) => { const x = setsFor(s, e)[j]; return x?.ok ? 'Listo' : x ? isCardio(e) ? 'Cardio hecho' : j === setsFor(s, e).findIndex(y => !y.ok) ? 'Serie hecha' : `Serie ${j + 1} hecha` : shut ? 'Volver a la lista' : n < 0 ? 'Terminar rutina' : 'Siguiente ejercicio'; };
// Una línea sobre qué buscar hoy. Si toca cambiar el peso, con su botón.
function exTip(e, s, { over, end, did, prev, pv }) {
  const tip = (t, c = '', b = '') => `<div class="x-tp${c}"><p>${c ? I.check : I.spark}<span>${t}</span></p>${b}</div>`;
  if (isCardio(e)) { const x = eff(setsFor(s, e)[0]); return x.ok ? tip('Listo por hoy', ' ok') : prev ? `<p class="x-nt">El ${esc(dMes(prev.date))}: ${esc(pv.map(cardioTxt).join('; '))}</p>` : ''; }
  if (over) { const v = exKg(did); return tip(`${end ? `Hiciste ${did.length} de ${setsFor(s, e).length} series` : 'Listo'}${v ? `${end ? ',' : ':'} ${kc(v)} kg` : ''}`, ' ok'); }
  if (!prev) return tip(isTime(e) || bodyEx(e) ? 'Primera vez: anota cuánto lograste' : 'Primera vez: elige un peso que puedas controlar');
  const g = suggest(e); if (!g) return tip(isTime(e) ? 'Intenta aguantar un poco más que la última vez' : `Busca llegar a ${e.rep_hi} en todas`);
  if (g.keep) return tip(`${new Set(pv.map(x => +x.kg)).size > 1 ? 'Mismos pesos' : 'Mismo peso'}: busca ${e.rep_hi} en todas`);
  return setsFor(s, e).some((x, j) => !x.ok && +x.kg !== kgMove(e, j, g.kg)) ? tip(esc(g.t), '', `<button data-apply="${e.id}" data-kg="${g.kg}">Usar ${fmtN(g.kg)} kg</button>`) : tip(esc(g.h));
}
// Número grande: se toca y aparecen − y +; se toca de nuevo y se escribe
function bigF(e, j, fl, v, u, label, ph = '0') {
  const on = edit && edit.k === e.id && edit.j === j && edit.f === fl, t = v === '' || v == null ? '' : dc(v), dec = !['reps', 'seconds'].includes(fl);
  return `<div class="x-fd${on ? edit.w ? ' on ed' : ' on' : ''}${(t || ph).length > 3 ? ' lo' : ''}${t ? '' : ' no'}" data-ed="${fl}" data-j="${j}"><span class="x-nv"><b class="num">${esc(t || ph)}</b><input class="num" id="b-${e.id}-${j}-${fl}" inputmode="${dec ? 'decimal' : 'numeric'}" pattern="${dec ? '[0-9]*[.,]?[0-9]*' : '[0-9]*'}" enterkeyhint="done" autocomplete="off" aria-label="${label}" value="${esc(t)}" data-k="${e.id}" data-j="${j}" data-f="${fl}" data-big${on && edit.w ? '' : ' readonly tabindex="-1"'}></span><small>${u}</small></div>`;
}
const bigStep = (e, j, x) => { const f = edit && edit.k === e.id && edit.j === j ? edit.f : '', v = f ? valOf(e, x, f) : 0, d = q => pmStep(f, v, q); return `<div class="x-pm${f ? ' on' : ''}"><div><button data-pm="-1" data-j="${j}"${f ? '' : ' tabindex="-1"'} aria-label="Bajar">${I.minus}${f ? fmtN(d(-1)) : ''}</button><button data-pm="1" data-j="${j}"${f ? '' : ' tabindex="-1"'} aria-label="Subir">${I.plus}${f ? fmtN(d(1)) : ''}</button></div></div>`; };
// Lo que muestra el número: si aún no anotas nada, la meta del ejercicio (en gris) y desde ahí se sube o baja
const valOf = (e, x, f) => x[f] !== '' && x[f] != null ? +x[f] || 0 : f === 'reps' ? e.rep_lo || 0 : f === 'seconds' ? e.target_sec || 30 : 0;
const pmStep = (f, v, d) => f === 'kg' ? (d > 0 ? v < 30 : v <= 30) ? 2.5 : 5 : f === 'seconds' ? 5 : f === 'km' ? 0.1 : 1;
function setRow(e, x, j, n, on, end, p, prev) {
  const st = on ? 'cur' : x.ok ? 'done' : end ? 'off' : 'next', kgs = !sinKg(e, x), when = prev ? dMes(prev.date) : '';
  return `<div class="x-s" data-s="${st}"><button class="x-mn" data-serie="${j}"${on ? ' tabindex="-1" aria-hidden="true"' : ''} aria-label="Serie ${j + 1}: ${esc(serTxt(e, x))}${x.ok ? ', hecha. Tocar para corregir' : ''}"><i>${j + 1}</i><b class="num">${esc(serTxt(e, x))}</b>${x.ok ? I.check : `<em>${end ? 'Sin hacer' : p ? `${esc(when)}: ${esc(isTime(e) ? `${p.seconds || '?'} s` : p.reps || '?')}` : ''}</em>`}</button>
    <div class="x-gr"><div><div class="x-bh"><b>Serie ${j + 1} de ${n}</b>${x.ok ? `<button data-desm="${j}">Desmarcar</button>` : `<span>${p ? `El ${esc(when)}: ${esc(serTxt(e, p))}` : 'Primera vez'}</span>`}</div>
      <div class="x-bn">${kgs ? bigF(e, j, 'kg', x.kg, isAssist(e) ? 'kg<i>de ayuda</i>' : 'kg', `${isAssist(e) ? 'Ayuda' : 'Kilos'} serie ${j + 1}`) : ''}${isTime(e) ? bigF(e, j, 'seconds', x.seconds, 'segundos', `Segundos serie ${j + 1}`, String(e.target_sec || 30)) : bigF(e, j, 'reps', x.reps, 'reps', `Repeticiones serie ${j + 1}`, String(e.rep_lo || 0))}${kgs || isTime(e) ? '' : `<button class="x-kg" data-conkg="${j}">Con peso</button>`}</div>${bigStep(e, j, x)}</div></div></div>`;
}
// Cardio: minutos y kilómetros en grande. Lo que grabó el reloj manda y ya no se edita.
function cardCard(e, x0, p, prev, over, shut) {
  const x = eff(x0), big = (v, u, ph) => `<div class="x-fd ro${dc(v || ph).length > 3 ? ' lo' : ''}"><span class="x-nv"><b class="num">${v ? esc(fmtN(v)) : '–'}</b></span><small>${u}</small></div>`;
  return `<div class="x-s" data-s="cur"><div class="x-gr"><div><div class="x-bh"><b>${x.w ? 'Según tu reloj' : x.ok ? 'Hecho' : 'Cardio'}</b>${x.ok ? '<button data-desm="0">Desmarcar</button>' : `<span>${p && prev ? `El ${esc(dMes(prev.date))}: ${esc([p.minutes ? `${fmtN(p.minutes)} min` : '', p.km ? `${fmtN(p.km)} km` : ''].filter(Boolean).join(', '))}` : 'Primera vez'}</span>`}</div>
    <div class="x-bn">${x.w ? big(x.minutes, 'min') + big(x.km, 'km') : bigF(e, 0, 'minutes', x.minutes, 'min', 'Minutos') + bigF(e, 0, 'km', x.km, 'km', 'Kilómetros')}</div>${x.w ? `<p class="x-wt">${[x.w.kcal ? `${kc(x.w.kcal)} kcal` : '', x.w.hr_avg ? `pulso promedio ${Math.round(x.w.hr_avg)}` : ''].filter(Boolean).join(', ')}. Reemplaza lo que anotaste.</p>` : bigStep(e, 0, x)}${isTread(e) ? inclHtml(e, x, p) : ''}</div></div></div>`;
}
// Descanso: media pantalla roja con las pesas que se acercan; en cero queda armado el logo. Dice qué viene.
function restHtml(r, s, e, i, on) {
  if (isCardio(e)) return ''; const l = restLeft(), sets = setsFor(s, e), k = sets.findIndex(x => !x.ok), x = sets[k], moved = flash && flash.h === `#/ej/${r.id}/${i}`, d = [...sets].reverse().find(y => y.ok);
  return `<div class="x-rs${on ? ' on' : ''}" role="timer" aria-label="Descanso"><div class="x-r1"><span>Descanso${d && !moved ? `<button data-corr="${i}">${esc(serTxt(e, d))} <u>Corregir</u></button>` : ''}</span><button data-rsheet>${mmss(restSec())} ${I.down}</button></div>
    <time class="num">${mmss(Math.ceil(l))}</time><div class="x-rb" style="--q:${restQ()}">${PESA.l}<i></i>${PESA.r}</div>
    <div class="x-nx">${moved ? `${figT(e.slug)}<span>Camina a<b>${esc(e.name)}</b></span>` : x ? `<span>Sigue la serie ${k + 1}<b>${esc(serTxt(e, x))}</b></span>` : ''}</div><div class="x-ra"><button data-r30>+30 s</button><button data-rx>Listo</button></div></div>`;
}
// Marca o desmarca una serie, con lo mismo que hacía el ✓ de la tabla
function markSet(r, e, j, on) {
  const s = getS(r), x = s.ex[e.id][j]; x.ok = on; x.at = on ? new Date().toISOString() : ''; x.slug = e.slug; setEnded(s, e.id, false); localStorage.setItem('mg-cur', JSON.stringify({ d: today, r: r.id, e: e.id }));
  if (on && !isCardio(e) && !isTime(e) && (x.reps === '' || x.reps == null)) x.reps = e.rep_lo; if (on && isTime(e) && !x.seconds) x.seconds = e.target_sec || 30;
  if (s.done && !isStarted(s)) s.done = false; saveSession(s); return x;
}
// El botón grande: marca la serie abierta y sigue sola. Al completar un ejercicio pasa al que viene, con el descanso corriendo.
function serieHecha(r, i) {
  const s = getS(r), e = xs(r)[i], j = openJ(s, e), x = setsFor(s, e)[j]; edit = null;
  if (x?.ok) { abre = null; rerender(); return; } // estabas corrigiendo
  if (!x) { if (isClosed(s)) { go('#/rutina/' + r.id); return; } const n = nextEx(r, s, i); if (n < 0) endSession(r); else go(`#/ej/${r.id}/${n}`); return; }
  abre = flash = null; markSet(r, e, j, true); const pr = isPR(e, x, s), n = nextEx(r, s, i), full = exDone(s, e);
  if (!isCardio(e) && !s.done && !(full && n < 0)) startRest();
  if (full && n >= 0 && !s.done) { const h = `#/ej/${r.id}/${n}`, v = exKg(setsFor(s, e)); flash = { h, i, name: e.name, txt: v ? `${kc(v)} kg` : isCardio(e) ? cardioTxt(x) || 'Listo' : nMas(e.sets, 'serie', 'series') }; go(h); } else rerender();
  if (pr) { toast(pr); navigator.vibrate?.([60, 40, 60]); }
}
// Los kilos de una serie ya marcada no cambian sin preguntar.
// Se pregunta una vez, al tocar el número, y vale mientras esa serie esté abierta. Las repeticiones no preguntan.
const kgHecha = (s, e, j) => !!setsFor(s, e)[j]?.ok && !abre?.kg;
async function askKg(s, e, j) {
  if (!kgHecha(s, e, j)) return true; const x = setsFor(s, e)[j], a = abre, as = isAssist(e), has = x.kg !== '' && x.kg != null;
  const ok = await confirmBox(`La serie ${j + 1} ya está hecha${has ? ` con ${dc(x.kg)} kg${as ? ' de ayuda' : ''}` : ''}. ¿Seguro que quieres ${has ? `cambiar ${as ? 'la ayuda' : 'el peso'}` : 'agregarle peso'}?`, has ? 'Sí, cambiar' : 'Sí, agregar', false);
  if (ok && abre && abre === a) abre.kg = 1; return ok && abre === a;
}
// El mismo valor pasa a las series de más abajo que aún no están marcadas
const pasaA = (L, e, j, f, v) => { for (let k = j + 1; k < L.length; k++) if (!L[k].ok) { L[k][f] = v; L[k].slug = e.slug; } };
function moreSheet(r, i) {
  const s = getS(r), e = xs(r)[i], c = C(e), over = exOver(s, e), shut = isClosed(s), cur = kgOf(e), kg = lastKg(e) == null && !isCardio(e) && !isTime(e) && !(bodyEx(e) && cur === '') && !over && !shut, // después de la primera vez, cada serie parte con sus kilos y se cambia ahí
     o = e.extra && r.ex.find(y => y.id === rootToday(r, e.id));
  sheet(`<h3>${esc(e.name)}</h3>${kg ? `<div class="f-wt"><span>${isAssist(e) ? 'Ayuda' : 'Peso'} del ejercicio<small>Cambia todas las series que faltan</small></span><button data-wpm="-1" aria-label="Bajar">${I.minus}</button><label><input data-w="${e.id}" inputmode="decimal" pattern="[0-9]*[.,]?[0-9]*" enterkeyhint="done" autocomplete="off" value="${esc(dc(cur))}" aria-label="Kilos" placeholder="0"> kg</label><button data-wpm="1" aria-label="Subir">${I.plus}</button></div>` : ''}
    ${sheetOpt(I.swap, 'Cambiar por uno similar', `data-go="#/sim/${r.id}/${i}"`)}${musclesIn(c) ? sheetOpt(I.body, 'Músculos que trabaja', `data-msheet="${esc(e.slug)}"`, (c.p || []).slice(0, 3).join(', ')) : ''}
    ${e.extra ? sheetOpt(I.x, o ? 'Volver al original' : 'Quitar de la sesión', `data-unhoy="${e.id}"`, o ? o.name : 'Lo agregaste hoy') : ''}${!isCardio(e) && !over && !shut && exBegun(s, e) ? sheetOpt(I.check, 'Terminar este ejercicio aquí', `data-exend="${e.id}"`, 'Cuentan solo las series que marcaste') : ''}
    ${!shut && isStarted(s) ? sheetOpt(I.flag, 'Terminar la sesión aquí', 'data-fin') : openEmpty(r) ? sheetOpt(I.x, 'Cerrar sin hacerla', 'data-unlive') : ''}`);
}
const musSheet = slug => { const c = CB[slug]; if (c) sheet(`<h3>Músculos que trabaja</h3><div class="muscles in">${musclesIn(c)}</div><button class="f-btn g" data-hoff>Listo</button>`); };
const restSheet = () => sheet(`<h3>Descanso entre series</h3><div class="f-o4">${RESTS.map(v => `<button data-rlen="${v}" aria-pressed="${v === restSec()}">${v < 60 ? `${v} s` : mmss(v)}</button>`).join('')}</div>${restLeft() > 0 ? '' : '<button class="f-btn g" data-rgo>Descansar ahora</button>'}`);
// Los videos de tus rutinas se bajan por detrás, de a uno, para que al abrir un ejercicio ya estén en el teléfono (sw.js los guarda).
// Primero la rutina en curso o la que toca hoy, después las demás. Lo ya bajado no se repite.
const warmed = new Set(); let warming = false;
async function warmVideos() {
  if (!OWN_VIDEOS || warming || DEMO || !navigator.serviceWorker?.controller || navigator.connection?.saveData) return;
  warming = true;
  try {
    const c = await caches.open('firme-datos'), rs = [liveR(), forecast(1)[today], ...R].filter(Boolean);
    for (const u of new Set(rs.flatMap(r => xs(r).map(e => figV(e.slug))))) {
      if (document.hidden) break;
      if (warmed.has(u)) continue;
      if (!(await c.match(u))) { const r = await fetch(u); if (!r.ok) continue; await r.blob(); }
      warmed.add(u);
    }
  } catch (e) { /* sin señal: se intenta de nuevo al volver a la app */ }
  warming = false;
}
let io = null;
function watchVideos() {
  io?.disconnect();
  io = new IntersectionObserver(es => es.forEach(en => { const v = en.target; if (en.isIntersecting) { if (!v.getAttribute('src') && v.dataset.src) v.src = v.dataset.src; if (!matchMedia('(prefers-reduced-motion:reduce)').matches) v.play?.().catch(() => {}); } else v.pause?.(); }), { threshold: .3 });
  document.querySelectorAll('.media video[data-src],.x-st video[data-src]').forEach(v => { io.observe(v); });
}
document.addEventListener('click', e => { const v = e.target.closest?.('.media video,.x-st video'); if (v) v.paused ? v.play() : v.pause(); });
/* ---------- medidas personales ---------- */
// BODY[key] = [{ date, v }] en orden de fecha. La última medida manda.
const BKEYS = { peso: ['Peso', 'kg'], cintura: ['Cintura', 'cm'], cadera: ['Cadera', 'cm'], grasa: ['Grasa corporal', '%'], pecho: ['Pecho', 'cm'], brazo: ['Brazo', 'cm'], muslo: ['Muslo', 'cm'] };
const bLast = k => { const a = BODY[k]; return a && a.length ? a[a.length - 1].v : null; };
const bAt = (k, d) => { const a = (BODY[k] || []).filter(x => x.date <= d); return a.length ? a[a.length - 1].v : bLast(k); };
const ageNow = () => { const y = bLast('nacimiento'); return y ? new Date().getFullYear() - y : null; };
const scaleFat = () => { const D = HL?.D || {}, d = Object.keys(D).filter(x => D[x].grasa).sort().pop(); return d ? { d, v: D[d].grasa } : null; };
function bodyCalc() {
  const w = bLast('peso'), h = bLast('estatura'), a = ageNow(), sx = bLast('sexo'), wa = bLast('cintura'), hip = bLast('cadera'), sf = scaleFat(), typed = (BODY.grasa || []).slice(-1)[0], own = !!sf && !(typed && typed.date > sf.d), gf = own ? sf.v : bLast('grasa');
  const o = {};
  if (w && h) { o.imc = w / (h / 100) ** 2; o.imcTxt = o.imc < 18.5 ? 'bajo' : o.imc < 25 ? 'normal' : o.imc < 30 ? 'sobrepeso' : 'obesidad'; }
  if (wa && h) { o.wht = wa / h; o.whtTxt = o.wht < 0.5 ? 'saludable' : o.wht < 0.6 ? 'alto' : 'muy alto'; }
  if (wa && hip) o.whr = wa / hip;
  if (gf) { o.grasa = gf; o.grasaEst = false; o.grasaPesa = own; } else if (o.imc && a && sx) { o.grasa = 1.2 * o.imc + 0.23 * a - 10.8 * (sx === 1 ? 1 : 0) - 5.4; o.grasaEst = true; }
  if (o.grasa && w) o.magra = w * (1 - o.grasa / 100);
  if (w && h && a && sx) o.tmb = 10 * w + 6.25 * h - 5 * a + (sx === 1 ? 5 : -161);
  return o;
}
// Calorías estimadas. Caminadora: fórmula ACSM de caminata con la inclinación en grados. Fuerza: MET 5, unos 2,5 min por serie con descanso.
function kcalCardio(x, w) { const min = +x.minutes || 0; if (!min || !w) return 0; const km = +x.km || min / 12, v = km * 1000 / min, g = Math.tan((+x.incline || 0) * Math.PI / 180); return (3.5 + 0.1 * v + 1.8 * v * g) * w / 1000 * 5 * min; }
const kcalStrengthSet = w => w ? 5 * 3.5 * w / 200 * 2.5 : 0;
function kcalSession(s) { const w = bAt('peso', s.date); if (!w) return 0; let k = 0; Object.values(s.ex).forEach(a => a.forEach(x => { if (!x.ok) return; k += isCardioSet(x) ? eff(x).w?.kcal || kcalCardio(eff(x), w) : kcalStrengthSet(w); })); return k; }
function saveBody(date, values) { Object.entries(values).forEach(([k, v]) => { const a = (BODY[k] ||= []).filter(x => x.date !== date); if (v !== null && v !== '') a.push({ date, v: +v }); a.sort((p, q) => p.date < q.date ? -1 : 1); BODY[k] = a; }); cacheState(); enqueue('body:' + date + ':' + Object.keys(values).join(','), 'PUT', '/body', { date, values }); }
// Cintura, cadera y las demás: cada vez que las anotaste, y cuánto han cambiado desde la primera
function nBody(k) {
  const a = BODY[k] || []; if (a.length < 2) return null; const [l, u] = BKEYS[k], z = a[a.length - 1], d = Math.round((z.v - a[0].v) * 10) / 10;
  return { k: 'b-' + k, n: l, v: fmtN(z.v), g: graf(a.slice(-7).map(x => ({ l: dShort(x.date), v: x.v })), { line: 1, c: '#ff5a1f', min: 2 }), t: `En ${u === 'cm' ? 'centímetros' : u}, cada vez que la anotaste. ${d ? `<b${d < 0 && k !== 'pecho' && k !== 'brazo' && k !== 'muslo' ? ' class="mej"' : ''}>${fmtN(Math.abs(d))} ${u} ${d < 0 ? 'menos' : 'más'}</b> desde el ${esc(dMesL(a[0].date))}.` : `Igual que el ${esc(dMesL(a[0].date))}.`}` };
}
function profile() {
  tab('n-home'); dock();
  const c = bodyCalc(), sx = bLast('sexo'), wk = cuV === 'sem', kv = (l, v, s) => `<div class="kv"><span>${l}</span><b class="num">${v}</b>${s ? `<small>${s}</small>` : ''}</div>`;
  const L = [...['peso', 'grasa', 'magra'].map(k => nMed(k, wk)), ...Object.keys(BKEYS).filter(k => k !== 'peso' && k !== 'grasa').map(nBody)].filter(Boolean), on = numOn('med', L), calc = [
    c.imc ? kv('Índice de masa corporal', fmtN(c.imc), c.imcTxt) : '',
    c.wht ? kv('Cintura / estatura', nfmt(Math.round(c.wht * 100) / 100), c.whtTxt + ' (ideal bajo 0,5)') : '',
    c.whr ? kv('Cintura / cadera', nfmt(Math.round(c.whr * 100) / 100)) : '',
    c.grasa && !c.grasaPesa ? kv('Grasa corporal', fmtN(c.grasa) + '\u202f%', c.grasaEst ? 'estimada con tu IMC, edad y sexo' : 'la que registraste') : '',
    c.magra && !c.grasaPesa ? kv('Masa magra', fmtN(c.magra) + ' kg') : '', // si las mide la pesa, ya están arriba
    c.tmb ? kv('Metabolismo basal', kc(c.tmb) + ' kcal', 'lo que gastas al día en reposo') : ''].join('');
  VIEW.html = `${back('#/', 'Inicio')}<h1>Tus medidas</h1><p class="lead">Anota lo que mediste hoy. Tu peso, grasa y masa magra llegan solos desde la pesa.</p>
  <div class="form m-f"><div class="grid3">${Object.entries(BKEYS).map(([k, [l, u]]) => `<label>${k === 'grasa' ? 'Grasa' : l}<span class="mf"><input inputmode="decimal" pattern="[0-9]*[.,]?[0-9]*" enterkeyhint="done" autocomplete="off" data-bm="${k}" value="${esc(dc((BODY[k] || []).find(x => x.date === today)?.v))}" placeholder="${esc(dc(bLast(k)))}" aria-label="${l}, en ${u}"><i>${u}</i></span></label>`).join('')}</div>
    <button class="f-btn p" id="bsave">Guardar medidas de hoy</button></div>
  ${L.length ? hSec('Cómo vas', `${numeros('med', L.map(x => ({ ...x, how: '' })))}${MED[on.k] ? `<div class="seg z-mo" role="group" aria-label="Cómo verlo"><button data-cuv="dias" aria-pressed="${!wk}">Últimos 7 días</button><button data-cuv="sem" aria-pressed="${wk}">Por semana</button></div>` : ''}${on.how ? `<details class="ixhow"><summary>Cómo leerlo</summary>${on.how}</details>` : ''}`) : ''}
  ${photosHtml()}
  ${hSec('Lo que calculo con tus medidas', calc ? `<div class="kvs">${calc}</div>` : '<p class="f-cn">Ingresa estatura, año de nacimiento, sexo y peso para ver tus cálculos.</p>')}
  ${bodyComp()}
  ${hSec('Tus datos', `<div class="form m-f"><div class="grid3 m-g2"><label>Estatura<span class="mf"><input inputmode="decimal" pattern="[0-9]*[.,]?[0-9]*" enterkeyhint="done" autocomplete="off" data-bfix="estatura" value="${esc(dc(bLast('estatura')))}"><i>cm</i></span></label><label>Año de nacimiento<input inputmode="numeric" pattern="[0-9]*" enterkeyhint="done" autocomplete="off" data-bfix="nacimiento" value="${esc(bLast('nacimiento') ?? '')}"></label></div>
    <label>Sexo<div class="seg" role="group" aria-label="Sexo"><button data-bsex="1" aria-pressed="${sx === 1}">Hombre</button><button data-bsex="2" aria-pressed="${sx === 2}">Mujer</button></div></label></div><p class="f-cn">Con ellos calculo tu fuerza relativa, tus calorías y tus zonas de pulso.</p>`)}
  <div class="f-rws">${DEMO || hOff ? '' : fRow('Tu salud', 'Sueño, pulso y señales de tu reloj', '#/salud')}${fRow('Tu historial', 'Todo lo que has entrenado', '#/progreso', ' data-pv="historial"')}</div>`;
  if (!DEMO && !PH.loaded) loadPhotos();
}

/* ---------- composición corporal: la máquina del gimnasio ---------- */
// Claves bc_* en BODY, aparte de peso y grasa: es otra pesa y no debe mover el peso diario ni los cálculos de arriba.
// bc_X_lo y bc_X_hi son el rango ideal que mostró la máquina. Zonas: bi/bd brazos, tr tronco, pi/pd piernas (izquierda, derecha).
const BCM = [['grasa', 'Grasa corporal', '%', 'mejor si baja'], ['visceral', 'Grasa visceral', '', 'mejor si baja'], ['musculo', 'Masa muscular esquelética', 'kg', 'mejor si se mantiene o sube'], ['libre', 'Masa libre de grasa', 'kg', 'mejor si se mantiene o sube'], ['agua', 'Agua', 'L', 'mejor estable'], ['basal', 'Metabolismo basal', 'kcal', 'lo que gastas en reposo'], ['peso', 'Peso en la máquina', 'kg', 'no entra en tu peso diario'], ['imc', 'Índice de masa corporal', '', 'mejor si baja']];
const BCZ = [['bi', 'Brazo izquierdo'], ['bd', 'Brazo derecho'], ['tr', 'Tronco'], ['pi', 'Pierna izquierda'], ['pd', 'Pierna derecha']];
const bcDates = () => [...new Set(BCM.flatMap(([k]) => (BODY['bc_' + k] || []).map(x => x.date)))].sort();
function bodyComp() {
  const D = bcDates(); if (!D.length) return '';
  const d = D[D.length - 1], prev = D[D.length - 2], at = (k, x) => (BODY['bc_' + k] || []).find(y => y.date === x)?.v ?? null, u = x => x ? ' ' + x : '';
  const n2 = v => nfmt(v, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const dif = (k, un) => { const a = at(k, d), b = prev ? at(k, prev) : null; if (a === null || b === null) return ''; const x = Math.round((a - b) * 10) / 10; return x ? `${x > 0 ? '+' : '−'}${fmtN(Math.abs(x))}${u(un)} desde el ${dShort(prev)}` : `igual que el ${dShort(prev)}`; };
  const row = ([k, l, un, dir]) => { const v = at(k, d); if (v === null) return ''; const lo = at(k + '_lo', d), hi = at(k + '_hi', d);
    return `<div class="kv"><span>${l}</span><b>${k === 'basal' ? nfmt(Math.round(v)) : wKg(v)}${u(un)}</b><small>${[dif(k, un), lo !== null && hi !== null ? `ideal ${fmtN(lo)} a ${fmtN(hi)}` : '', dir].filter(Boolean).join(' · ')}</small></div>`; };
  // Desde la segunda prueba, la curva de los tres que más importan para bajar de peso sin perder músculo
  const evo = prev ? [['grasa', 'Grasa corporal, en %', '#ff5a1f'], ['visceral', 'Grasa visceral', '#fbbf24'], ['musculo', 'Masa muscular esquelética, en kg', '#3b82f6']].map(([k, l, col]) => { const P = (BODY['bc_' + k] || []).slice(-6).map(x => ({ v: x.v, l: dShort(x.date) })), L = P.map(x => x.v), m = Math.max(0, 2 - (Math.max(...L) - Math.min(...L))) / 2; return P.length > 1 ? `<div class="oxr"><small>${l}</small>${dots(P, 320, 84, col, wKg, { lo: Math.min(...L) - m, hi: Math.max(...L) + m })}</div>` : ''; }).join('') : '';
  const Z = BCZ.filter(([z]) => at('libre_' + z, d) !== null && at('grasa_' + z, d) !== null);
  // Sin aviso mensual: la prueba queda plegada como referencia
  return `<details class="ixhow card"><summary>Prueba en la máquina del gimnasio, ${esc(fmtD(d, { day: 'numeric', month: 'long' }))}</summary><p class="small" style="margin:8px 0 12px">Queda guardada como referencia. No se compara con tu pesa: cada una calcula distinto.</p>
    ${evo}
    <div class="kvs"${prev ? ' style="margin-top:16px"' : ''}>${BCM.map(row).join('')}</div>
    ${Z.length ? `<details class="ixhow"><summary>Por zona del cuerpo</summary><div class="kvs" style="margin-top:8px">${Z.map(([z, l]) => `<div class="kv"><span>${l}</span><b>${n2(at('libre_' + z, d))} kg</b><small>sin grasa · ${n2(at('grasa_' + z, d))} kg de grasa</small></div>`).join('')}</div></details>` : ''}
    <details class="ixhow"><summary>Cómo leerlo</summary><p>El rango ideal es el que mostró la máquina. Estima todo pasando una corriente suave por el cuerpo, así que cambia con el agua, la comida y el ejercicio. Mira la tendencia entre mediciones, no un número suelto.</p></details></details>`;
}

/* ---------- fotos de progreso: privadas, solo detrás del login; nunca en la demo ---------- */
let PH = { list: [], loaded: false, view: 'frente', a: '', b: '' };
async function loadPhotos() { try { const r = await api('GET', '/photos'); PH.list = Array.isArray(r.photos) ? r.photos : []; } catch (e) { PH.list = []; } PH.loaded = true; if (parse()[0] === 'medidas') rerender(); }
const phUrl = id => '/api/photos/' + encodeURIComponent(id);
function photosHtml() {
  const L = PH.list.filter(x => x.view === PH.view), dates = [...new Set(L.map(x => x.date))].sort();
  const a = dates.includes(PH.a) ? PH.a : dates[0], b = dates.includes(PH.b) ? PH.b : dates[dates.length - 1];
  const pic = d => { const x = [...L].reverse().find(y => y.date === d); return x ? `<figure><img src="${phUrl(x.id)}" alt="Foto de ${PH.view} del ${esc(fmtD(d, { day: 'numeric', month: 'short' }))}" loading="lazy"><figcaption>${esc(fmtD(d, { day: 'numeric', month: 'short', year: 'numeric' }))}<button class="linkbtn" data-phdel="${x.id}">Borrar</button></figcaption></figure>` : ''; };
  const sel = (k, v) => `<select data-phsel="${k}" aria-label="${k === 'a' ? 'Antes' : 'Después'}">${dates.map(d => `<option value="${d}" ${d === v ? 'selected' : ''}>${esc(fmtD(d, { day: 'numeric', month: 'short', year: 'numeric' }))}</option>`).join('')}</select>`;
  const n = PH.list.length, wk = PH.list.length ? PH.list.map(x => x.date).sort().pop() : '';
  return `<div class="h-sec"><h2>Fotos de progreso</h2>
  <div class="phc">
    <p class="f-cn m-p">Una vez a la semana, de frente y de perfil, siempre igual. Quedan guardadas solo en tu app.${wk ? ` Última: ${esc(fmtD(wk, { day: 'numeric', month: 'short' }))}.` : ''}</p>
    <button class="f-btn g" data-go="#/guia-foto">${I.spark} Cómo sacarte la foto</button>
    ${DEMO ? '<p class="small">Las fotos no están disponibles en la demo.</p>' : `<div class="row2" style="margin-top:10px"><label class="f-btn p phup">Foto de frente<input type="file" accept="image/*" class="phin" data-photo="frente" data-ch="phUp"></label><label class="f-btn p phup">Foto de perfil<input type="file" accept="image/*" class="phin" data-photo="perfil" data-ch="phUp"></label></div>`}
    ${n ? `<div class="seg" role="group" aria-label="Vista" style="margin-top:14px"><button data-phview="frente" aria-pressed="${PH.view === 'frente'}">Frente</button><button data-phview="perfil" aria-pressed="${PH.view === 'perfil'}">Perfil</button></div>
    ${dates.length ? `<div class="phsel">${sel('a', a)}${dates.length > 1 ? sel('b', b) : ''}</div><div class="phcmp${dates.length > 1 ? '' : ' one'}">${pic(a)}${dates.length > 1 ? pic(b) : ''}</div>` : `<p class="small">Todavía no hay fotos de ${PH.view}.</p>`}` : ''}
  </div></div>`;
}
// Achica la foto y la deja en JPEG, para subir menos datos
async function shrink(file) {
  const img = await new Promise((res, rej) => { const u = URL.createObjectURL(file), im = new Image(); im.onload = () => res(im); im.onerror = () => rej(new Error('no pude leer la imagen')); im.src = u; });
  const M = 1280, k = Math.min(1, M / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
  c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  let q = 0.82, data = c.toDataURL('image/jpeg', q); while (data.length > 1400000 && q > 0.4) { q -= 0.12; data = c.toDataURL('image/jpeg', q); }
  return data;
}
async function photoUpload(file, view) {
  const data = await shrink(file);
  const { id } = await api('POST', '/photos', { date: ymd(new Date()), view, data });
  PH.list.push({ id, date: ymd(new Date()), view, created_at: new Date().toISOString() }); PH.view = view; PH.b = ymd(new Date());
}
// El listener va en el mismo input (onchange): así funciona aunque la página se vuelva a dibujar mientras eliges la foto
window.__phUp = async inp => { const f = inp.files && inp.files[0], v = inp.dataset.photo; if (!f) return; inp.value = ''; toast('Guardando foto…');
  try { await photoUpload(f, v); toast(`Foto de ${v} guardada`); if (parse()[0] === 'medidas') rerender(); } catch (e) { toast('No se pudo guardar la foto: ' + (e?.message || 'error')); } };
let G3 = null;
function photoGuide() {
  tab('n-home'); dock();
  VIEW.html = `${back('#/medidas', 'Medidas')}<h1>Cómo sacarte la foto</h1><p class="lead">Gira la escena con el dedo. Repite siempre lo mismo para poder comparar.</p>
  <div class="seg" role="group" aria-label="Vista" style="margin-bottom:10px"><button data-g3="frente" aria-pressed="true">De frente</button><button data-g3="perfil" aria-pressed="false">De perfil</button><button data-g3="cam" aria-pressed="false">Vista del teléfono</button></div>
  <div id="g3" class="g3"><p class="small" style="padding:20px">Cargando la guía 3D…</p></div>
  <div class="card tips"><ol>
    <li><b>Teléfono apoyado</b> a la altura del ombligo, a unos 2 metros, con el temporizador. No lo sostengas: tapa el pecho y cambia la postura.</li>
    <li><b>Dos fotos:</b> de frente y de perfil. En el perfil es donde más se nota el abdomen.</li>
    <li><b>Cuerpo completo</b>, o al menos hasta las rodillas.</li>
    <li><b>Misma postura:</b> brazos un poco separados del cuerpo, pies al ancho de caderas y abdomen relajado.</li>
    <li><b>Misma luz y mismo short</b>, siempre a la misma altura.</li>
    <li><b>Mismo momento:</b> por ejemplo, los sábados en la mañana antes de desayunar. Ese día mide tu cintura con huincha a la altura del ombligo.</li>
  </ol></div>`;
  G3?.destroy?.(); G3 = null;
  import('/guia3d.js').then(m => { const host = $('g3'); if (!host) return; host.innerHTML = ''; return m.mountGuide(host, { view: 'frente' }); }).then(g => { if (g) { if ($('g3')) G3 = g; else g.destroy(); } })
    .catch(() => { const h = $('g3'); if (h) h.innerHTML = '<p class="small" style="padding:20px">No se pudo cargar la guía 3D. Revisa tu conexión.</p>'; });
}

/* ---------- aperturas de la app ---------- */
function trackOpen() {
  if (DEMO) return; const last = +localStorage.getItem('mg-open') || 0; if (Date.now() - last < 15 * 60e3) return;
  localStorage.setItem('mg-open', Date.now()); const d = ymd(new Date()); OPENS[d] = (OPENS[d] || 0) + 1;
  api('POST', '/open', { day: d }).catch(() => {});
}

/* ---------- comidas y calorías ---------- */
// El usuario cuenta en el chat qué comió y Claude lo anota en la base de datos, o lo elige en la app desde su lista.
const MEALS = { desayuno: 'Desayuno', almuerzo: 'Almuerzo', once: 'Once', cena: 'Cena', snack: 'Entre comidas' };
const OVER = '#f43f5e', kc = v => nfmt(Math.round(v), { useGrouping: 'always' });
function ingestFood(st) {
  if ('ai' in st) AI = st.ai;
  FOOD = st.foods || []; MENU = st.menu || []; FACTS = st.facts || []; GOALS = [...(st.goals || [])].sort((a, b) => a.date < b.date ? -1 : 1);
  Object.entries(queue()).filter(([k]) => k.startsWith('menu:')).forEach(([k, v]) => { const id = k.slice(5); if (!MENU.some(x => x.id === id)) MENU.push({ id, ...v.body }); });
  Object.entries(queue()).filter(([k]) => k.startsWith('fact:')).forEach(([k, v]) => { const id = k.slice(5); FACTS = FACTS.filter(x => x.id !== id); if (v.method === 'PUT') FACTS.unshift({ id, text: v.body.text }); });
  // Lo elegido en la app que aún no llega al servidor manda sobre lo descargado
  Object.entries(queue()).filter(([k]) => k.startsWith('food:')).forEach(([k, v]) => { const id = k.slice(5); FOOD = FOOD.filter(f => f.id !== id); if (v.method === 'PUT') FOOD.push(v.body); });
}
// Al volver a la app se traen las comidas nuevas, sin tocar una sesión de entrenamiento en curso
let foodSeq = 0;
async function refreshFood() {
  if (DEMO) return;
  await flush(); const n0 = foodSeq;
  try { const st = await api('GET', '/food'); if (n0 !== foodSeq) return; // agregó algo mientras bajaba: se verá en la próxima
    AI = st.ai; if (JSON.stringify([st.foods, st.goals, st.menu, st.facts]) === JSON.stringify([FOOD, GOALS, MENU, FACTS])) return;
    ingestFood(st); cacheState(); const a = parse()[0]; if ((!a || a === 'comidas' || a === 'rapido' || (a === 'comer' && document.activeElement?.id !== 'fq') || (a === 'foto' && document.querySelector('.c-el') && !/^(fq|plhint)$/.test(document.activeElement?.id || ''))) && !sw && !hold) rerender(); } catch (e) {}
}
const goalAt = d => GOALS.filter(g => g.date <= d).pop() || GOALS[0] || null;
const foodSum = L => L.reduce((o, f) => { ['kcal', 'protein', 'carbs', 'fat'].forEach(k => o[k] += +f[k] || 0); return o; }, { kcal: 0, protein: 0, carbs: 0, fat: 0 });
const addDays = (ds, n) => { const d = pd(ds); d.setDate(d.getDate() + n); return ymd(d); };
// Días cerrados (sin contar hoy, que está a medias) que tienen comidas anotadas
function foodDays(n) {
  const from = addDays(today, -n), M = {}; FOOD.forEach(f => { if (f.date >= from && f.date < today) (M[f.date] ||= []).push(f); });
  return Object.keys(M).sort().map(d => ({ d, g: goalAt(d), ...foodSum(M[d]) }));
}
// Lo que el usuario anota antes de irse a dormir cuenta para el día anterior, aunque ya pasó la medianoche.
// La app no sabe cuándo se duerme: hasta las 5 propone el día anterior, salvo que el reloj ya haya enviado el sueño de hoy, y el usuario puede cambiarlo.
const isNight = () => new Date().getHours() < 5 && !HL?.D[today]?.sueno;
const foodDay = () => isNight() ? addDays(today, -1) : today;
const foodDate = b => /^\d{4}-\d{2}-\d{2}$/.test(b || '') && b <= today ? b : foodDay();
const nightPick = (a, d) => isNight() && d >= addDays(today, -1) ? `<div class="seg" role="group" aria-label="Día" style="margin-bottom:10px">${[addDays(today, -1), today].map(x => `<button data-go="#/${a}/${x}" aria-pressed="${x === d}">${esc(cap(fmtD(x, { weekday: 'long', day: 'numeric' })))}</button>`).join('')}</div>` : '';
const foodUrl = d => d === foodDay() ? '#/comidas' : '#/comidas/' + d; // hoy es la pestaña principal, con swipe
/* ---------- Comidas ----------
   Lo primero es cuánto te queda. Después lo que falta de proteína, lo que comiste y si la semana va como para bajar de peso. */
let cdSel = null, cdPrev = false;
// El día repartido en comidas contra el techo. Si te pasas, lo que va después del techo queda en rojo.
function foodBar(L, g) {
  const X = Object.keys(MEALS).map(m => ({ m, v: Math.round(foodSum(L.filter(f => f.meal === m)).kcal) })).filter(x => x.v), t = X.reduce((a, x) => a + x.v, 0), left = g - t, mx = Math.max(t, g), cabe = (s, px, z) => { MT.font = `600 ${z}px "Plus Jakarta Sans",system-ui,sans-serif`; return MT.measureText(s).width <= px; };
  let a = 0; const P = X.flatMap(x => { const c = Math.max(0, Math.min(x.v, g - a)); a += x.v; return [{ v: c, t: x.v }, { v: x.v - c, t: x.v, o: 1 }].filter(p => p.v); }), W = gW() - 3 * P.length;
  return `<div class="c-db" role="img" aria-label="${X.map(x => `${MEALS[x.m]} ${kc(x.v)}`).join(', ')}. ${left >= 0 ? `Quedan ${kc(left)}` : `Te pasaste por ${kc(-left)}`} de ${kc(g)} kcal">${P.map(p => `<i${p.o ? ' class="o"' : ''} style="flex:${p.v}">${p.v >= p.t / 2 && cabe(kc(p.t), p.v / mx * W - 6, 17) ? `<b class="num">${kc(p.t)}</b>` : ''}</i>`).join('')}${left > 0 ? `<u style="flex:${left}"></u>` : ''}</div>
  <div class="c-dl">${X.map(x => `<span style="flex:${x.v}">${cabe(MEALS[x.m], x.v / mx * W + 2, 12) ? MEALS[x.m] : ''}</span>`).join('')}${left > 0 ? `<span style="flex:${left}">${cabe(`techo ${kc(g)}`, left / mx * W, 12) ? `techo ${kc(g)}` : ''}</span>` : ''}</div>`;
}
// Lo comido menos lo gastado, día a día. Usa el gasto del reloj y, si ese día no llegó completo, el estimado.
// Hoy muestra lo gastado hasta ahora, tenue porque aún cambia. Ni hoy ni los días sin comidas se suman.
function foodDays14() {
  return Array.from({ length: 14 }, (_, i) => addDays(today, i - 13)).map(d => { const v = foodSum(foodOn(d)).kcal, g = goalAt(d), s = d === today ? spent(HL?.D[d]) : fullSpend(d), e = s || (d < today && g.spend); return { d, v: Math.round(v), g: g.kcal, s, e, dif: v && e ? Math.round(v - e) : null, m: g.spend > g.kcal ? g.spend - g.kcal : 0 }; });
}
const sgk = v => (v > 0 ? '+' : v < 0 ? '−' : '') + kc(Math.abs(v));
function difGraf(D, sel) {
  const W = gW(), w = W / 7, bw = Math.min(38, w - 10), V = D.map(x => x.dif || 0), up = Math.max(0, ...V), dn = Math.max(0, ...V.map(v => -v)), H = 116, k = H / (up + dn || 1), z = 18 + up * k, B = z + dn * k + 22, T = B + 18;
  return `<svg class="f-gr c-dg" viewBox="0 0 ${W} ${T}" role="group" aria-label="Lo que comiste menos lo que gastaste, por día"><path d="M0 ${z.toFixed(1)}H${W}" stroke="#4a5059" stroke-width="1.5"/>${D.map((x, i) => { const X = i * w + (w - bw) / 2, on = x.d === sel, v = x.dif, h = v === null ? 0 : Math.max(3, Math.abs(v) * k), r = Math.min(5, h), c = X + bw / 2, hoy = x.d === today, y = v > 0 ? z - h - 6 : z + h + 15;
    return `<g data-cday="${x.d}" role="button" tabindex="0" aria-pressed="${on}" aria-label="${esc(fmtD(x.d))}: ${v === null ? 'sin datos' : `${sgk(v)} kcal`}"><rect x="${(i * w).toFixed(1)}" y="0" width="${w.toFixed(1)}" height="${T}" fill="transparent"/>${v ? `<path d="M${X.toFixed(1)} ${z.toFixed(1)}v${v > 0 ? (r - h).toFixed(1) : (h - r).toFixed(1)}q0 ${v > 0 ? -r : r} ${r} ${v > 0 ? -r : r}h${(bw - 2 * r).toFixed(1)}q${r} 0 ${r} ${v > 0 ? r : -r}v${v > 0 ? (h - r).toFixed(1) : (r - h).toFixed(1)}z" fill="${v > 0 ? OVER : '#22c55e'}" opacity="${on ? 1 : hoy ? .3 : .45}"/>` : ''}<text class="${on ? 'h' : 'v'}" x="${c.toFixed(1)}" y="${(v === null ? z + 15 : y).toFixed(1)}">${v === null ? '–' : sgk(v)}</text><text class="${on ? 'h' : ''}" x="${c.toFixed(1)}" y="${B + 14}">${lDia(x.d)}</text></g>`; }).join('')}</svg>`;
}
function foodWeek(ds) {
  const all = foodDays14(), has = all.slice(0, 7).some(x => x.v); if (!has) cdPrev = false; const D = cdPrev ? all.slice(0, 7) : all.slice(7), X = D.filter(x => x.dif !== null && x.d < today), sum = X.reduce((a, x) => a + x.dif, 0), goal = X.reduce((a, x) => a + x.m, 0), x = D.find(q => q.d === (cdSel || ds) && (cdSel || ds < today)) || [...D].reverse().find(q => q.dif !== null && q.d < today) || [...D].reverse().find(q => q.dif !== null) || D[6];
  const top = X.length ? grande(sgk(sum), 'kcal', sum < 0 ? '<b>comiste menos</b> de lo que gastaste' : sum > 0 ? '<b>comiste más</b> de lo que gastaste' : '<b>comiste lo mismo</b> que gastaste', sum > 0 ? OVER : 'var(--ok)', 58) + `<p class="f-cn">${X.length === 1 ? 'En un día completo' : `En ${cdPrev ? 'esos' : 'los últimos'} ${X.length} días completos`}.${goal ? ` Tu meta para bajar de peso era −${kc(goal)}.` : ''}</p>` : '<p class="f-bs"><b>Aquí verás si comes menos de lo que gastas.</b> Aparece mañana, cuando cierres tu primer día con comidas anotadas.</p>';
  const say = x.v ? `comiste ${kc(x.v)}${x.e ? ` y gastaste ${x.s ? '' : 'cerca de '}${kc(x.e)}` : ''} kcal${x.d === today ? ' hasta ahora' : ''}.${x.v > x.g ? ` Te pasaste ${kc(x.v - x.g)} de tu techo.` : ''}` : 'sin comidas anotadas.';
  return `<section class="h-sec c-wk">${top}${D.some(q => q.dif !== null) ? `${difGraf(D, x.d)}<p class="f-cn"><b>${x.d === today ? 'Hoy' : esc(cap(fmtD(x.d, { weekday: 'long', day: 'numeric' })))}:</b> ${say}${x.d === ds ? '' : ` <button class="linkbtn" data-go="${foodUrl(x.d)}">Ver ese día</button>`}</p>` : ''}${has ? `<div class="seg" role="group" aria-label="Qué semana ver"><button data-cprev="" aria-pressed="${!cdPrev}">Últimos 7 días</button><button data-cprev="1" aria-pressed="${cdPrev}">Los 7 anteriores</button></div>` : ''}</section>`;
}
// Tu techo diario vive solo en Comidas. Con 7 días de gasto medido muestra la propuesta del reloj; sin eso, el cálculo con el que se fijó
function ceilCard(g) {
  const c = HL ? ceiling() : {}, same = !c.kcal || Math.abs(c.kcal - g.kcal) < 50, k = same ? g.kcal : c.kcal, sp = c.kcal ? c.spend : g.spend, dif = sp ? Math.max(0, sp - k) : 0;
  const txt = c.kcal ? `Gastas unas <b>${kc(sp)} kcal</b> al día, promedio de ${c.n} días.` : g.spend ? `Gastas unas <b>${kc(g.spend)} kcal</b> al día, ${HL ? 'el promedio que se usó para calcularlo' : 'con unos 3 entrenamientos por semana'}.` : '';
  return hSec('Tu techo', `<p class="f-bs c-tc">${same ? `<b>${kc(k)} kcal al día</b>${dif ? ' está bien para bajar de peso' : ''}` : `Te propongo <b>${kc(k)} kcal al día</b>`}</p>${dif ? `<div class="c-db" role="img" aria-label="Techo ${kc(k)} de ${kc(sp)} kcal que gastas"><i style="flex:${k}"><b class="num">${kc(k)}</b></i><u style="flex:${dif}"><b class="num">${kc(dif)}</b></u></div><div class="c-dl c-d2"><span>${same ? 'Tu techo' : `Hoy tu techo es ${kc(g.kcal)}`}</span><span>gastas ${kc(sp)}</span></div>` : ''}
    <p class="f-cn">${txt}${dif ? ` Comiendo ${kc(dif)} menos bajas cerca de <b>${fmtN(dif * 7 / 7700)} kg por semana</b>.` : ''}${HL && !c.kcal ? ` Con 7 días completos te propongo uno según tu gasto medido. ${c.n === 1 ? 'Hay 1' : `Hay ${c.n || 0}`}.` : ''}</p>${same ? '' : `<button class="f-btn g" id="hgoal">Usar ${kc(k)} kcal</button>`}
    ${c.kcal || g.protein ? `<details class="ixhow"><summary>Cómo lo calculo</summary><p>${c.kcal ? 'Uso un cálculo prudente, porque el reloj suele marcar más alto el gasto en reposo. ' : ''}${g.protein ? `Tu meta de proteína es ${Math.round(g.protein)} g, para cuidar el músculo mientras bajas de peso.` : ''}</p></details>` : ''}`);
}
// El último mes en tres números; el detalle se abre al tocarlo
function foodStats() {
  const D = foodDays(30); if (!D.length) return '';
  const avg = (L, k) => L.reduce((x, d) => x + d[k], 0) / L.length, W = D.filter(d => d.d >= addDays(today, -7)), ok = D.filter(d => d.kcal <= d.g.kcal).length, from = addDays(today, -30), F = FOOD.filter(f => f.date >= from && f.date < today), tot = foodSum(F).kcal || 1;
  const by = Object.keys(MEALS).map(m => ({ m, v: foodSum(F.filter(f => f.meal === m)).kcal })).filter(x => x.v), topM = Math.max(...by.map(x => x.v)), T1 = {}; F.forEach(f => { const o = (T1[norm(f.name)] ||= { n: f.name, v: 0, c: 0 }); o.v += +f.kcal || 0; o.c++; }); const top = Object.values(T1).sort((x, y) => y.v - x.v).slice(0, 5);
  const S = D.filter(d => d.g.spend), wk = S.length >= 5 ? S.reduce((x, d) => x + (safeSpend(d.d) || d.g.spend) - d.kcal, 0) / S.length * 7 / 7700 : null, det = (t, s, h) => `<details class="c-dt"><summary><span><b>${t}</b><small>${s}</small></span>${I.down}</summary><div>${h}</div></details>`, bm = [...by].sort((a, b) => b.v - a.v)[0];
  return hSec('Tu último mes', `<div class="f-est c-es"><span><b class="num">${kc(avg(W.length ? W : D, 'kcal'))}</b><small>kcal al día</small></span><span><b class="num">${ok} de ${D.length}</b><small>bajo el techo</small></span>${wk === null ? '' : `<span><b class="num${wk > 0 ? ' ok' : ''}">${wk >= 0 ? '−' : '+'}${fmtN(Math.abs(wk))} kg</b><small>por semana</small></span>`}</div>
    <p class="f-cn">${W.length ? 'Las calorías son el promedio de los últimos 7 días. ' : ''}${wk === null ? `Con 5 días anotados te digo cuánto peso deberías ir bajando por semana. Llevas ${S.length}.` : 'Los kilos son lo que deberías bajar a este ritmo; la pesa dice si el cálculo está bien.'}</p>
    ${det('En qué momento comes más', `${MEALS[bm.m]}, ${pct(bm.v / tot * 100)} de tus calorías`, `<div class="r-mu">${by.map(x => `<p><span>${MEALS[x.m]}</span>${pctBar(x.v / topM)}<small><b class="num">${pct(x.v / tot * 100)}</b></small></p>`).join('')}</div>`)}
    ${det('Lo que más calorías te suma', `${esc(top[0].n)}, ${pct(top[0].v / tot * 100)}`, `<div class="c-fl">${top.map(x => `<p class="it"><span><b>${esc(x.n)}</b><small>${x.c} ${x.c === 1 ? 'vez' : 'veces'}</small></span><span><b class="num">${kc(x.v)}</b><small>${pct(x.v / tot * 100)}</small></span></p>`).join('')}</div>`)}`);
}
function foodPage(ds) {
  tab('n-com'); const g = goalAt(ds);
  if (!g) { dock(); VIEW.html = '<section class="r-1"><p class="f-bs"><b>Aún no hay un techo de calorías.</b> Cuéntame en el chat tu meta y lo calculo.</p></section>'; return; }
  const L = foodOn(ds), t = foodSum(L), isT = ds === today || ds === foodDay(), left = Math.round(g.kcal - t.kcal), h = HL?.D[ds], sp = spent(h), p = Math.round(t.protein), gp = Math.round(g.protein || 0), fp = gp - p, day = ds === today ? 'Hoy, ' : ds === addDays(today, -1) ? 'Ayer, ' : '';
  dock(`<div class="c-dk"><button class="f-btn p" data-go="#/foto/${ds}">${I.cam} Foto o audio</button><button class="f-btn g" data-go="#/rapido/${ds}">Rápido</button><button class="f-btn g" data-go="#/comer/${ds}">Mi lista</button></div>`);
  // Los tres números del día, a la vista: lo que gastó, lo que podía comer y lo que comió. Hoy el gasto es hasta ahora
  const tres = `<div class="f-est c-tr">${DEMO || hOff ? '' : `<span><small>Gastaste</small><b class="num">${sp ? kc(sp) : '–'}</b></span>`}<span><small>Podías comer</small><b class="num">${kc(g.kcal)}</b></span><span><small>Comiste</small><b class="num">${L.length || isT ? kc(t.kcal) : '–'}</b></span></div>`;
  const spTxt = !sp ? isT && HL && !hOff ? ' Lo que gastaste aparece cuando lleguen los datos de tu reloj.' : '' : isT ? ' Lo que gastaste es hasta ahora.' : L.length ? ` Gastaste <b>${kc(Math.abs(sp - t.kcal))} kcal</b> ${sp >= t.kcal ? 'más' : 'menos'} de lo que comiste.` : '';
  const item = f => `<button class="it" data-go="#/editar/${esc(f.id)}" aria-label="Corregir ${esc(f.name)}"><span><b>${esc(f.name)}</b>${f.qty ? `<small>${esc(f.qty)}</small>` : ''}</span><span><b class="num">${kc(f.kcal)}</b>${f.protein != null ? `<small>${Math.round(f.protein)} g prot.</small>` : ''}</span></button>`;
  VIEW.html = `<div class="c-dh"><button data-go="#/comidas/${addDays(ds, -1)}" aria-label="Día anterior">${I.chev}</button><b>${day || esc(cap(fmtD(ds, { weekday: 'long' }))) + ' '}${day ? esc(fmtD(ds, { weekday: 'long', day: 'numeric' })) : esc(dMesL(ds))}</b><button data-go="${foodUrl(addDays(ds, 1))}" aria-label="Día siguiente"${ds === today ? ' disabled' : ''}>${I.chev}</button></div>
  <section class="c-1">${!L.length && !isT ? '<p class="f-bs"><b>Sin comidas anotadas.</b> Si te acuerdas de lo que comiste ese día, cuéntamelo en el chat y lo anoto.</p>' + tres : `<p class="c-k">${left < 0 ? 'Te pasaste por' : isT ? 'Te quedan' : 'Quedaste bajo tu techo por'}</p>${grande(kc(Math.abs(left)), 'kcal', '', left < 0 ? OVER : 'var(--ink)')}${tres}${foodBar(L, g.kcal)}`}
    ${gp && (L.length || isT) ? `<div class="c-pr"><p><b>${fp > 0 ? `${isT ? 'Faltan' : 'Faltaron'} ${fp} g de proteína` : 'Proteína cumplida'}</b><small>${p} de ${gp} g</small></p>${pctBar(p / gp, fp > 0 ? 'var(--ink)' : 'var(--ok)')}</div>` : ''}
    ${L.length || spTxt ? `<p class="f-cn">${left < 0 ? `En rojo, lo que pasó de tu techo de ${kc(g.kcal)} kcal. ` : ''}${L.length ? `Carbohidratos <b>${Math.round(t.carbs)} g</b>, grasas <b>${Math.round(t.fat)} g</b>.` : ''}${spTxt}</p>` : ''}${isNight() && ds === foodDay() ? '<p class="f-cn">Lo que anotes antes de dormir se suma a este día.</p>' : ''}</section>
  ${L.length ? hSec(isT ? 'Hoy comiste' : 'Ese día comiste', `<div class="c-fl">${Object.keys(MEALS).reverse().map(m => { const X = L.filter(f => f.meal === m); return X.length ? `<p><span>${MEALS[m]}</span><span class="num">${kc(foodSum(X).kcal)} kcal</span></p>${X.map(item).join('')}` : ''; }).join('')}</div><p class="f-cn">Toca un alimento para corregirlo o quitarlo.</p>`) : isT ? `<p class="f-cn c-no">Sácale una foto a tu plato, cuéntalo en un audio, anótalo rápido por tamaño o elige de tu lista. También puedes contármelo en el chat.</p>` : ''}
  ${foodWeek(ds)}
  ${ceilCard(goalAt(today))}
  ${foodStats()}
  <div class="f-rws">${DEMO ? '' : fRow('Lo que Claude recuerda', FACTS.length ? nMas(FACTS.length, 'dato tuyo', 'datos tuyos') + ' para calcular mejor' : 'Datos tuyos para calcular mejor', '#/memoria')}</div>
  <p class="f-cn">Las calorías son estimaciones a partir de lo que cuentas. Lo que gastas entrenando ya está en el cálculo, así que no lo sumes aparte.</p>`;
}

/* ---------- Apple Health: lo envía Health Auto Export desde el iPhone (src/salud.js) ---------- */
// Solo en memoria y nunca en la demo. En el teléfono queda solo lo que usa el Índice FIRME (HX: sueño, pulso, pasos y minutos de cardio), para que el Índice FIRME no salte al abrir ni sin conexión.
// Cambia TU-SUBDOMINIO por el tuyo de workers.dev: es la dirección de tu propio Worker firme-salud (wrangler.salud.jsonc)
const HURL = 'https://firme-salud.TU-SUBDOMINIO.workers.dev/datos';
let HL = null, hOff = localStorage.getItem('mg-hoff') === '1', HX = DEMO || hOff ? [] : JSON.parse(localStorage.getItem('mg-ix') || '[]'), hKey = '', hBusy = false; // hOff: el usuario apagó Apple Health (tabla app_flags); sin HL todo queda como antes
async function loadHealth() {
  if (DEMO || hBusy) return; hBusy = true; const n0 = edits;
  try { const h = await api('GET', '/health'), D = {}, keep = (k, v) => v ? localStorage.setItem(k, v) : localStorage.removeItem(k); hOff = !!h.off; keep('mg-hoff', hOff ? '1' : ''); setTabs();
    if (hOff) { const had = HL || HX.length; HL = null; HX = []; keep('mg-ix'); if (['salud', 'ruta', 'zonas'].includes(parse()[0])) go('#/medidas'); else if (had && ['comidas', 'progreso', 'sesion', undefined].includes(parse()[0]) && !sw && !hold) rerender(); return; }
    h.daily.forEach(x => (D[x.date] ||= {})[x.key] = +x.value);
    HX = hxRows(h.daily.filter(x => x.date >= addDays(today, -100)), h.workouts); keep('mg-ix', JSON.stringify(HX)); keep('mg-sueno');
    const n = { D, W: h.workouts, R: Object.fromEntries((h.routes || []).map(x => [x.id, x])), link: h.link }, same = JSON.stringify(n) === JSON.stringify(HL), kg = newWeight(h.weight, n0); HL = n;
    if (!same || kg) showHealth();
  } catch (e) { if (!HL && parse()[0] === 'salud' && $('hload')) $('hload').textContent = 'No se pudo cargar. Revisa tu conexión y vuelve a entrar.'; } finally { hBusy = false; }
}
// El peso de la pesa llega con Apple Health pero se muestra desde BODY. Lo que el usuario escribió y aún no se envía manda.
function newWeight(L, n0) {
  if (!L || n0 !== edits || Object.keys(queue()).some(k => k.startsWith('body:'))) return false;
  const P = L.map(x => ({ date: x.date, v: +x.value })); if (JSON.stringify(P) === JSON.stringify(BODY.peso || [])) return false;
  if (P.length) BODY.peso = P; else delete BODY.peso; cacheState(); return true;
}
// Cambia los números de la pantalla que está abierta, sin recargarla. Si el usuario está escribiendo o arrastrando algo, espera a que termine.
let hDue = null;
function showHealth() {
  clearTimeout(hDue); hDue = null; if (!['salud', 'ruta', 'zonas', 'comidas', 'progreso', 'sesion', 'rutina', 'ej', 'historial', 'medidas', undefined].includes(parse()[0])) return;
  if (sw || hold || drag || isTyping(document.activeElement)) hDue = setTimeout(showHealth, 700); else rerender();
}
const spent = h => h && h.activa && h.reposo ? h.activa + h.reposo : 0;
const hhmm = h => { const m = Math.round(h * 60); return `${Math.floor(m / 60)} h ${pad(m % 60)} min`; };
// "hoy a las 18:45": hora exacta en el teléfono, no envejece con la pantalla abierta
const whenTxt = s => { const t = new Date(s.replace(' ', 'T') + 'Z'), d = `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}`; return `${d === today ? 'hoy' : d === addDays(today, -1) ? 'ayer' : 'el ' + fmtD(d, { weekday: 'long', day: 'numeric', month: 'long' })} a las ${t.getHours()}:${pad(t.getMinutes())}`; };
const agoTxt = s => { const m = Math.max(0, Math.round((Date.now() - Date.parse(s.replace(' ', 'T') + 'Z')) / 60e3)); return m < 2 ? 'recién' : m < 60 ? `hace ${m} min` : m < 1440 ? `hace ${Math.round(m / 60)} h` : `hace ${Math.round(m / 1440)} ${Math.round(m / 1440) === 1 ? 'día' : 'días'}`; };
// --- lo que FIRME concluye con esos datos ---
const median = a => { const b = [...a].sort((x, y) => x - y), m = b.length >> 1; return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2; };
// Días cerrados con el gasto completo: si el gasto en reposo quedó bajo lo habitual, ese día llegó a medias y no sirve para promediar.
const fullSpend = d => { const h = HL?.D[d]; if (d >= today || !spent(h)) return 0;
  const m = once('reposo', () => median(Object.keys(HL.D).filter(x => x < today && HL.D[x].reposo).map(x => HL.D[x].reposo))); return h.reposo >= 0.9 * m && h.reposo >= 0.75 * (bodyCalc().tmb || 1500) ? spent(h) : 0; };
// Gasto prudente: lo medido en movimiento más el metabolismo basal por fórmula, porque el reloj suele calcular más alto el reposo.
// Con este se proponen el techo y el ritmo, para no prometer una baja de peso que no se cumpla.
const safeSpend = d => fullSpend(d) ? HL.D[d].activa + Math.min(HL.D[d].reposo, bodyCalc().tmb || Infinity) : 0;
const spendDays = n => Object.keys(HL?.D || {}).filter(d => d >= addDays(today, -n) && fullSpend(d)).sort();
// Hoy contra lo normal del usuario (mediana de los 28 días anteriores, con 7 días como mínimo)
const yList = L => L.length < 3 ? L.join(' y ') : `${L.slice(0, -1).join(', ')} y ${L[L.length - 1]}`;
// Preparación de hoy, 0 a 10. Usa la escala y el tipo de datos del puntaje "Readiness" de Apple (sueño, signos y actividad),
// que Apple no entrega a otras apps. Los pesos son nuestros. Todo se compara con lo normal en el usuario: mediana de 28 días, mínimo 7.
const READY = [[8, 'Dale con todo', '#22c55e', 'Buen día para subir peso o hacer más.'], [5, 'Bien para entrenar', '#a3d65c', 'Entrena como lo tenías planeado.'], [2, 'Ve con calma', '#fbbf24', 'Entrena con menos kilos o sal a caminar.'], [0, 'Mejor descansa', '#f43f5e', 'Hoy ayuda más dormir que entrenar.']];
// Al cambiar de día no hay datos hasta dormir y sincronizar: se muestra lo de ayer,
// siempre marcado como de ayer, y si tampoco hay, un espacio de espera. Antes del mediodía, sin el sueño de anoche, el puntaje de hoy aún no está.
function readyNow() {
  const v = recovery(); if (v && (v.h.sueno || new Date().getHours() >= 12)) return v;
  const y = recovery(addDays(today, -1)); return y && y.score !== null ? { ...y, old: true } : v;
}
const waits = () => !DEMO && !hOff && (HL ? Object.keys(HL.D).length : HX.length) > 0;
function recovery(day = today) {
  const h = HL?.D[day]; if (!h || !(h.sueno || h.pulso)) return null;
  const prev = k => Object.keys(HL.D).filter(d => d < day && d >= addDays(day, -28) && HL.D[d][k]).map(d => HL.D[d][k]), S = prev('sueno'), P = prev('pulso'), V = prev('vfc'), A = prev('activa'), why = [], bad = {};
  const n7 = L => L.length >= 7 ? median(L) : null, s0 = n7(S), p0 = n7(P), v0 = n7(V), a0 = n7(A);
  if (h.sueno && (h.sueno < 6 || (s0 && h.sueno < s0 - 1.25))) bad.s = why.push(`dormiste ${hhmm(h.sueno)}${s0 ? ` y lo normal en ti son ${hhmm(s0)}` : ''}`);
  if (h.pulso && p0 && h.pulso >= p0 + 5) bad.p = why.push(`tu pulso en reposo está en ${Math.round(h.pulso)} y lo normal en ti es ${Math.round(p0)}`);
  if (h.vfc && v0 && h.vfc < v0 * 0.75) bad.v = why.push(`la variabilidad de tu pulso está en ${Math.round(h.vfc)} ms y lo normal en ti es ${Math.round(v0)}`);
  // Respiración y temperatura casi no cambian de una noche a otra: no dan puntos, solo avisan cuando suben bastante
  const r0 = n7(prev('respira')), t0 = n7(prev('muneca'));
  if (h.respira && r0 && h.respira >= r0 + 1.5) bad.r = why.push(`respiraste ${fmtN(h.respira)} veces por minuto al dormir y lo normal en ti es ${fmtN(r0)}`);
  if (h.muneca && t0 && h.muneca >= t0 + 0.6) bad.t = why.push(`la temperatura de tu muñeca subió ${fmtN(h.muneca - t0)} °C sobre lo normal en ti`);
  // Cada factor de 0 a 1. Amanecer igual que siempre vale 0,6: sobre eso estás mejor que tu normal, bajo eso, peor.
  const yd = addDays(day, -1), nights = [1, 2, 3].map(k => HL.D[addDays(day, -k)]?.sueno).filter(Boolean), hrs = x => clamp01((x - 4) / 3), gym = doneOn(yd).length > 0, act = a0 && HL.D[yd]?.activa ? HL.D[yd].activa / a0 : null,
  awake = h.sueno && h.despierto !== undefined ? h.despierto * 60 : null;
  const F = [h.sueno && { g: 'n', k: 'Sueño anoche', w: awake === null ? 35 : 28, v: hrs(h.sueno), x: hhmm(h.sueno), l: 'lo que dormiste anoche' }, awake !== null && { g: 'n', k: 'Despierto', w: 7, v: clamp01(1 - (awake - 10) / 50), x: `${Math.round(awake)} min`, l: 'el rato que estuviste despierto en la noche' }, nights.length && { g: 'n', k: 'Noches antes', w: 15, v: nights.reduce((a, x) => a + hrs(x), 0) / nights.length, x: hhmm(nights.reduce((a, x) => a + x, 0) / nights.length), l: 'el sueño de las noches anteriores' },
    h.pulso && p0 && { g: 'c', k: 'Pulso', m: p0, w: 20, v: clamp01(0.6 - (h.pulso - p0) * 0.08), x: `${Math.round(h.pulso)} lpm`, l: 'tu pulso en reposo' }, h.vfc && v0 && { g: 'c', k: 'Variabilidad', m: v0, w: 20, v: clamp01(0.6 + (h.vfc / v0 - 1) * 1.6), x: `${Math.round(h.vfc)} ms`, l: 'la variabilidad de tu pulso' },
    (act !== null || gym) && { g: 'a', k: 'Carga de ayer', w: 10, v: Math.min(gym ? 0.5 : 1, act === null ? 1 : clamp01(1.7 - act * 0.7)), x: gym ? 'entrenaste' : act > 1.25 ? 'alta' : act < 0.75 ? 'baja' : 'normal', l: 'lo que te moviste ayer' }].filter(Boolean);
  const n = Math.min(S.length, P.length), raw = 10 * F.reduce((a, f) => a + f.w * f.v, 0) / F.reduce((a, f) => a + f.w, 0);
  // Con una señal clara el puntaje no llega a lo más alto; con dos, o con menos de 4 horas y media, queda en calma o menos
  const score = n < 7 ? null : Math.min(Math.round(raw), why.length > 1 || h.sueno < 4.5 ? 4 : why.length ? 7 : 10), r = READY.find(x => score === null ? x[0] === (why.length > 1 ? 2 : 5) : score >= x[0]), low = [...F].sort((a, b) => b.w * (1 - b.v) - a.w * (1 - a.v))[0];
  return { day, h, S, P, V, bad, F, raw, n, why, score, lv: { c: r[2] }, t: r[1], low: score !== null && score < 8 && !why.length && low ? low.l : '', tip: score > 4 && why.length ? 'Entrena igual, pero no subas de peso hoy.' : r[3] };
}
// Los cielos (public/cielo.css, los dibuja scripts/cielos.py) se bajan después de abrir la app, para no demorarla
function skyCss() { if (document.getElementById('cielo')) return; const l = document.createElement('link'); l.id = 'cielo'; l.rel = 'stylesheet'; l.href = '/cielo.css'; document.head.append(l); }
setTimeout(skyCss, 4000);
// Icono propio: un tramo por medida (sueño, pulso, variabilidad, en el sentido del reloj) y un latido al centro.
// Verde = normal, ámbar = fuera de lo normal, gris = sin dato para comparar.
function readyIcon(v) {
  if (v.score === null) return `<svg class="rdy" viewBox="0 0 46 46" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="23" cy="23" r="19" stroke="${v.lv.c}" stroke-width="4"/><path d="M11.5 23.5h5l2.8-6.5 5.2 12.5 3-6h7" stroke="var(--ink)" stroke-width="2.6"/></svg>`;
  // Diez marcas, una por punto: el número y el anillo dicen lo mismo
  return `<svg class="rdy" viewBox="0 0 46 46" fill="none" aria-hidden="true">${Array.from({ length: 10 }, (_, i) => `<path d="M23 3.4a19.6 19.6 0 0 1 9.4 2.4" stroke="${i < v.score ? v.lv.c : '#3a3f47'}" stroke-width="4.4" transform="rotate(${i * 36 + 3.5} 23 23)"/>`).join('')}<text x="23" y="29.6" text-anchor="middle" fill="var(--ink)" font-size="19" font-weight="800" font-family="inherit">${v.none ? '–' : v.score}</text></svg>`;
}
// Una fila por medida: nombre y lo normal en ti, el rango (tramo claro = tus días habituales, punto = hoy) y el valor
function rangeRow(name, txt, unit, v, L, bad, fmt) {
  const cmp = v && L.length >= 7, val = `<span class="hrv"><b>${v ? txt : '–'}</b>${v ? `<em>${unit}</em>` : ''}</span>`;
  if (!cmp) return `<span class="hrr"><span>${name}<small>${v ? 'aún sin comparar' : 'sin datos hoy'}</small></span><span></span>${val}</span>`;
  const a = [...L].sort((x, y) => x - y), q = p => a[Math.round(p * (a.length - 1))], lo = Math.min(a[0], v), hi = Math.max(a[a.length - 1], v), x = n => hi > lo ? 4 + (n - lo) / (hi - lo) * 92 : 50;
  return `<span class="hrr${bad ? ' bad' : ''}"><span>${name}<small>normal ${fmt(median(L))}</small></span><span class="gb"><i style="left:${x(q(.2)).toFixed(0)}%;width:${(x(q(.8)) - x(q(.2))).toFixed(0)}%"></i><u style="left:${x(v).toFixed(0)}%"></u></span>${val}</span>`;
}
const wName = w => { const n = w.name, out = wOut(w), k = wKind(n); return isTrek(w) ? 'Trekking' : /camina/i.test(n) ? out ? 'Caminata al aire libre' : 'Caminata en caminadora' : /corr|carrera/i.test(n) ? out ? 'Carrera al aire libre' : 'Carrera en caminadora' : k === 'bici' ? out ? 'Bicicleta al aire libre' : 'Bicicleta fija' : n; };
const watchOn = d => once('watch', () => groupBy(HL?.W || [], 'date')).get(d) || [];
const cardioMin = d => dayCardio(sesOn(d).flatMap(cardioSets), watchOn(d).filter(w => !wLift(w)));
// La caminadora del reloj es el cardio del gimnasio: si ese día hay sesión en FIRME, es parte de ella
// Lo de afuera solo es parte de la sesión si reemplaza un cardio marcado en ella.
// Actividades: las sesiones de FIRME y lo que grabó el reloj por su cuenta.
// Lo del reloj que es parte de una sesión se ve dentro de ella. Todas se abren, con o sin mapa.
const wGo = w => HL?.R?.[w.id] ? ruGo(w) : '#/zonas/' + encodeURIComponent(w.id);
const wAlone = w => wLift(w) ? !doneOn(w.date).length : !gymOf(w);
const actsOn = d => [...doneOn(d).map(s => ({ d, s })), ...watchOn(d).filter(wAlone).map(w => ({ d, w }))];
// Íconos de actividad: la misma persona en línea fina, de un solo color, y en el gimnasio las pesas del logo, con sus tres discos escalonados
// Cuadrícula de 24. aSvg(líneas, cabeza, piezas macizas). pesa(alto, eje, discos): cada disco es [x, ancho, alto], de afuera hacia adentro, y se repite al otro lado del eje.
const aSvg = (d, c, m = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${m && `<g fill="currentColor" stroke="none">${m}</g>`}${c ? `<circle cx="${c[0]}" cy="${c[1]}" r="1.72"/>` : ''}${d && `<path d="${d}"/>`}</svg>`;
const aRec = (x, y, w, h, r = .36) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`, pesa = (y, eje, ...L) => L.map(([x, w, h]) => aRec(x, y - h / 2, w, h) + aRec(2 * eje - x - w, y - h / 2, w, h)).join('');
// Tipo de cada actividad: [nombre, color, ícono]. Todo gimnasio lleva el mismo color; la rutina se lee al lado.
const AK = {
  gym: ['Gimnasio', '#ff5a1f', aSvg('', null, pesa(12, 12, [.8, 1.1, 5.7], [2.6, 1.4, 8.5], [4.7, 1.8, 11]) + aRec(7.2, 11.15, 9.6, 1.7, 0))],
  trek: ['Trekking', '#ffc53d', aSvg('M12.4 8.5L13.86 10.84A1.6 1.6 0 0 0 15.41 11.58L18.7 11.2M12.4 8.5L11.35 12.37A1.9 1.9 0 0 0 12.47 14.63L14.21 15.32A1.9 1.9 0 0 1 15.4 17.09L15.4 21.3M11.6 11.4L10.91 13.97A1.9 1.9 0 0 1 10.89 14.03L9.75 17.72A1.9 1.9 0 0 1 9.23 18.54L6.3 21.3M18.6 8.3L19.6 21.3', [13.8, 4.2], `<g transform="rotate(14 11.5 11)">${aRec(8.75, 7.7, 1.5, 6.2)}${aRec(6.95, 8.9, 1.2, 4.2)}</g>`)],
  cam: ['Caminata', '#0ea48f', aSvg('M7.6 13.6L8.29 10.9A1.6 1.6 0 0 1 9.27 9.81L11.57 8.93A1.6 1.6 0 0 1 13.42 9.46L14.46 10.85A1.6 1.6 0 0 0 16.13 11.44L18.7 10.8M12.5 8.9L12 13.12A1.9 1.9 0 0 0 12.51 14.64L14.8 17.08A1.9 1.9 0 0 1 15.23 17.82L16.3 21.3M12.2 11L11.83 14A1.9 1.9 0 0 1 11.73 14.39L10.56 17.73A1.9 1.9 0 0 1 10.03 18.53L6.9 21.3', [13.7, 4.2])],
  cinta: ['Caminadora', '#8fe3d4', aSvg('M5.3 12.5L5.98 10.15A1.6 1.6 0 0 1 6.92 9.11L9.1 8.24A1.6 1.6 0 0 1 10.94 8.73L11.95 9.98A1.6 1.6 0 0 0 13.61 10.53L15.6 10M10 8.2L9.67 12.2A1.8 1.8 0 0 0 10.15 13.58L12.34 15.92A1.8 1.8 0 0 1 12.73 16.56L13.6 19.1M9.9 10.4L9.53 13.01A1.8 1.8 0 0 1 9.43 13.38L8.37 16.23A1.8 1.8 0 0 1 7.81 17.01L5.2 19.1M20.3 21.4L19 8.55M17.1 9L21.2 8.1', [11.2, 3.65], aRec(1, 20.7, 20.9, 1.4, .3))],
  otro: ['Cardio', '#0ea48f', aSvg('M6.1 9.1L8.78 7.68A1.7 1.7 0 0 1 10.25 7.63L13.03 8.84A1.7 1.7 0 0 1 13.66 9.31L15.3 11.27A1.7 1.7 0 0 0 17.05 11.82L19.7 11.1M13 9.2L11.64 12.72A1.8 1.8 0 0 0 12.35 14.89L13.84 15.83A1.8 1.8 0 0 1 14.65 17.72L13.9 21.3M11.6 13L11.05 14.2A1.7 1.7 0 0 1 10.94 14.39L9.34 16.94A1.7 1.7 0 0 1 7.78 17.73L4.5 17.5', [15.8, 4])] };
// Dentro del gimnasio, el ícono dice qué zona trabajó la rutina. Sale del músculo principal de cada ejercicio, así una rutina nueva también lo tiene.
// Sin abdomen ni cardio, que van en casi todas: solo piernas, piernas y arriba, o arriba, con brazo si los brazos mandan. Sin datos, las pesas del logo.
const ZI = {
  pierna: ['Piernas', aSvg('M12 8.75L12 14M8.2 21.3L7.3 17.69A2.2 2.2 0 0 1 8.75 15.06L11.32 14.22A2.2 2.2 0 0 1 12.68 14.22L15.25 15.06A2.2 2.2 0 0 1 16.7 17.69L15.8 21.3', [12, 4.55], pesa(8.75, 12, [.5, .95, 4.4], [2.05, 1.2, 6.6], [3.85, 1.5, 8.6]) + aRec(5.95, 8.05, 12.1, 1.4, 0))],
  torso: ['Tren superior', aSvg('M4.9 3.1L4.9 7.98A2.3 2.3 0 0 0 6.55 10.19L11.35 11.61A2.3 2.3 0 0 0 12.65 11.61L17.45 10.19A2.3 2.3 0 0 0 19.1 7.98L19.1 3.1M12 11.8L12 15.6M8 21.3L11.01 16.87A1.2 1.2 0 0 1 12.99 16.87L16 21.3', [12, 6.8], pesa(3.1, 4.9, [.5, .95, 3.2], [2, 1.3, 5.2]) + pesa(3.1, 19.1, [14.7, .95, 3.2], [16.2, 1.3, 5.2]) + aRec(3.2, 2.5, 3.4, 1.2, 0) + aRec(17.4, 2.5, 3.4, 1.2, 0))],
  brazo: ['Brazos', aSvg('M5.7 1.9L5.48 6.89A2.3 2.3 0 0 0 7.02 9.16L11.24 10.64A2.3 2.3 0 0 0 12.76 10.64L16.98 9.16A2.3 2.3 0 0 0 18.52 6.89L18.3 1.9M12 10.9L12 15.4M10.75 21.3L10.62 17.7A1.2 1.2 0 0 1 10.83 16.97L11.3 16.3A.85 .85 0 0 1 12.7 16.3L13.17 16.97A1.2 1.2 0 0 1 13.38 17.7L13.25 21.3', [12, 6.45], aRec(.7, 1.05, 22.6, 1.4, .3))],
  cuerpo: ['Cuerpo completo', aSvg('M4 3.5L6.83 8.04A2.3 2.3 0 0 0 8.16 9.04L11.39 9.93A2.3 2.3 0 0 0 12.61 9.93L15.84 9.04A2.3 2.3 0 0 0 17.17 8.04L20 3.5M12 10.1L12 14.4M5.2 21.3L11.06 15.18A1.3 1.3 0 0 1 12.94 15.18L18.8 21.3', [12, 5.1])] };
function zoneOf(slugs) {
  const N = {}; let n = 0; slugs.forEach(q => { const m = CB[q]?.p?.[0], g = m && Object.keys(MG).find(g => MG[g].includes(m)); if (g && g !== 'Core') { N[g] = (N[g] || 0) + 1; n++; } });
  if (!n) return ''; const v = g => N[g] || 0, leg = (v('Piernas') + v('Glúteos')) / n;
  return leg >= .75 ? 'pierna' : leg >= .25 ? 'cuerpo' : v('Brazos') > Math.max(v('Pecho'), v('Espalda'), v('Hombros')) ? 'brazo' : 'torso';
}
const zoneR = r => once('zr' + r.id, () => zoneOf(xs(r).filter(e => !isCardio(e)).map(e => e.slug)));
const zoneS = s => RB[s.r] && zoneR(RB[s.r]) || once('zs' + s.id, () => zoneOf(Object.values(s.ex).map(a => a.find(x => x.ok && !isCardioSet(x))?.slug).filter(Boolean)));
const gIco = z => ZI[z]?.[1] || AK.gym[2], actIco = a => a.s ? gIco(zoneS(a.s)) : AK[actK(a)][2];
// Qué es cada ícono de un calendario. Una zona lleva el nombre de su rutina, o el de la zona si la comparten varias. due: rutinas que tocan
function calLg(A, due = []) {
  const Z = new Map(), add = (z, n) => Z.set(z, (Z.get(z) || new Set()).add(n)), it = (col, ico, n) => `<span><i style="--k:${col}">${ico}</i>${esc(n)}</span>`, ks = new Set(A.map(actK));
  A.forEach(a => { if (a.s) add(zoneS(a.s), actName(a)); else if (actK(a) === 'gym') add('', 'Pesas'); }); due.forEach(r => add(zoneR(r), r.name));
  const L = [...['pierna', 'torso', 'brazo', 'cuerpo', ''].filter(z => Z.has(z)).map(z => it(AK.gym[1], gIco(z), Z.get(z).size === 1 ? [...Z.get(z)][0] : ZI[z]?.[0] || 'Gimnasio')), ...Object.keys(AK).filter(k => k !== 'gym' && ks.has(k)).map(k => it(AK[k][1], AK[k][2], AK[k][0])), due.length ? '<span><i class="due"></i>Te toca</span>' : ''].filter(Boolean);
  return L.length ? `<p class="r-lg ic">${L.join('')}</p>` : '';
}
const actK = a => a.s || wLift(a.w) ? 'gym' : isTrek(a.w) ? 'trek' : wKind(a.w.name) !== 'pie' ? 'otro' : wOut(a.w) ? 'cam' : 'cinta';
const actName = a => a.s ? rName(a.s.r, a.s.name) : wLift(a.w) ? 'Pesas' : /camina/i.test(a.w.name) ? AK[actK(a)][0] : wName(a.w), actCol = a => AK[actK(a)][1], actGo = a => a.s ? '#/sesion/' + a.s.id : a.w.id ? wGo(a.w) : '#/sesion/' + a.p.id;
const actDay = d => d === today ? 'Hoy' : cap(fmtD(d, { weekday: 'short', day: 'numeric', month: 'short', ...(d.slice(0, 4) === today.slice(0, 4) ? {} : { year: 'numeric' }) }));
let actF = '';
// El cardio hecho dentro de una sesión (p) no se repite en la lista completa, pero sí cuenta y aparece al elegir su tipo.
// Si el reloj no lo grabó, vale lo marcado en FIRME.
const cardIn = d => [...watchOn(d).filter(w => !wLift(w) && !wAlone(w)).map(w => ({ d, w, p: gymOf(w) })), ...doneOn(d).flatMap(p => cardioSets(p).filter(x => !crossed().get(x)).map(x => ({ d, p, w: { name: sKind(x.slug || '') === 'cinta' ? /run|jog/.test(x.slug) ? 'Interior Correr' : 'Interior Caminar' : sKind(x.slug || '') === 'bici' ? 'Bicicleta' : 'Cardio', minutes: +x.minutes, km: +x.km || null } })))];
function actRow(a) {
  const { s, w } = a, v = s && vol(s), k = s ? Math.round(kcalSession(s)) : w.kcal, big = s ? `${v.n} series` : w.minutes ? durT(w.minutes) : '';
  const sub = [s && v.v ? nfmt(Math.round(v.v)) + ' kg' : '', (s ? v.km : w.km) ? fmtN(s ? v.km : w.km) + ' km' : '', k ? `${s ? '~' : ''}${kc(k)} kcal` : ''].filter(Boolean).join(' · ');
  const K = AK[actK(a)];
  return `<button class="li lib act" data-go="${esc(actGo(a))}" style="--k:${K[1]}"><i>${actIco(a)}</i><span><b>${esc(actName(a))}</b><small>${K === AK.gym ? 'Gimnasio · ' : a.p ? `Con ${esc(rName(a.p.r, a.p.name))} · ` : ''}${esc(actDay(a.d))}${w?.start && !a.p ? `, ${esc(w.start.slice(11))}` : ''}</small></span><span class="r"><b>${big}</b><small>${sub}</small></span>${I.chev}</button>`;
}
const setOf = w => { for (const [x, y] of crossed()) if (y.id === w.id) return x; return null; };
const gymOf = w => { if (wLift(w)) return null; const S = doneOn(w.date), x = setOf(w); if (x) return S.find(s => cardioSets(s).includes(x)); if (wOut(w)) return null; return S.find(s => vol(s).min) || S[0] || null; };
const watchOf = s => (HL?.W || []).filter(w => !setOf(w) && gymOf(w) === s).map(w => `<div class="hist-ex"><b>${esc(wName(w))}, según tu reloj</b><span>${[w.minutes ? Math.round(w.minutes) + ' min' : '', w.km ? fmtN(w.km) + ' km' : '', w.kcal ? kc(w.kcal) + ' kcal' : '', w.hr_avg ? 'pulso promedio ' + Math.round(w.hr_avg) : '', w.hr_max ? 'máximo ' + Math.round(w.hr_max) : ''].filter(Boolean).join(' · ')}</span></div>`).join('');
// Pulso en las pesas: cruza la hora en que marcaste cada serie con el pulso del reloj. Sin datos no se muestra nada. P: tramos { t, v, m } (hora en ms, promedio, máximo); S: series { k, t } en orden.
function pulseCalc(P, S) {
  if (P.length < 5) return null;
  const fine = P[Math.floor(P.length / 2)].t - P[Math.floor(P.length / 2) - 1].t < 45e3, A = P[0].t - 6e4, B = P[P.length - 1].t + 6e4, M = new Map(), avg = P.reduce((a, p) => a + p.v, 0) / P.length;
  S = S.filter(x => x.t >= A && x.t <= B); let tip = null;
  S.forEach((x, i) => {
    const pv = S[i - 1], nx = S[i + 1]; if (pv && x.t - pv.t < 25e3 || nx && nx.t - x.t < 25e3) return; // marcadas juntas: la hora no dice cuándo fue la serie
    const from = Math.max(pv ? pv.t + 2e4 : 0, x.t - 6e4), to = Math.min(nx ? nx.t : 1 / 0, x.t + 3e4), W = P.filter(p => fine ? p.t >= from && p.t <= to : p.t + 6e4 > from && p.t <= x.t); if (!W.length) return;
    const hi = W.reduce((a, p) => p.m > a.m ? p : a), o = M.get(x.k) || { k: x.k, hi: 0, lo: [], mid: [] }; M.set(x.k, o); o.hi = Math.max(o.hi, hi.m); o.mid.push(...W.map(p => p.v));
    if (!fine || !nx || nx.k !== x.k) return;
    const R = P.filter(p => p.t > hi.t && p.t <= nx.t); if (!R.length) return; const lo = Math.min(...R.map(p => p.v)); o.lo.push(lo);
    // Consejo: la serie siguiente llegó antes de 1:40 y el pulso seguía sobre el promedio de la sesión. Solo el caso más claro.
    if (nx.t - x.t < 1e5 && lo >= avg + 5 && (!tip || lo > tip.lo)) tip = { k: x.k, lo, sec: Math.round((nx.t - x.t) / 1e3) };
  });
  const mean = L => L.reduce((a, v) => a + v, 0) / L.length, rows = [...M.values()].map(o => ({ k: o.k, hi: Math.round(o.hi), lo: Math.round(!fine ? mean(o.mid) : o.lo.length ? mean(o.lo) : 0) || null }));
  return rows.length ? { rows, fine, tip } : null;
}
const PULSE = {}, pulseName = (re, a) => REX[re]?.name || CB[a[0]?.slug]?.n || a[0]?.slug || '';
// Pulso detallado de un día: se pide una vez y se vuelve a pedir si llega algo nuevo. null mientras no esté.
function pulseDay(d) {
  const key = watchOn(d).filter(w => w.pulse).map(w => w.id + w.pulse).join(), c = PULSE[d]; if (!key) return null;
  if (c?.key !== key && c?.wait !== key) { PULSE[d] = { ...c, wait: key }; api('GET', '/pulse/' + d).then(x => { PULSE[d] = { key, P: x.pulse.map(p => ({ w: p.workout_id, t: Date.parse(p.at), v: p.avg, m: p.max })) }; if (['sesion', 'rutina', 'ruta', 'zonas'].includes(parse()[0]) && !sw && !hold) rerender(); }).catch(() => { delete PULSE[d]; }); }
  return c?.P ? c : null;
}
function pulseCard(s) {
  const W = watchOn(s.date).filter(w => wLift(w) && w.pulse); if (!W.length) return '';
  const c = pulseDay(s.date); if (!c) return '';
  const S = Object.entries(s.ex).flatMap(([k, a]) => a.filter(x => x.ok && x.at && !isCardioSet(x)).map(x => ({ k, t: Date.parse(x.at) }))).sort((a, b) => a.t - b.t);
  return W.map(w => {
    const P = c.P.filter(p => p.w === w.id), r = pulseCalc(P, S); if (!r) return '';
    const L = r.rows, a = Math.floor(Math.min(...L.map(x => x.lo || x.hi)) / 10) * 10 - 10, z = Math.ceil(Math.max(...L.map(x => x.hi)) / 10) * 10 + 10, X = v => (v - a) / (z - a) * 100;
    const st = [[w.minutes && Math.round(w.minutes) + ' min', 'duración'], [w.hr_avg && Math.round(w.hr_avg), 'pulso promedio'], [w.hr_max && Math.round(w.hr_max), 'pulso máximo']].filter(x => x[0]);
    const tip = r.tip ? `<div class="card put2"><b>Descansa un poco más en ${esc(pulseName(r.tip.k, s.ex[r.tip.k]))}</b><p>Entre dos series tu pulso bajó solo hasta ${Math.round(r.tip.lo)}, y las terminaste con ${Math.floor(r.tip.sec / 60)}:${pad(r.tip.sec % 60)} de diferencia. Prueba esperar cerca de 2 minutos.</p></div>` : '';
    if (zoneBase(s.date) && dayRuns(w, P).length) return tip; // Tu esfuerzo ya muestra el pulso de cada ejercicio
    return `<div class="card pu"><b class="ct">Tu pulso en las pesas</b><div class="put">${st.map(([v, l]) => `<span><b>${v}</b><small>${l}</small></span>`).join('')}</div>
    ${L.map(x => { const lo = x.lo && x.hi - x.lo > 1 ? x.lo : null, near = lo && X(x.hi) - X(lo) < 12; return `<div class="pur"><b>${esc(pulseName(x.k, s.ex[x.k]))}</b><div class="pub"><i style="left:${X(lo || x.hi)}%;width:${lo ? X(x.hi) - X(lo) : 0}%"></i></div><div class="pun">${lo && !near ? `<span style="left:${X(lo)}%">${lo}</span>` : ''}<span style="left:${X(x.hi)}%">${near ? `${lo} a ${x.hi}` : x.hi}</span></div></div>`; }).join('')}
    <div class="puk"><span>${r.fine ? 'Izquierda: hasta dónde baja entre series, en promedio' : 'Izquierda: tu pulso promedio'}</span><span>Derecha: lo más alto que llegó</span></div></div>
    ${tip}`; }).join('');
}
// Zonas de esfuerzo: cuánto tiempo estuvo el pulso en cada una. Única fórmula de la app: reserva de pulso (reposo y máximo 220 menos
// edad), con cortes al 60, 70, 80 y 90 %. Devuelve el primer latido de las zonas 2 a 5. Sin pulso detallado no se muestra nada.
const zoneLims = (rest, max) => [0.6, 0.7, 0.8, 0.9].map(k => Math.ceil(rest + (max - rest) * k));
function zoneCalc(P, lims) { // P: tramos { t, v } en orden; segundos por zona
  if (P.length < 5) return null;
  const G = P.slice(1).map((p, i) => p.t - P[i].t).filter(g => g > 0).sort((a, b) => a - b), step = G[G.length >> 1], Z = [0, 0, 0, 0, 0]; if (!step) return null;
  P.forEach((p, i) => { const g = i < P.length - 1 ? P[i + 1].t - p.t : step; Z[lims.filter(l => Math.round(p.v) >= l).length] += (g > step * 3 ? step : g) / 1e3; }); // un hueco largo es una pausa: no suma
  return Z;
}
const ZN = [['Suave', '#4f7dff'], ['Moderada', '#9cc4ff'], ['Media', '#ffc53d'], ['Fuerte', '#ff5a1f'], ['Máxima', '#e11d48']]; // pocos colores: azules, amarillo y naranjo
// Pulso en reposo: lo normal en el usuario en los 28 días hasta ese entrenamiento, para que uno viejo no cambie con los días
function zoneBase(d) {
  const D = HL?.D || {}, A = Object.keys(D).filter(x => D[x].pulso), N = A.filter(x => x <= d && x >= addDays(d, -28)), L = (N.length ? N : A).map(x => D[x].pulso), age = ageNow(); if (!L.length || !age) return null;
  const rest = Math.round(median(L)), max = 220 - age; return { rest, max, lims: zoneLims(rest, max) };
}
const zoneT = s => s < 1 ? '0' : s < 60 ? `${Math.round(s)} s` : durT(s / 60);
// La curva: el pulso de la sesión pintado por zona y el total de cada una debajo.
// S: tramos { n: nombre, P: [{ t, v }] } en orden; van uno al lado del otro, sin el tiempo muerto entre ellos.
const zoneLeg = Z => `<div class="znk">${Z.map((v, i) => i === 4 && v < 1 ? '' : `<span><i style="background:${ZN[i][1]}"></i>${ZN[i][0]}<b>${zoneT(v)}</b></span>`).join('')}</div>`;
// Qué ejercicio hacía en cada minuto. A veces marca la serie tarde, incluso al empezar la siguiente, así que cada marca se calza con la
// subida de pulso más cercana, en orden. Es una estimación: no cambia las horas guardadas, y la serie que no tiene una subida clara queda sin calce.
function pulsePeaks(P) { // cumbres que sobresalen 5 latidos o más de sus dos lados
  const V = P.map((p, i) => { const q = P.slice(Math.max(0, i - 1), i + 2); return q.reduce((a, x) => a + x.v, 0) / q.length; }), R = [];
  V.forEach((v, i) => { if (i && V[i - 1] >= v || i < V.length - 1 && V[i + 1] > v) return; let a = v, b = v; for (let k = i - 1; k >= 0 && V[k] <= v; k--) a = Math.min(a, V[k]); for (let k = i + 1; k < V.length && V[k] <= v; k++) b = Math.min(b, V[k]);
    const prom = v - Math.max(a, b); if (prom >= 5) R.push({ t: P[i].t, prom }); });
  return R;
}
function setFit(P, S) { // S: marcas { k, t } en orden. Devuelve la hora estimada de cada serie, o null
  const K = pulsePeaks(P), n = S.length, m = K.length, D = Array.from({ length: n + 1 }, () => Array(m + 1).fill(0)), W = D.map(x => [...x]);
  const cost = (x, k) => { const d = (x.t - k.t) / 1e3; return d < -30 || d > 170 ? 1 / 0 : (d < 0 ? -d / 18 : d / 75) - Math.min(k.prom, 25) / 25; }; // la marca viene después del esfuerzo; antes, solo por poco
  for (let i = 1; i <= n; i++) for (let j = 0; j <= m; j++) { let b = D[i - 1][j] + 2.2, w = 0; if (j) { if (D[i][j - 1] < b) { b = D[i][j - 1]; w = 1; } const c = D[i - 1][j - 1] + cost(S[i - 1], K[j - 1]); if (c < b) { b = c; w = 2; } } D[i][j] = b; W[i][j] = w; }
  const O = S.map(() => null); for (let i = n, j = m; i > 0;) { const w = W[i][j]; if (w === 2) O[--i] = K[--j].t; else if (w === 1) j--; else i--; }
  return O;
}
function setRuns(P, S) { // tramos por ejercicio { k, a, b, n, T: horas estimadas }
  const A = P[0].t - 6e4, B = P[P.length - 1].t + 18e4; S = S.filter(x => x.t >= A && x.t <= B); const F = setFit(P, S), R = [];
  S.forEach((x, i) => { const l = R[R.length - 1], y = { t: F[i] ?? x.t, f: F[i] }; if (l && l.k === x.k) l.L.push(y); else R.push({ k: x.k, L: [y] }); });
  // Marcadas todas juntas y sin ninguna subida que calce: no se sabe cuándo fueron
  const G = R.filter(x => x.L.some(y => y.f) || x.L[x.L.length - 1].t - x.L[0].t > 6e4).map(x => ({ k: x.k, n: x.L.length, T: x.L.map(y => y.f).filter(Boolean), a: Math.min(...x.L.map(y => y.t)) - 5e4, b: Math.max(...x.L.map(y => y.t)) + 1e4 }));
  G.forEach((x, i) => { x.a = Math.max(x.a, i ? G[i - 1].b : P[0].t); x.b = Math.min(x.b, P[P.length - 1].t); }); return G.filter(x => x.b - x.a > 15e3);
}
const ZD = {}; // la curva dibujada, para leerla con el dedo
function zoneCurve(S, L, id) {
  S = S.map(x => ({ ...x, Z: zoneCalc(x.P, L), d: x.P.length ? x.P[x.P.length - 1].t - x.P[0].t : 0 })).filter(x => x.Z && x.d); if (!S.length) return '';
  const w = Math.min(620, innerWidth) - 70, H = 92, T = S.reduce((a, x) => a + x.d, 0), all = S.flatMap(x => x.P.map(p => p.v)), lo = Math.floor(Math.min(...all) / 10) * 10 - 5, hi = Math.max(Math.max(...all), L[2]) + 5, Y = v => 4 + (hi - v) / (hi - lo) * (H - 8), list = S.some(x => x.R?.length);
  let x0 = 0, m0 = 0; const pts = [], cut = [], Q = [], E = [], dots = []; S.forEach(x => { const P = x.P, W = x.d / T * w, k = Math.max(1, Math.ceil(P.length / W)), X = t => x0 + (Math.max(P[0].t, Math.min(P[P.length - 1].t, t)) - P[0].t) / x.d * W, M = t => m0 + (t - P[0].t) / 6e4; cut.push([x0, W]); // un punto por píxel como máximo, cada uno con sus vecinos
    for (let i = 0; i < P.length; i += k) { const q = P.slice(Math.max(0, i - 1), i + k + 1), v = q.reduce((a, p) => a + p.v, 0) / q.length; Q.push({ x: X(P[i].t), y: Y(v), m: M(P[i].t), v: P[i].v }); }
    const near = t => Q.reduce((a, q) => Math.abs(q.x - X(t)) < Math.abs(a.x - X(t)) ? q : a);
    if (list) (x.R?.length ? x.R : wLift(x.w) ? [] : [{ n: x.n, a: P[0].t, b: P[P.length - 1].t, T: [] }]).forEach(r => { const hiR = Math.max(...P.filter(p => p.t >= r.a && p.t <= r.b).map(p => p.m ?? p.v)); E.push({ n: r.n, x: X(r.a), z: X(r.b), a: M(r.a), b: M(r.b), hi: Math.round(hiR), sub: r.c ? `${r.c} ${r.c === 1 ? 'serie' : 'series'} · ${durT(Math.max(1, (r.b - r.a) / 6e4))}` : [x.w.minutes ? durT(x.w.minutes) : '', x.w.km ? fmtN(x.w.km) + ' km' : '', x.w.kcal ? kc(x.w.kcal) + ' kcal' : ''].filter(Boolean).join(' · ') }); r.T.forEach(t => dots.push(near(t))); });
    x0 += W; m0 += x.d / 6e4; });
  Q.forEach(q => pts.push(q.x.toFixed(1) + ',' + q.y.toFixed(1)));
  const line = pts.join(' '), Z = [0, 1, 2, 3, 4].map(i => S.reduce((a, x) => a + x.Z[i], 0)), at = L.map(l => Math.max(0, Math.min(1, Y(l) / H)).toFixed(3)); // el color cambia justo en el límite de cada zona
  const st = [[0, 4], [at[3], 4], [at[3], 3], [at[2], 3], [at[2], 2], [at[1], 2], [at[1], 1], [at[0], 1], [at[0], 0], [1, 0]].map(([o, i]) => `<stop offset="${o}" stop-color="${ZN[i][1]}"/>`).join(''); id = 'zn' + String(id).replace(/\W/g, ''); ZD[id] = { Q, E, w };
  return `<div class="zng" data-zn="${id}"><svg class="znc" width="${w}" height="${list ? H + 26 : H}" viewBox="0 0 ${w} ${list ? H + 26 : H}" role="img" aria-label="Tu pulso, entre ${Math.round(Math.min(...all))} y ${Math.round(Math.max(...all))}. ${Z.map((v, i) => `${ZN[i][0]}: ${zoneT(v)}`).join(', ')}"><defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="${H}">${st}</linearGradient><linearGradient id="${id}f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><mask id="${id}m"><rect width="${w}" height="${H}" fill="url(#${id}f)"/></mask></defs>
  <rect class="znz" x="0" y="0" width="0" height="${H}" rx="4"/><polygon points="0,${H} ${line} ${w},${H}" fill="url(#${id})" mask="url(#${id}m)"/><polyline points="${line}" fill="none" stroke="url(#${id})" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>${dots.map(q => `<circle cx="${q.x.toFixed(1)}" cy="${q.y.toFixed(1)}" r="2.6"/>`).join('')}${list ? E.map((e, i) => `<g class="zne"><rect x="${(e.x + 1).toFixed(1)}" y="${H + 6}" width="${Math.max(3, e.z - e.x - 2).toFixed(1)}" height="4" rx="2"/><text x="${((e.x + e.z) / 2).toFixed(1)}" y="${H + 24}" text-anchor="middle">${i + 1}</text></g>`).join('') : cut.slice(1).map(c => `<line x1="${c[0].toFixed(1)}" x2="${c[0].toFixed(1)}" y1="0" y2="${H + 24}"/>`).join('')}<line class="znx" x1="-999" x2="-999" y1="0" y2="${H}"/></svg></div>
  ${list ? '' : `<div class="znn">${S.map((x, i) => `<span style="width:${cut[i][1].toFixed(1)}px">${esc(x.n)}</span>`).join('')}</div>`}${zoneLeg(Z)}
  ${list ? `<div class="znt"><div class="znh"><small>Lo que hiciste</small><small>Pulso máximo</small></div>${E.map((e, i) => { const z = ZN[L.filter(l => e.hi >= l).length]; return `<button data-znk="${i}" data-znid="${id}"><i>${i + 1}</i><span><b>${esc(e.n)}</b><small>${e.sub}</small></span><em><b>${e.hi}</b><small><u style="background:${z[1]}"></u>${z[0]}</small></em></button>`; }).join('')}</div>` : ''}`;
}
// Con el dedo sobre la curva: minuto, pulso y ejercicio. Tocar un ejercicio de la lista marca su tramo.
function zonePick(id, k, q) {
  const z = ZD[id], c = $('view').querySelector(`[data-zn="${id}"]`)?.closest('.zn'); if (!z || !c) return; const e = z.E[k], b = c.querySelector('.znz'), l = c.querySelector('.znx');
  b.setAttribute('x', e ? e.x : 0); b.setAttribute('width', e ? e.z - e.x : 0); l.setAttribute('x1', q ? q.x : -999); l.setAttribute('x2', q ? q.x : -999);
  c.querySelectorAll('.zne').forEach((x, i) => x.classList.toggle('on', i === k)); c.querySelectorAll('[data-znk]').forEach((x, i) => { x.classList.toggle('on', i === k); x.setAttribute('aria-pressed', i === k); });
  c.querySelector('.znr').textContent = q ? `min ${Math.floor(q.m) + 1} · pulso ${Math.round(q.v)}` : '';
}
function zonePoint(el, x) { const id = el.dataset.zn, z = ZD[id]; if (!z) return; const p = x - el.getBoundingClientRect().left, q = z.Q.reduce((a, b) => Math.abs(b.x - p) < Math.abs(a.x - p) ? b : a); zonePick(id, z.E.findIndex(e => q.x >= e.x && q.x <= e.z), q); }
document.addEventListener('pointerdown', e => { const el = e.target.closest?.('[data-zn]'); if (el) zonePoint(el, e.clientX); });
document.addEventListener('pointermove', e => { const el = e.target.closest?.('[data-zn]'); if (el && (e.buttons || e.pointerType === 'touch')) zonePoint(el, e.clientX); });
document.addEventListener('click', e => { const b = e.target.closest?.('[data-znk]'); if (b) zonePick(b.dataset.znid, b.classList.contains('on') ? -1 : +b.dataset.znk); });
// Series marcadas ese día, en orden y con el nombre de su ejercicio
const setTicks = d => sesOn(d).flatMap(s => Object.entries(s.ex).flatMap(([k, a]) => a.filter(x => x.ok && x.at && !isCardioSet(x)).map(x => ({ k, n: pulseName(k, a), t: Date.parse(x.at) })))).sort((a, b) => a.t - b.t);
const dayRuns = (w, P) => { const S = wLift(w) && P.length > 4 && P[P.length >> 1].t - P[(P.length >> 1) - 1].t < 45e3 ? setTicks(w.date) : []; return S.length ? setRuns(P, S).map(r => ({ ...r, c: r.n, n: S.find(x => x.k === r.k).n })) : []; };
const zoneName = w => wLift(w) ? 'Pesas' : wName(w).replace(/^(Caminata|Carrera) en caminadora$/, 'Caminadora');
function zoneCards(W) {
  W = W.filter(w => w.pulse); if (!W.length) return ''; const d = W[0].date, b = zoneBase(d), c = b && pulseDay(d), L = b?.lims; if (!c) return '';
  // Si el reloj cambió de entrenamiento con un minuto repetido, ese minuto es del que empieza
  const S = W.map(w => ({ n: zoneName(w), w, P: c.P.filter(p => p.w === w.id) })).filter(x => x.P.length).map(x => ({ ...x, R: dayRuns(x.w, x.P) })).sort((p, q) => p.P[0].t - q.P[0].t); S.forEach((x, i) => { if (S[i + 1]) x.P = x.P.filter(p => p.t < S[i + 1].P[0].t); });
  const x = zoneCurve(S, L, S[0]?.w.id); if (!x) return '';
  return `<div class="card zn"><details><summary><b class="ct">Tu esfuerzo</b><small class="znr"></small><span aria-label="Cómo se calcula">?</span></summary>${S.some(x => x.R.length) ? '<p>Cada punto es una serie. Los minutos son aproximados: parto de cuándo la marcaste y la calzo con la subida de pulso más cercana. Si no hay una subida clara, no lleva punto.</p>' : ''}<p>Son zonas de pulso: suave hasta ${L[0] - 1}, moderada hasta ${L[1] - 1}, media hasta ${L[2] - 1}, fuerte hasta ${L[3] - 1} y máxima desde ${L[3]}. Salen de tu pulso normal en reposo, ${b.rest}, y de un máximo de ${b.max}, que es 220 menos tu edad. Es una estimación, así que tu reloj puede mostrar límites algo distintos.${W.some(wLift) ? ' En las pesas domina lo suave porque el pulso baja en los descansos.' : ''}</p></details>${x}</div>`;
}
const zoneCard = w => zoneCards([w]); // un solo entrenamiento del reloj: caminata, trekking o pesas
const zoneSes = s => zoneCards(watchOn(s.date).filter(w => wLift(w) || gymOf(w) === s));
// Un entrenamiento del reloj por sí solo: se llega desde Salud, Historial y el calendario
function watchPage(id) {
  if (HL?.R?.[id]) return routePage(id); // el recorrido llegó después
  tab('n-sal'); dock(); const w = HL?.W.find(x => x.id === id); if (!w) { VIEW.html = `${back()}<h1>Entrenamiento</h1><p class="lead">${HL ? 'Este entrenamiento ya no está guardado.' : 'Cargando…'}</p>`; return; }
  const st = (v, l) => v ? `<span><b>${v}</b><small>${l}</small></span>` : '', pace = !wLift(w) && w.km && w.minutes ? Math.round(w.minutes / w.km * 60) : 0;
  VIEW.html = `${back()}<h1>${esc(wLift(w) ? 'Pesas' : wName(w))}</h1><p class="lead">${esc(cap(fmtD(w.date, { weekday: 'long', day: 'numeric', month: 'long' })))}, ${esc(w.start.slice(11))}</p>
  <div class="card rst">${st(w.minutes && durT(w.minutes), 'duración')}${st(w.km && fmtN(w.km) + ' km', 'distancia')}${st(w.kcal && kc(w.kcal), 'kcal en movimiento')}${st(w.hr_avg && Math.round(w.hr_avg), 'pulso promedio')}${st(w.hr_max && Math.round(w.hr_max), 'pulso máximo')}${st(pace && `${Math.floor(pace / 60)}:${pad(pace % 60)}`, 'minutos por km')}</div>${zoneCard(w)}
  ${!wLift(w) && gymOf(w) ? `<div class="row2"><button class="ghostbtn" data-go="#/sesion/${gymOf(w).id}">Ver la sesión de ${esc(rName(gymOf(w).r, gymOf(w).name))}</button></div>` : ''}
  ${wOut(w) ? `<p class="small" style="margin:14px 4px">Esta salida no tiene mapa porque su recorrido no ha llegado a FIRME. Si llega, el mapa y la altura aparecen aquí.</p>${outHelp()}` : ''}`;
}
const roundTo = (v, n) => Math.round(v / n) * n;
// Techo con el gasto medido: promedio prudente menos 500 kcal, nunca bajo el metabolismo basal. Solo se propone; lo acepta el usuario.
function ceiling() {
  const D = spendDays(28), n = D.length; if (n < 7) return { n };
  const spend = roundTo(D.reduce((a, d) => a + safeSpend(d), 0) / n, 10), tmb = bodyCalc().tmb || 1500;
  return { n, spend, kcal: Math.max(roundTo(spend - 500, 50), Math.ceil(tmb / 50) * 50) };
}
async function useCeiling() {
  const c = ceiling(), g = goalAt(today); if (!c.kcal) return;
  if (!(await confirmBox(`Tu techo pasa de ${kc(g?.kcal || 0)} a ${kc(c.kcal)} kcal desde hoy. Los días anteriores conservan el suyo.`, 'Usar este techo', false))) return;
  try { await api('PUT', '/goal', { date: today, kcal: c.kcal, spend: c.spend, protein: g?.protein ?? null });
    foodSeq++; GOALS = GOALS.filter(x => x.date !== today).concat({ date: today, kcal: c.kcal, spend: c.spend, protein: g?.protein ?? null }).sort((a, b) => a.date < b.date ? -1 : 1);
    cacheState(); toast('Techo actualizado'); rerender(); } catch (e) { toast('No se pudo guardar (¿sin conexión?)'); }
}
// --- piezas visuales de la pantalla Apple Health ---
// Un color por dato, igual en toda la pantalla: comida naranja, gasto blanco, pasos azul, movimiento y cardio verde azulado, sueño violeta.
const CSTEP = '#3b82f6', CMOVE = 'var(--walk)', SLEEP = [['profundo', 'Profundo', '#6d4ee0'], ['rem', 'REM', '#a48bf7'], ['nucleo', 'Ligero', '#d3c7fd']];
const hm = h => { const m = Math.round(h * 60); return `${Math.floor(m / 60)}:${pad(m % 60)}`; };
const durTxt = h => { const m = Math.round(h * 60); return m < 60 ? `${m} min` : hhmm(h); };
const clockT = h => { const m = ((Math.round(h * 60) % 1440) + 1440) % 1440; return `${Math.floor(m / 60)}:${pad(m % 60)}`; };
// VO2 máx: el reloj lo estima solo con caminatas, carreras o senderismo al aire libre
// VO2 máx medido en laboratorio, percentiles 25, 50 y 75 por década desde los 20 (registro FRIEND, Mayo Clin Proc 2015, PMC4919021)
const VO2P = { 1: [[40.1, 48, 55.2], [35.9, 42.4, 49.2], [31.9, 37.8, 45], [27.1, 32.6, 39.7], [23.7, 28.2, 34.5], [20.4, 24.4, 30.4]], 2: [[30.5, 37.6, 44.7], [25.3, 30.2, 36.1], [22.1, 26.7, 32.4], [19.9, 23.4, 27.6], [17.2, 20, 23.8], [15.6, 18.3, 20.8]] };
function vo2Now() {
  const V = Object.keys(HL?.D || {}).filter(d => HL.D[d].vo2).sort().map(d => ({ d, v: Math.round(HL.D[d].vo2 * 10) / 10 })); if (!V.length) return null;
  const f = V[0], l = V[V.length - 1], age = ageNow(), P = age >= 20 && age < 80 ? VO2P[bLast('sexo')]?.[Math.floor(age / 10) - 2]?.map(Math.round) : null, z = P ? P.filter(x => l.v >= x).length : 0;
  return { V, f, l, dif: Math.round((l.v - f.v) * 10) / 10, P, z, name: P ? ['Bajo para tu edad', 'Algo bajo el promedio', 'Sobre el promedio', 'Alto para tu edad'][z] : '', goal: P && z < 3 ? P[z] : null };
}
const vo2Goal = o => o.goal === null ? (o.P ? 'Ahora la meta es mantenerlo.' : '') : `Te ${o.goal - o.l.v === 1 ? 'falta' : 'faltan'} ${fmtN(Math.round((o.goal - o.l.v) * 10) / 10)} para tu ${['primera meta', 'próxima meta, el promedio', 'próxima meta'][o.z]}: ${o.goal}.`;
function vo2Bar(o, bare) { // cuatro tramos iguales; el punto cae según el valor dentro del suyo
  if (!o.P) return ''; const [a, b, c] = o.P, E = [a - (b - a), a, b, c, c + (c - b)], at = Math.min(98.5, Math.max(1.5, (o.z + (o.l.v - E[o.z]) / (E[o.z + 1] - E[o.z])) * 25));
  return `<span class="vob" role="img" aria-label="${o.name}. Bajo: menos de ${a}. Promedio: ${b}. Alto: ${c} o más"><span class="vot">${[0, 1, 2, 3].map(k => `<i${k === o.z ? ' class="on"' : ''}></i>`).join('')}<u style="left:${at.toFixed(1)}%"></u></span>${bare ? '' : `<span class="vol"><small>Bajo</small><small style="left:25%"><b>${a}</b></small><small style="left:50%"><b>${b}</b> promedio</small><small style="left:75%"><b>${c}</b> alto</small></span>`}</span>`;
}
/* ---------- peso diario ---------- */
// Un día suelto sube y baja por agua y comida: por eso, además de cada día, se muestra el promedio de 7 días (con 3 pesajes o más).
// Desde que llega la pesa, lo escrito a mano antes no se compara, porque pudo ser otra pesa. Sigue guardado.
// La app guarda 180 días de Apple Health: si pones en WSTART la fecha en que empezó tu pesa (AAAA-MM-DD), "desde" no se corre con el tiempo.
const WSTART = '9999-12-31', wKg = v => nfmt(v, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
function weightNow() {
  const B = BODY.peso || [], h = Object.keys(HL?.D || {}).filter(d => HL.D[d].peso).sort()[0], f = h && (h < WSTART ? h : WSTART), old = f ? B.filter(x => x.date < f) : [], V = f ? B.filter(x => x.date >= f) : B; if (!V.length) return null;
  const at = Object.fromEntries(V.map(x => [x.date, x.v])), avg = end => { const L = Array.from({ length: 7 }, (_, j) => at[addDays(end, j - 6)]).filter(Boolean); return { n: L.length, v: L.length >= 3 ? L.reduce((a, b) => a + b, 0) / L.length : null }; };
  const l = V[V.length - 1], s = V[0], a = avg(today), z = addDays(s.date, 6), b = avg(z), r1 = v => Math.round(v * 10) / 10;
  // Cuánto ha bajado: al principio, último pesaje contra el primero. Desde la segunda semana completa, promedio contra promedio.
  const byAvg = !!(a.v && b.v && addDays(z, 7) <= today), tot = byAvg ? r1(a.v - b.v) : V.length > 1 ? r1(l.v - s.v) : null;
  const days = Array.from({ length: 7 }, (_, j) => addDays(today, j - 6)).map(d => ({ v: at[d] ?? null, l: d === today ? 'Hoy' : dShort(d) }));
  const W = Array.from({ length: 8 }, (_, i) => { const d = addDays(today, -7 * (7 - i)); return { v: avg(d).v, l: i === 7 ? 'Hoy' : dShort(d) }; }), k = W.findIndex(x => x.v), weeks = k < 0 ? [] : W.slice(k);
  return { a, l, s, old, tot, byAvg, days, weeks: weeks.filter(x => x.v).length > 1 ? weeks : [], when: l.date === today ? 'hoy' : l.date === addDays(today, -1) ? 'ayer' : 'el ' + dShort(l.date) };
}
/* ---------- Salud ----------
   Primero cómo dormiste, con un cielo: estrellado si dormiste bien, con nubes si fue regular
   y gris si dormiste mal. Después, para qué amaneciste, las fases, lo que se sale de lo normal en ti y los números de a uno. */
const horas = h => { const m = Math.round(h * 60); return `${Math.floor(m / 60)} h ${pad(m % 60)}`; }; // 7 h 24
const antes = (k, d, D = HL.D) => Object.keys(D).filter(x => x < d && x >= addDays(d, -28) && D[x][k] !== undefined).map(x => D[x][k]); // los 28 días anteriores: de ahí sale lo normal en el usuario
const normal = (k, d = today) => { const L = antes(k, d); return L.length >= 7 ? median(L) : null; };
// La línea va de la luna al sol y se completa con 7 horas
function zNoche(d, v) {
  const h = HL.D[d], F = v && v.day === d ? v.F : [], by = k => F.find(f => f.k === k), s = by('Sueño anoche'), a = by('Despierto'), n0 = normal('sueno', d), on = h.dormir !== undefined && h.despertar !== undefined;
  const q = s ? (s.w * s.v + (a ? a.w * a.v : 0)) / (s.w + (a ? a.w : 0)) : clamp01((h.sueno - 4) / 3), lv = q >= 0.7 ? 'bien' : q >= 0.4 ? 'regular' : 'mal', awk = h.despierto !== undefined ? `${Math.round(h.despierto * 60)} min despierto` : '', T = horas(h.sueno);
  const cu = d === today ? 'dormiste' : d === addDays(today, -1) ? 'dormiste ayer' : `dormiste el ${fmtD(d, { weekday: 'long' })}`, sub = !n0 ? d === today ? 'dormiste anoche' : cu : lv !== 'bien' && n0 - h.sueno >= 1 ? `${cu}, te faltaron ${horas(n0 - h.sueno)}` : `${cu}, tu normal es ${horas(n0)}`;
  skyCss();
  return `<section class="z-sk ${lv}" role="img" aria-label="${{ bien: 'Dormiste bien', regular: 'Noche regular', mal: 'Dormiste mal' }[lv]}: ${T}${on ? `, de ${clockT(h.dormir)} a ${clockT(h.despertar)}` : ''}${awk ? `, ${awk}` : ''}"><div class="sky ${lv}"><svg viewBox="0 0 326 170" fill="none" stroke-linecap="round" aria-hidden="true"><path d="M41 78Q163 -46 287 97" stroke="#fff" opacity=".45" stroke-width="1.4" stroke-dasharray="2 5"/><path d="M41 78Q163 -46 287 97" pathLength="100" stroke="#fff" stroke-width="2.6" stroke-dasharray="${(Math.min(1, h.sueno / 7) * 100).toFixed(1)} 300"/></svg></div>
    <div class="z-tx"><p class="f-big num">${T}</p><p>${esc(sub)}</p></div>${on || awk ? `<div class="z-hr"><b class="num">${on ? clockT(h.dormir) : ''}</b><span${a && a.v < 0.3 ? ' class="w"' : ''}>${awk}</span><b class="num">${on ? clockT(h.despertar) : ''}</b></div>` : ''}</section>`;
}
// Para qué amaneciste. Al tocarla se abre de dónde sale el número.
function zPrep(v) {
  const fila = (ic, b, s, x = '') => `${ic}<span><b>${b}</b><small>${s}</small></span>${x}`;
  if (!v) return waits() ? `<div class="h-rl z-rl">${fila(readyIcon({ score: 0, none: true, lv: {} }), 'Esperando tus datos de hoy', 'Llegan de tu reloj al despertar.')}</div>` : '';
  if (v.old) return `<div class="h-rl z-rl">${fila(readyIcon({ ...v, lv: { c: '#767d88' } }), 'Falta la preparación de hoy', `Ayer tuviste ${v.score} de 10. La de hoy llega al despertar, con tus datos.`)}</div>`;
  const n = v.score, seen = [v.bad.r, v.bad.t].filter(Boolean).map(i => v.why[i - 1]), txt = v.why.length ? `${n === null ? `${esc(cap(yList(v.why)))}. ` : seen.length ? `${esc(cap(yList(seen)))}. ` : ''}${v.tip}` : n === null ? `Para darte un puntaje necesito 7 días. ${v.n === 1 ? 'Hay 1' : `Hay ${v.n}`}.` : `${v.low ? `Lo que más te baja: ${v.low}. ` : ''}${v.tip}`;
  if (n === null) return `<div class="h-rl z-rl">${fila(readyIcon(v), v.t, txt)}</div>`;
  const W = v.F.reduce((a, f) => a + f.w, 0), one = x => fmtN(Math.round(x * 10) / 10), b = v.F.find(f => f.k === 'Noches antes'), G = [['n', 'Tu sueño'], ['c', 'Tu corazón'], ['a', 'Lo de ayer']].map(([g, t]) => { const L = v.F.filter(f => f.g === g); return L.length ? { t, v: 10 * L.reduce((a, f) => a + f.w * f.v, 0) / W, m: 10 * L.reduce((a, f) => a + f.w, 0) / W } : null; }).filter(Boolean);
  return `<details class="z-pr"><summary class="h-rl z-rl">${fila(readyIcon(v), v.t, txt, I.down)}</summary><div><div class="r-mu">${G.map(g => `<p><span>${g.t}</span>${pctBar(g.v / g.m, v.lv.c)}<small><b class="num">${one(g.v)}</b> de ${one(g.m)}</small></p>`).join('')}</div>
    <p class="f-cn">${b ? `El sueño incluye las noches anteriores, con ${horas([1, 2, 3].map(k => HL.D[addDays(v.day, -k)]?.sueno).filter(Boolean).reduce((a, x, _, L) => a + x / L.length, 0))} en promedio. ` : ''}${Math.round(v.raw) > n ? `Suman ${one(v.raw)}, pero con ${v.why.length > 1 ? 'dos avisos' : 'un aviso'} el puntaje no pasa de ${n}. ` : ''}De 8 a 10, dale con todo. De 5 a 7, bien para entrenar. De 2 a 4, ve con calma. De 0 a 1, mejor descansa.</p>
    <p class="f-cn">Si falta un dato, sus puntos se reparten entre los demás. Si tu respiración o tu temperatura al dormir suben bastante, te aviso y el puntaje no pasa de 7. Es un cálculo de FIRME con la misma escala del Apple Watch, así que puede no coincidir con el del reloj. No es un consejo médico.</p></div></details>`;
}
// Las fases en una sola barra ancha, con su tiempo adentro
function zFases(d) {
  const h = HL.D[d], P = SLEEP.map(([k, n, c]) => ({ k, n, c, v: h[k] || 0 })).filter(x => x.v), N = P.filter(x => x.k !== 'nucleo').map(x => [x, normal(x.k, d)]).filter(x => x[1]); if (P.length < 2) return '';
  return hSec(d === today ? 'Tus fases de sueño' : `Tus fases de sueño del ${esc(fmtD(d, { weekday: 'long' }))}`, `<div class="c-db z-fa" role="img" aria-label="${P.map(x => `${x.n} ${durTxt(x.v)}`).join(', ')}">${P.map(x => `<i style="flex:${x.v.toFixed(3)};background:${x.c}"${x.k === 'profundo' ? ' class="b"' : ''}><b class="num">${hm(x.v)}</b></i>`).join('')}</div><div class="c-dl z-fl">${P.map(x => `<span style="flex:${x.v.toFixed(3)}">${x.n}</span>`).join('')}</div>${N.length ? `<p class="f-cn">Lo normal en ti: ${yList(N.map(([x, m]) => `${hm(m)} de ${x.n === 'REM' ? 'REM' : x.n.toLowerCase()}`))}.</p>` : ''}`);
}
// Señales de tu cuerpo: lo que se compara con lo normal en el usuario. z: zona normal alrededor de la mediana, con los mismos límites
// que recovery(). dir: -1 mejor bajo, 1 mejor alto, 0 cerca de lo suyo. w: cómo se dice cuando está bajo o alto.
const SIGNS = [
  { k: 'pulso', n: 'Pulso en reposo', u: 'lpm', q: 'mejor bajo', dir: -1, z: m => [m - 5, m + 5], f: x => String(Math.round(x)), w: ['tu pulso en reposo está bajo', 'tu pulso en reposo está alto'] },
  { k: 'vfc', n: 'Variabilidad', u: 'ms', q: 'mejor alta', dir: 1, z: m => [m * 0.75, m * 1.25], f: x => String(Math.round(x)), w: ['la variabilidad de tu pulso está baja', 'la variabilidad de tu pulso está alta'] },
  { k: 'despierto', n: 'Despierto', u: 'min', q: 'mejor poco', dir: -1, z: m => [Math.max(0, m - 1 / 6), m + 1 / 3], f: x => String(Math.round(x * 60)), w: ['estuviste poco rato despierto', 'estuviste más rato despierto'] },
  { k: 'respira', n: 'Respiración', u: '/min', q: 'mejor estable', dir: 0, z: m => [m - 1.5, m + 1.5], f: x => nfmt(x, { minimumFractionDigits: 1, maximumFractionDigits: 1 }), w: ['respiraste más lento', 'respiraste más rápido'] },
  { k: 'muneca', n: 'Temperatura', u: '°C', q: 'mejor estable', dir: 0, z: m => [m - 0.6, m + 0.6], f: x => nfmt(x, { minimumFractionDigits: 1, maximumFractionDigits: 1 }), w: ['tu temperatura bajó', 'tu temperatura subió'] }];
// Una línea por señal: nombre y qué conviene, la zona normal con el punto de hoy, y el valor
function zSenal(s) {
  const D = HL.D, d = Object.keys(D).filter(x => D[x][s.k] !== undefined && x <= today && x >= addDays(today, -6)).sort().pop(); if (!d) return null;
  const v = D[d][s.k], L = antes(s.k, d), when = d === today ? '' : d === addDays(today, -1) ? 'ayer' : `el ${fmtD(d, { weekday: 'long' })}`, row = (c, bar) => `<div class="z-sg${c}"><span><b>${s.n}</b><small>${s.q}</small></span>${bar}<span class="hrv"><b class="num">${s.f(v)}</b><em>${s.u}</em>${when ? `<small>${when}</small>` : ''}</span></div>`;
  if (L.length < 7) return { h: row('', `<small>${L.length} de 7 días para comparar</small>`) };
  const m = median(L), [a, b] = s.z(m), side = v >= b ? 1 : v <= a ? -1 : 0, good = side && side === s.dir, bad = side && (s.dir ? !good : side > 0), p2 = (b - a) * 0.25, lo = Math.min(a - p2, v, ...L), hi = Math.max(b + p2, v, ...L), x = n => 3 + (n - lo) / (hi - lo) * 94, txt = side ? s.w[side > 0 ? 1 : 0] : '';
  return { m, good, bad, txt, h: row(bad ? ' bad' : '', `<span class="gb" role="img" aria-label="${txt || 'Normal para ti'}. Lo normal en ti va de ${s.f(a)} a ${s.f(b)}"><i style="left:${x(a).toFixed(1)}%;width:${(x(b) - x(a)).toFixed(1)}%"></i><u style="left:${x(v).toFixed(1)}%"></u></span>`) };
}
function zSenales() {
  const X = SIGNS.map(zSenal).filter(Boolean), M = X.filter(r => r.m !== undefined), bad = X.filter(r => r.bad), up = X.filter(r => r.good); if (!X.length) return '';
  const say = !M.length ? 'Con 7 días de datos te digo qué es lo normal en ti.' : bad.length ? `<b>Fuera de lo normal en ti:</b> ${yList(bad.map(r => r.txt))}.` : up.length ? `<b>Mejor que lo normal en ti:</b> ${yList(up.map(r => r.txt))}. Lo demás está como siempre.` : M.length < X.length ? 'Lo que ya puedo comparar está dentro de lo normal en ti.' : 'Todo está dentro de lo normal en ti.';
  return hSec('Señales de tu cuerpo', `<div class="z-se">${X.map(r => r.h).join('')}</div><p class="f-cn">${say}</p>
    <details class="ixhow"><summary>Qué significa cada una</summary><p>La zona clara de la barra es lo normal en ti y el punto es tu último dato: verde está bien, amarillo es para fijarse.</p><p><b>Pulso en reposo:</b> tus latidos por minuto en calma. Suele bajar cuando estás descansado y en mejor forma, y sube con cansancio, alcohol, estrés o enfermedad.</p><p><b>Variabilidad:</b> cuánto cambia el tiempo entre un latido y otro. Suele bajar con cansancio, estrés o poco sueño.</p><p><b>Despierto:</b> minutos que pasaste despierto entre que te dormiste y te levantaste.</p><p><b>Respiración y temperatura,</b> las dos al dormir: aquí no hay más ni menos mejor. Lo bueno es que casi no cambien. Si suben bastante, puede ser un resfrío, alcohol o una noche de calor.</p><p>Compárate contigo y no con otras personas. Un día suelto dice poco: importa si se repite.</p></details>`);
}
// Columnas que van de un valor a otro: de la hora en que te duermes a la que despiertas, o del pulso más alto al más bajo del día
function rango(D, { c, f, up }) {
  D = D.slice(-Math.max(4, Math.floor(gW() / 44))); const X = D.filter(d => d.a != null); if (!X.length) return '';
  const W = gW(), w = W / D.length, bw = 14, A = X.flatMap(d => [d.a, d.b]), mn = Math.min(...A), mx = Math.max(...A), y = v => 20 + (up ? mx - v : v - mn) / (mx - mn || 1) * 92, last = D.findLastIndex(d => d.a != null), t = (k, x, yy, s) => `<text class="${k}" x="${x.toFixed(1)}" y="${yy.toFixed(1)}">${s}</text>`;
  return `<svg class="f-gr" viewBox="0 0 ${W} 154" role="img" aria-label="${esc(X.map(d => `${d.l}: ${f(d.a)} a ${f(d.b)}`).join('; '))}">${D.map((d, i) => { const x = w * i + w / 2, z = i === last, k = z ? 'h' : 'v'; return (d.a == null ? t('', x, 72, '–') : `<rect x="${(x - bw / 2).toFixed(1)}" y="${y(d.a).toFixed(1)}" width="${bw}" height="${Math.max(6, y(d.b) - y(d.a)).toFixed(1)}" rx="5" fill="${c}"${z ? '' : ' opacity=".45"'}/>${t(k, x, y(d.a) - 6, f(d.a))}${t(k, x, y(d.b) + 15, f(d.b))}`) + t(z ? 'h' : '', x, 150, d.l); }).join('')}</svg>`;
}
// Un número de Salud: los últimos 7 días uno por uno, o el promedio de cada 7 días. ex(): lo que hay que decir de él
function zNum(k, o) {
  if (cuV === 'sem') return nTend(k, o);
  const D = o.D || HL.D, R1 = v => +v.toFixed(o.r || 0), f = o.f || (v => fmtN(R1(v))), W = d7(), has = d => D[d]?.[k] != null, L = W.filter(d => has(d) && !(o.cerrado && d === today)); if (!L.length) return nTend(k, o);
  const avg = L.reduce((a, d) => a + D[d][k], 0) / L.length, n0 = antes(k, today, D), m = n0.length >= 7 ? median(n0) : null;
  return { k, n: o.n, v: (o.fv || f)(R1(avg)), g: graf(W.map(d => ({ l: lDia(d), v: has(d) ? R1(D[d][k]) : null })), { line: !o.bar, c: o.c, fmt: f, min: o.min, goal: o.bar && m ? m : 0, ref: o.ref }), t: `${o.u}${o.nota ? `; ${o.nota}` : ''}.${m ? ` Lo normal en ti es <b>${(o.fv || f)(R1(m))}</b>${o.bar ? ', la línea' : ''}.` : ''}${o.t ? ` ${o.t(R1(avg))}` : ''}`, how: o.how };
}
// Dos valores por día (a y b): la hora de dormir y la de despertar, o el pulso máximo y el mínimo
function zPar(k, a, b, o) {
  const D = HL.D, ok = d => D[d]?.[a] !== undefined && D[d]?.[b] !== undefined, all = Object.keys(D).filter(ok).sort(); if (!all.length) return null;
  const av = (L, q) => L.reduce((s, d) => s + D[d][q], 0) / L.length, wk = cuV === 'sem' && weeksBack(8).map(w => { const L = Array.from({ length: 7 }, (_, j) => addDays(w.A, j)).filter(ok); return { l: w.l, a: L.length >= 3 ? av(L, a) : null, b: L.length >= 3 ? av(L, b) : null }; }), some = wk && wk.filter(x => x.a !== null).length > 1, i = some ? wk.findIndex(x => x.a !== null) : 0, W = d7(), L7 = W.filter(ok);
  return { k, n: o.n, v: o.v(L7.length ? L7 : all.slice(-7), av), g: rango(some ? wk.slice(i) : (L7.length ? W : all.slice(-7)).map(d => ({ l: L7.length ? lDia(d) : dShort(d), a: ok(d) ? D[d][a] : null, b: ok(d) ? D[d][b] : null })), o), t: `${o.u}${some ? ', promedio de cada 7 días' : ''}. ${o.t}`, how: o.how };
}
// Con 10 noches compara el sueño después de los días con más y con menos luz
function luzTxt() {
  const D = HL.D, X = Object.keys(D).filter(d => d < today && d >= addDays(today, -60) && D[d].luz !== undefined && D[addDays(d, 1)]?.sueno).map(d => ({ l: D[d].luz, s: D[addDays(d, 1)].sueno })).sort((a, b) => a.l - b.l), n = X.length >> 1, av = L => L.reduce((a, x) => a + x.s, 0) / L.length, dif = X.length >= 10 ? av(X.slice(-n)) - av(X.slice(0, n)) : null;
  return dif === null ? `Con 10 noches te digo si duermes más después de los días con más luz. Van ${X.length}.` : Math.abs(dif) < 0.25 ? 'Por ahora duermes parecido después de los días con más y con menos luz.' : `Después de los días con más luz dormiste <b>${durTxt(Math.abs(dif))} ${dif > 0 ? 'más' : 'menos'}</b>. No prueba que sea por la luz.`;
}
function zNumeros() {
  const D = HL.D, W = new Set((HL.W || []).map(w => w.date)), walk = {}; Object.keys(D).forEach(d => { if (D[d].caminar !== undefined && !W.has(d)) walk[d] = { caminar: D[d].caminar }; }); // sin los días con caminata del reloj: la caminadora lo sube y no se podría comparar
  const all = Object.keys(D).filter(x => D[x].dormir !== undefined && x >= addDays(today, -28)), we = x => [0, 6].includes(pd(x).getDay()), A = all.filter(x => !we(x)).map(x => D[x].dormir), B = all.filter(we).map(x => D[x].dormir), dif = A.length >= 4 && B.length >= 2 ? median(B) - median(A) : 0, r0 = v => String(Math.round(v));
  const L = [
    zNum('sueno', { n: 'Sueño', c: '#a48bf7', r: 3, f: hm, fv: horas, fd: durTxt, u: 'Horas que dormiste', good: 1, bar: 1 }),
    zPar('horario', 'dormir', 'despertar', { n: 'Te duermes', c: '#a48bf7', f: clockT, u: 'Arriba, la hora en que te duermes; abajo, la que despiertas', v: (X, av) => clockT(av(X, 'dormir')), t: Math.abs(dif) >= 0.75 ? `El fin de semana te duermes <b>${durTxt(Math.abs(dif))} más ${dif > 0 ? 'tarde' : 'temprano'}</b>.` : all.length >= 7 ? `Lo normal en ti es dormirte a las ${clockT(median(all.map(x => D[x].dormir)))} y despertar a las ${clockT(median(all.filter(x => D[x].despertar !== undefined).map(x => D[x].despertar)))}.` : '' }),
    zNum('luz', { n: 'Luz de día', c: '#fbbf24', u: 'Minutos de luz de día', nota: 'más es mejor', good: 1, bar: 1, cerrado: 1, t: luzTxt }),
    zNum('oxigeno', { ...OXI }),
    zNum('pulso', { ...PUL }),
    zNum('caminar', { n: 'Al caminar', c: '#ff5a1f', D: walk, u: 'Latidos por minuto cuando caminas en tu día normal', good: -1, min: 6, how: '<p>Si baja con los meses, tu corazón hace el mismo esfuerzo con menos trabajo.</p><p>No cuento los días con caminata registrada en el reloj, porque ahí vas más exigido.</p>' }),
    zPar('minmax', 'pmax', 'pmin', { n: 'Mín. y máx.', c: '#ff5a1f', up: 1, f: r0, u: 'Tu pulso más alto y más bajo de cada día', v: (X, av) => `${r0(av(X, 'pmin'))}–${r0(av(X, 'pmax'))}`, t: '', how: '<p>El mínimo suele ser durmiendo o muy quieto, y baja cuando mejora tu estado físico. El máximo depende de cuánto te moviste, así que no es bueno ni malo.</p>' }),
    zNum('vfc', { ...VFC })].filter(Boolean); if (!L.length) return '';
  const on = numOn('salud', L);
  return hSec('Tus números', `${numeros('salud', L.map(x => ({ ...x, how: '' })))}<div class="seg z-mo" role="group" aria-label="Cómo verlo"><button data-cuv="dias" aria-pressed="${cuV !== 'sem'}">Últimos 7 días</button><button data-cuv="sem" aria-pressed="${cuV === 'sem'}">Por semana</button></div>${on.how ? `<details class="ixhow"><summary>Cómo leerlo</summary>${on.how}</details>` : ''}`);
}
// Alteraciones respiratorias: solo tendencia. Apple las evalúa en 30 días, así que no mueven la Preparación, y FIRME no las califica
function zRespira() {
  const D = HL.D, X = Object.keys(D).filter(d => D[d].alterac !== undefined && d >= addDays(today, -29)).sort(); if (!X.length) return '';
  const mean = L => L.reduce((a, d) => a + D[d].alterac, 0) / L.length, avg = mean(X), P = X.filter(d => d < addDays(today, -6) && d >= addDays(today, -13)), W = d7().map(d => ({ l: lDia(d), v: D[d]?.alterac ?? null }));
  return fold('respira', 'Interrupciones al respirar', `${fmtN(Math.round(avg * 10) / 10)} por hora, ${X.length === 1 ? 'una noche con dato' : `promedio de ${X.length} noches`}`) + `${W.some(x => x.v !== null) ? graf(W, { line: 1, c: '#0ea48f', min: 2 }) : ''}<p class="f-cn">Por hora de sueño, mejor bajo.${P.length >= 3 ? ` En los 7 días anteriores fueron ${fmtN(Math.round(mean(P) * 10) / 10)} en promedio.` : ''}</p><p class="f-cn">Son pausas breves o momentos en que respiras más superficial mientras duermes. El reloj las estima por los movimientos de tu muñeca. Todos tenemos algunas, y suben con alcohol o un resfrío: importa si siguen altas por semanas, no una noche, así que no cambian tu Preparación.</p><p class="f-cn">En la app Salud, en Respiratorio, Apple dice si están elevadas o no. No es un diagnóstico: si roncas o amaneces cansado, consulta a un médico aunque el reloj no te avise.</p></div></details>`;
}
// Secciones plegadas: recuerdan si el usuario las abrió mientras la app siga abierta
const hOpen = {};
const fold = (id, t, sub, open) => `<details class="card fold" data-fold="${id}"${hOpen[id] ?? open ? ' open' : ''}><summary><span><b class="ct">${t}</b><small>${sub}</small></span>${I.chev}</summary><div>`;
document.addEventListener('toggle', e => { const k = e.target.dataset?.fold; if (k) hOpen[k] = e.target.open; }, true);
// Sincronizar ahora. Health Auto Export no deja que una página web le pida enviar, pero sí un atajo del iPhone:
// el botón abre el atajo SHORTCUT, que ejecuta las dos automatizaciones, y al volver FIRME espera a que llegue el envío nuevo.
const SHORTCUT = 'Sincronizar FIRME'; let syHelp = false, syFrom = null, syBusy = false;
const syReady = () => localStorage.getItem('mg-atajo') === '1';
function syncHtml() {
  return `${syReady() ? `<a class="ghostbtn syb" id="hsync" href="shortcuts://run-shortcut?name=${encodeURIComponent(SHORTCUT)}">${syBusy ? 'Esperando los datos…' : 'Sincronizar ahora'}</a>` : `<button class="ghostbtn syb" id="hsyhelp" aria-expanded="${syHelp}">Sincronizar ahora</button>`}
  ${syHelp ? `<div class="card" style="margin-bottom:14px"><b class="ct">Crea el atajo, una sola vez</b><ol class="hsteps">
    <li>Abre <b>Atajos</b> y crea uno nuevo.</li>
    <li>Busca <b>Auto Export</b> y agrega la acción para ejecutar una automatización (<b>Run Custom Automation</b>). Elige la de Métricas de salud.</li>
    <li>Agrega la misma acción otra vez y elige la de Entrenamientos.</li>
    <li>Ponle de nombre <b>${SHORTCUT}</b>, igual que aquí, y ejecútalo una vez para dar los permisos.</li></ol>
    <div class="row2"><a class="ghostbtn" href="shortcuts://create-shortcut">Abrir Atajos</a><button class="ghostbtn" id="hsyok">Ya lo creé</button></div></div>` : ''}`;
}
async function syncWait() {
  if (syFrom === null || syBusy) return; const from = syFrom; syFrom = null; syBusy = true; if (parse()[0] === 'salud') rerender();
  let ok = false; for (let i = 0; i < 15 && !ok && !document.hidden; i++) { await loadHealth(); ok = (HL?.link?.last_at || '') !== from; if (!ok) await new Promise(r => setTimeout(r, 3000)); }
  syBusy = false; if (parse()[0] === 'salud') rerender();
  if (ok) healthToast(); // el segundo envío (entrenamientos) llega un poco después y lo trae watchHealth
  else if (!document.hidden) toast('Todavía no llega un envío nuevo. Revisa que el atajo haya terminado bien.');
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) syncWait(); });
// El atajo también se lanza sin salir de FIRME (toque posterior). En cualquier pantalla, cada 4 segundos se pregunta solo por la marca del
// último envío (una fila); si cambió, se bajan los datos y cambian los números a la vista.
const hMark = l => l ? [l.last_at, l.last_ok, l.last_note].join('|') : '';
let hToastAt = 0, hAsk = false;
function healthToast() {
  if (HL?.link && !+HL.link.last_ok) { toast('Llegó un envío de Apple Health, pero no se pudo guardar. Mira el motivo en Salud.'); return; }
  if (Date.now() - hToastAt > 30e3) toast('Datos de Apple Health actualizados'); hToastAt = Date.now(); // los dos envíos del atajo avisan una sola vez
}
async function watchHealth() {
  if (DEMO || hOff || document.hidden || !navigator.onLine || syBusy || hBusy || hAsk || (HL && !HL.link)) return; hAsk = true;
  try {
    if (!HL) { await loadHealth(); return; } // la primera carga falló
    // Sin api(): si el ingreso venció, esta pregunta de fondo no debe sacar al usuario de lo que está haciendo
    const r = await fetch('/api/health/last', { credentials: 'same-origin', redirect: 'manual', signal: AbortSignal.timeout?.(10e3) }); if (!r.ok) return;
    const l = await r.json(), from = hMark(HL?.link); if (!l.link || hMark(l.link) === from) return;
    await loadHealth(); if (hMark(HL?.link) !== from) healthToast();
  } catch (e) {} finally { hAsk = false; }
}
setInterval(watchHealth, 4e3);
function healthPage() {
  tab('n-sal'); dock(); const l = HL?.link, D = HL?.D || {}, days = Object.keys(D).sort().reverse(), dn = d => d === today ? 'Hoy' : d === addDays(today, -1) ? 'Ayer' : esc(cap(fmtD(d, { weekday: 'short', day: 'numeric', month: 'short' })));
  if (!HL) { VIEW.html = '<section class="r-1"><p class="f-bs" id="hload"><b>Tu salud.</b> Cargando…</p></section>'; return; }
  const v = days.length ? readyNow() : null, sl = days.find(d => D[d].sueno && d >= addDays(today, -6)), O = routed(), copy = (t, v, k) => `<div class="hcopy"><span><small>${t}</small><code>${esc(v)}</code></span><button class="ghostbtn" data-copy="${k}">Copiar</button></div>`;
  const alerta = l?.last_at && !+l.last_ok ? `<p class="z-al"><b>El último envío no se pudo guardar.</b> ${esc(l.last_note)}</p>` : '';
  const conex = hKey ? `<div class="card">${copy('URL', HURL, 'url')}${copy('Clave del encabezado', 'Authorization', 'name')}${copy('Valor del encabezado', 'Bearer ' + hKey, 'key')}<p class="small" style="margin:12px 0 0">El valor se muestra solo ahora. Si lo pierdes, crea otra clave. No lo compartas.</p></div>` : l ? '' : '<button class="f-btn p" id="hnew">Crear mi clave</button>';
  const pasos = !l || hKey || !l.last_at ? `<b class="ct z-c1">En Health Auto Export</b><ol class="hsteps">
    <li>Entra a <b>Exportar</b>, <b>Automatizado</b> y toca <b>Nueva Automatización</b>. Elige <b>API REST</b> y formato <b>JSON</b>.</li>
    <li>Pega la URL. En <b>Encabezados HTTP</b> pega la clave y el valor de arriba.</li>
    <li>En <b>Tipo de datos</b> elige <b>Métricas de salud</b> y marca solo: energía activa, energía en reposo, pasos, peso, frecuencia cardiaca, frecuencia cardiaca en reposo, promedio de frecuencia cardiaca al caminar, variabilidad de la frecuencia cardiaca, saturación de oxígeno, porcentaje de grasa corporal, masa corporal magra, tiempo a la luz del día, pisos subidos, horas de pie, frecuencia respiratoria, alteraciones respiratorias, temperatura de la muñeca, VO2 máx y análisis del sueño.</li>
    <li>Pon <b>Versión 2</b>, intervalo <b>Predeterminado</b>, activa <b>Resumir datos</b> y agrupa por <b>Día</b>.</li>
    <li>Pon la frecuencia en 1 hora, guarda y toca <b>Ejecutar ahora</b>.</li>
    <li>Crea otra automatización igual, pero con tipo de datos <b>Entrenamientos</b>. Enciende los datos de ruta (así llegan el mapa y la altura de tus salidas), enciende las métricas del entrenamiento y elige Segundos en su agrupación: así llega tu pulso durante las pesas.</li></ol>` : '';
  const claves = l ? `<div class="row2"><button class="ghostbtn" id="hnew">Crear otra clave</button><button class="ghostbtn" id="hoff">Desconectar</button></div>${syReady() ? '<button class="linkbtn" id="hsyredo">Ver cómo se crea el atajo</button>' : ''}` : '';
  const fila = (a, b, c, d2) => `<div class="z-li"><span><b>${a}</b><small>${b}</small></span><span><b class="num">${c}</b><small>${d2}</small></span></div>`;
  VIEW.html = `${sl ? zNoche(sl, v) : `<section class="r-1"><p class="f-bs"><b>${days.length ? 'Falta el sueño de anoche.' : l?.last_at ? 'Todavía no hay datos.' : 'Aquí verás cómo duermes y cómo amaneces.'}</b> ${days.length ? 'Usa el reloj al dormir y aparece al despertar.' : 'Tu sueño, tu pulso, tus pasos y tu gasto llegan solos desde el Apple Watch.'}</p></section>`}
  ${days.length ? zPrep(v) : ''}${alerta}${days.length ? `${sl ? zFases(sl) : ''}${zSenales()}${zNumeros()}` : ''}
  ${days.length ? outList(O, 3) : ''}
  <section class="z-ms">${days.length ? zRespira() : ''}${days.length && !O.length && l ? outHelp() : ''}
  ${HL.W.length ? `${fold('reloj', 'Entrenamientos del reloj', `${HL.W.length} guardados`)}${HL.W.slice(0, 12).map(w => `<button class="z-li" data-go="${esc(wGo(w))}"><span><b>${esc(wName(w))}</b><small>${gymOf(w) ? `Parte de ${esc(rName(gymOf(w).r, gymOf(w).name))}. ` : ''}${dn(w.date)}, ${esc(w.start.slice(11))}${w.hr_avg ? `, pulso ${Math.round(w.hr_avg)}${w.hr_max ? `, máx. ${Math.round(w.hr_max)}` : ''}` : ''}</small></span><span><b class="num">${w.minutes ? Math.round(w.minutes) + ' min' : ''}</b><small>${[w.kcal ? kc(w.kcal) + ' kcal' : '', w.km ? fmtN(w.km) + ' km' : ''].filter(Boolean).join(', ')}</small></span></button>`).join('')}</div></details>` : ''}
  ${days.length ? `${fold('dias', 'Últimos 14 días', 'Gasto, pasos, sueño y peso')}${days.slice(0, 14).map(d => { const x = D[d]; return fila(dn(d), [x.pasos ? kc(x.pasos) + ' pasos' : '', x.sueno ? 'sueño ' + horas(x.sueno) : '', x.peso ? fmtN(x.peso) + ' kg' : ''].filter(Boolean).join(', '), spent(x) || x.activa ? kc(spent(x) || x.activa) + ' kcal' : '', spent(x) ? 'gasto total' : x.activa ? 'en movimiento' : ''); }).join('')}</div></details>` : ''}
  ${l ? fold('conexion', 'Conexión con tu reloj', l.last_at ? `Último envío ${agoTxt(l.last_at)}` : 'Esperando el primer envío', hKey || !l.last_at) + conex + pasos + claves + '</div></details>' : ''}</section>
  ${!l ? hSec('Cómo conectarlo', conex + pasos) : ''}
  ${l?.last_at ? `<div class="sybox">${syncHtml()}<p class="f-cn">Datos actualizados ${whenTxt(l.last_at)}</p></div>` : ''}`;
}

/* ---------- salidas con ruta: caminatas, cerro y trekking ---------- */
// El reloj graba el GPS, la altura y el pulso; llegan con "Entrenamientos" de Health Auto Export y quedan en health_routes. HL.R: resumen por entrenamiento.
// Es información privada: nunca en la demo ni en el widget. RU: detalle de la salida abierta, solo en memoria.
const RU = {}, // Un cerro grabado como caminata también es trekking: subir al menos 80 metros y 25 por kilómetro
  climbs = w => { const r = HL?.R?.[w.id]; return !!r && wKind(w.name) === 'pie' && wOut(w) && r.up >= 80 && w.km > 0 && r.up / w.km >= 25; },
  isTrek = w => /sender|hik|trek|excurs/i.test(w.name) || climbs(w);
let ruMode = 'sube', ruAt = null;
const routed = () => (HL?.W || []).filter(w => HL.R?.[w.id]), ruGo = w => '#/ruta/' + encodeURIComponent(w.id);
const durT = m => { m = Math.round(m); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${pad(m % 60)}`; };
function outRow(w) {
  const r = HL.R[w.id]; let M = []; try { M = JSON.parse(r.mini); } catch (e) {}
  return `<button class="outr" data-go="${esc(ruGo(w))}"><svg viewBox="-8 -8 116 116" aria-hidden="true"><polyline points="${M.map(p => +p[0] + ',' + +p[1]).join(' ')}"/></svg><span><b>${esc(wName(w))}</b><small>${w.date === today ? 'Hoy' : esc(cap(fmtD(w.date, { weekday: 'short', day: 'numeric', month: 'short' })))}, ${esc(w.start.slice(11))}</small><small>${[w.km ? fmtN(w.km) + ' km' : '', w.minutes ? durT(w.minutes) : '', r.up !== null ? `sube ${kc(r.up)} m` : ''].filter(Boolean).join(' · ')}</small></span>${I.chev}</button>`;
}
const outList = (L, n) => L.length ? hSec('Tus salidas', `<div class="z-ou">${L.slice(0, n).map(outRow).join('')}${L.length > n ? `<details class="more"><summary>${L.length - n === 1 ? 'Ver una anterior' : `Ver ${L.length - n} anteriores`}${I.down}</summary>${L.slice(n, 80).map(outRow).join('')}</details>` : ''}</div>`) : '';
const outHelp = () => fold('rutas', 'Graba tus salidas con mapa', 'Caminatas, cerro y trekking') + `<ol class="hsteps"><li>En el reloj abre <b>Entrenamiento</b> y elige <b>Senderismo</b> para cerro o trekking, o <b>Caminata al aire libre</b>.</li><li>En Health Auto Export, en la automatización de <b>Entrenamientos</b>, enciende <b>Incluir datos de ruta</b>. Se hace una sola vez.</li><li>Al terminar, sincroniza como siempre. La salida aparece aquí con su mapa, la altura y tu esfuerzo en cada subida.</li></ol></div></details>`;

// Une los puntos con el pulso y calcula pendiente, tramos y kilómetros. p: [segundos, lat, lon, altura, metros]; pulse: [segundos, promedio, máximo]
function routeCalc(points, pulse, km) {
  const end = points[points.length - 1][4], k = km && end && km * 1000 / end > 0.7 && km * 1000 / end < 1.3 ? km * 1000 / end : 1; let j = 0, a = 0, b = 0; // la distancia oficial es la del reloj
  const P = points.map(p => { while (j < pulse.length - 1 && Math.abs(pulse[j + 1][0] - p[0]) <= Math.abs(pulse[j][0] - p[0])) j++; return { t: p[0], lat: p[1], lon: p[2], h: p[3], d: p[4] * k, v: pulse[j] && Math.abs(pulse[j][0] - p[0]) <= 45 ? pulse[j][1] : null }; });
  // Pendiente: lo que cambia la altura en los 100 metros alrededor de cada punto
  P.forEach(p => { while (a < P.length - 1 && P[a].d < p.d - 50) a++; while (b < P.length - 1 && P[b].d < p.d + 50) b++; const A = P[a], B = P[b]; p.g = A.h === null || B.h === null || B.d - A.d < 20 ? 0 : (B.h - A.h) / (B.d - A.d) * 100; });
  const z = () => ({ sec: 0, m: 0, up: 0, hv: 0, ht: 0 }), T = { sube: z(), plano: z(), baja: z() }, K = [];
  for (let i = 1; i < P.length; i++) {
    const p = P[i], q = P[i - 1], sec = p.t - q.t, m = p.d - q.d, dh = p.h === null || q.h === null ? 0 : p.h - q.h, v = p.v ?? q.v, ki = Math.floor(p.d / 1000), o = K[ki] ||= { ...z(), n: ki + 1 };
    const add = x => { x.sec += sec; x.m += m; x.up += dh; if (v !== null) { x.hv += v * sec; x.ht += sec; } };
    p.st = sec > 0 && m / sec > 0.3 ? p.g > 5 ? 'sube' : p.g < -5 ? 'baja' : 'plano' : 'pausa'; add(o); if (p.st !== 'pausa') add(T[p.st]); // las pausas no cuentan en los tramos
  }
  const hr = x => x.ht > 30 ? Math.round(x.hv / x.ht) : null; [...Object.values(T), ...K.filter(Boolean)].forEach(x => x.hr = hr(x));
  return { P, T, Q: pulse, K: K.filter(Boolean), hasV: P.some(p => p.v !== null), hasH: P.some(p => p.h !== null) };
}
const GCOL = [[15, '#ff2e4d', 'Subida fuerte'], [5, '#ff8a1f', 'Subida'], [-5, '#2fd38a', 'Plano'], [-1e9, '#3fa2ff', 'Bajada']], HCOL = ['#3fa2ff', '#2fd38a', '#ff8a1f', '#ff2e4d'];
function ruColor(c) {
  if (ruMode !== 'pulso' || !c.hasV) return { f: p => GCOL.find(x => p.g > x[0])[1], L: GCOL.map(x => [x[1], x[2]]) };
  const zb = c.date && zoneBase(c.date); if (zb) { const l = zb.lims; return { f: p => p.v === null ? '#6b7280' : ZN[l.filter(x => p.v >= x).length][1], L: ZN.map((z, i) => [z[1], `Zona ${i + 1}, ${z[0]}`]) }; }
  const V = c.P.map(p => p.v).filter(v => v !== null).sort((a, b) => a - b), lo = V[Math.floor(V.length * 0.03)], hi = V[Math.ceil(V.length * 0.97) - 1], C = [1, 2, 3].map(i => Math.round(lo + (hi - lo) * i / 4));
  return { f: p => p.v === null ? '#6b7280' : HCOL[C.filter(x => p.v > x).length], L: [[HCOL[0], `Hasta ${C[0]}`], [HCOL[1], `${C[0] + 1} a ${C[1]}`], [HCOL[2], `${C[1] + 1} a ${C[2]}`], [HCOL[3], `Más de ${C[2]} lpm`]] };
}
// Mapa propio, sin librerías: cuadros de OpenStreetMap que pasan por el Worker (/mapa/z/x/y.png) y la ruta dibujada encima
const mapX = (lon, z) => (lon + 180) / 360 * 256 * 2 ** z, mapY = (lat, z) => { const s = Math.sin(lat * Math.PI / 180); return (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * 256 * 2 ** z; };
function mapFit(P, w, h, pad = 28) {
  const la = P.map(p => p.lat), lo = P.map(p => p.lon), a = Math.min(...lo), b = Math.max(...lo), c = Math.max(...la), d = Math.min(...la); let z = 17;
  while (z > 2 && (mapX(b, z) - mapX(a, z) > w - pad * 2 || mapY(d, z) - mapY(c, z) > h - pad * 2)) z--;
  return { z, x: (mapX(a, z) + mapX(b, z)) / 2, y: (mapY(c, z) + mapY(d, z)) / 2 };
}
function mapTiles(v, w, h) {
  const L = [], n = 2 ** v.z, x0 = v.x - w / 2, y0 = v.y - h / 2;
  for (let y = Math.max(0, Math.floor(y0 / 256)); y <= Math.min(n - 1, Math.floor((y0 + h) / 256)); y++) for (let x = Math.floor(x0 / 256); x <= Math.floor((x0 + w) / 256); x++) L.push({ k: `${v.z}/${(x % n + n) % n}/${y}`, l: Math.round(x * 256 - x0), t: Math.round(y * 256 - y0) });
  return L;
}
function mapLine(c, v, w, h) {
  const { f } = ruColor(c), at = p => [mapX(p.lon, v.z) - v.x + w / 2, mapY(p.lat, v.z) - v.y + h / 2], s = q => q[0].toFixed(1) + ',' + q[1].toFixed(1), X = c.P.map(at), G = []; let last = '';
  c.P.forEach((p, i) => { if (!i) return; const k = f(p); if (k === last) G[G.length - 1].p.push(s(X[i])); else G.push({ k: last = k, p: [s(X[i - 1]), s(X[i])] }); });
  // Ida y vuelta por el mismo sendero: lo más exigente queda arriba, para que la bajada no tape la subida
  const O = ruColor(c).L.map(x => x[0]), rk = g => (ruMode === 'pulso' && c.hasV ? 1 : -1) * O.indexOf(g.k); G.sort((a, b) => rk(a) - rk(b));
  const top = c.hasH ? c.P.reduce((a, p, i) => p.h !== null && (c.P[a].h === null || p.h > c.P[a].h) ? i : a, 0) : -1, mk = (i, col, r) => `<circle cx="${X[i][0].toFixed(1)}" cy="${X[i][1].toFixed(1)}" r="${r}" fill="${col}" stroke="#fff" stroke-width="2.5"/>`;
  const [tx, ty] = top >= 0 ? X[top] : [0, 0], cur = ruAt === null ? null : X[ruAt];
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true"><polyline points="${X.map(s).join(' ')}" fill="none" stroke="#0b0d10" stroke-width="8" stroke-linejoin="round" stroke-linecap="round"/>${G.map(g => `<polyline points="${g.p.join(' ')}" fill="none" stroke="${g.k}" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"/>`).join('')}${mk(X.length - 1, '#111827', 6)}${mk(0, '#16a34a', 6)}${top >= 0 ? `<path d="M${tx.toFixed(1)} ${(ty - 13).toFixed(1)}l9 15h-18z" fill="#111827" stroke="#fff" stroke-width="2" stroke-linejoin="round"/>` : ''}<circle class="rdot" cx="${cur ? cur[0].toFixed(1) : -20}" cy="${cur ? cur[1].toFixed(1) : -20}" r="8" fill="#ff5a1f" stroke="#fff" stroke-width="3"/></svg>`;
}
const MAPCRED = '<small class="mcred">© colaboradores de OpenStreetMap</small>';
// Perfil de altura y, debajo, el pulso en el mismo eje de kilómetros. Se recorre con el dedo.
function profile2(c, w) {
  const P = c.P, D = P[P.length - 1].d || 1, X = p => (p.d / D * w).toFixed(1), step = [1, 2, 5, 10, 20].find(s => D / 1000 / s <= 6) || 50;
  const chart = (key, col, h, name, u, area) => {
    const L = P.filter(p => p[key] !== null); if (L.length < 2) return ''; const top = L.reduce((a, p) => p[key] > a[key] ? p : a), low = L.reduce((a, p) => p[key] < a[key] ? p : a), lo = low[key], sp = Math.max(top[key] - lo, key === 'h' ? 20 : 10), Y = v => (h - 20 - (v - lo) / sp * (h - 42)).toFixed(1), pts = L.map(p => X(p) + ',' + Y(p[key])).join(' ');
    const lab = (p, dy) => { const x = +X(p); return `<text x="${Math.min(w - 2, Math.max(2, x))}" y="${+Y(p[key]) + dy}" text-anchor="${x < 40 ? 'start' : x > w - 40 ? 'end' : 'middle'}">${kc(p[key])}</text>`; };
    const gs = area ? Array.from({ length: 60 }, (_, i) => { const x = i / 59 * D, p = L.find(q => q.d >= x) || L[L.length - 1]; return `<stop offset="${(i / 59).toFixed(3)}" stop-color="${GCOL.find(q => p.g > q[0])[1]}"/>`; }).join('') : ''; if (area) col = 'url(#pfg)';
    return `<small class="pfn">${name}, en ${u}</small><svg class="pf" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${name}: entre ${kc(lo)} y ${kc(top[key])} ${u}">${area ? `<defs><linearGradient id="pfg" gradientUnits="userSpaceOnUse" x1="0" x2="${w}" y1="0" y2="0">${gs}</linearGradient></defs><polygon points="${X(L[0])},${h} ${pts} ${X(L[L.length - 1])},${h}" fill="${col}" opacity=".18"/>` : ''}<polyline points="${pts}" fill="none" stroke="${col}" stroke-width="2" stroke-linejoin="round"/>${lab(top, -7)}${lab(low, 15)}<line class="rcur" x1="-9" x2="-9" y1="0" y2="${h}"/></svg>`; };
  return `<div class="prof" data-prof>${chart('h', '#ff5a1f', 128, 'Altura', 'metros', true)}${chart('v', '#3b82f6', 96, 'Pulso', 'latidos por minuto')}<div class="pfk">${Array.from({ length: Math.floor(D / 1000 / step) + 1 }, (_, i) => i * step).filter(x => x * 1000 / D < 0.93).map(x => `<span style="left:${(x * 1000 / D * 100).toFixed(1)}%">${x}${x ? '' : ' km'}</span>`).join('')}</div></div>`;
}
const ruRead = p => p ? [`<b>Km ${fmtN(p.d / 1000)}</b>`, p.h !== null ? `${kc(p.h)} m` : '', Math.abs(p.g) >= 1 ? `${p.g > 0 ? 'sube' : 'baja'} ${Math.round(Math.abs(p.g))}%` : 'plano', p.v !== null ? `pulso ${p.v}` : '', durT(p.t / 60)].filter(Boolean).join(' · ') : 'Desliza el dedo por el gráfico para ver cada punto de la ruta';
const ruCur = () => { const [a, id] = parse(); return a === 'ruta' ? RU[id]?.c : null; };
function ruPoint(el, x) {
  const c = ruCur(); if (!c) return; const r = el.getBoundingClientRect(), D = c.P[c.P.length - 1].d, d = Math.max(0, Math.min(1, (x - r.left) / r.width)) * D; let i = c.P.findIndex(p => p.d >= d); if (i < 0) i = c.P.length - 1; ruAt = i;
  const p = c.P[i], v = $('view'), px = (p.d / D * r.width).toFixed(1); v.querySelectorAll('.rcur').forEach(l => { l.setAttribute('x1', px); l.setAttribute('x2', px); }); v.querySelector('.rread').innerHTML = ruRead(p);
  if (R3.play) r3Stop(); r3Draw();
}
document.addEventListener('pointerdown', e => { const el = e.target.closest?.('[data-prof]'); if (el) ruPoint(el, e.clientX); });
document.addEventListener('pointermove', e => { const el = e.target.closest?.('[data-prof]'); if (el && (e.buttons || e.pointerType === 'touch')) ruPoint(el, e.clientX); });
// El cerro en 3D: el mapa oscuro acostado y la ruta levantada según la altura. Se gira con el dedo y se recorre con el botón.
// El piso es HTML girado con CSS y la ruta va en un canvas; los dos usan la misma cuenta (proj), por eso calzan.
const R3 = { yaw: -0.5, prog: 1, raf: 0, id: null }, TILT = 1.02, PER = 900, r3h = () => Math.min(470, Math.round(innerHeight * 0.56));
function r3Scene(c, W, H) {
  const P = c.P, n = Math.min(360, P.length), S = Array.from({ length: n }, (_, i) => Math.round(i * (P.length - 1) / (n - 1))).map(i => ({ ...P[i], i })), v = mapFit(P, W * 1.05, W * 1.05, 0), ext = Math.max(...['x', 'y'].map(a => { const L = S.map(p => a === 'x' ? mapX(p.lon, v.z) : mapY(p.lat, v.z)); return Math.max(...L) - Math.min(...L); })) || 1;
  const k = Math.min(2.2, W * 0.8 / ext), hs = S.filter(p => p.h !== null).map(p => p.h), lo = hs.length ? Math.min(...hs) : 0, sp = hs.length ? Math.max(...hs) - lo : 0, up = 10 + 125 * Math.min(1, sp / 250); // un paseo casi plano no se dibuja como un cerro
  S.forEach(p => { p.x = (mapX(p.lon, v.z) - v.x) * k; p.y = (mapY(p.lat, v.z) - v.y) * k; p.z = p.h === null || !sp ? 6 : 6 + (p.h - lo) / sp * up; });
  // De vuelta por el mismo sendero: esa parte no levanta otra pared encima
  const cell = p => [Math.round(p.x / 9), Math.round(p.y / 9)], seen = new Map(); S.forEach((p, i) => { const [a, b] = cell(p); for (let u = -1; u < 2 && !p.dup; u++) for (let w = -1; w < 2; w++) { const o = seen.get((a + u) + ',' + (b + w)); if (o !== undefined && i - o > 25) { p.dup = true; break; } } if (!p.dup && !seen.has(a + ',' + b)) seen.set(a + ',' + b, i); });
  // Parte de lado, que es como mejor se ve el perfil
  let yaw = 0, wide = 0; for (let a = -1.5; a < 1.5; a += 0.1) { const L = S.map(p => p.x * Math.cos(a) - p.y * Math.sin(a)), e = Math.max(...L) - Math.min(...L); if (e > wide) { wide = e; yaw = a; } }
  return { yaw: yaw + 0.25, S, v, k, F: Math.ceil(W * 2.1 / k), top: hs.length ? S.reduce((a, p, i) => p.h !== null && (S[a].h === null || p.h > S[a].h) ? i : a, 0) : -1 };
}
// El cerro de verdad: altura real del terreno y foto satelital, en WebGL, con la ruta pegada encima.
// Unidades: el lado de la zona mide 2 (x al este, y al norte, z hacia arriba). Si no hay WebGL o no llega la altura, c.ter queda en 'no' y se usa el dibujo anterior.
const TN = 200, TFOV = Math.tan(0.31), TPIT = 0.6;
const pic = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
// Junta los cuadros de una zona cuadrada (mx, my: centro en 0 a 1; half: medio lado) en un canvas de n píxeles
async function terTiles(kind, ext, z, mx, my, half, n, need) {
  const cv = document.createElement('canvas'), g = cv.getContext('2d', { willReadFrequently: need }), k = 2 ** z, x0 = (mx - half) * k, y0 = (my - half) * k, s = n / (half * 2 * k), L = []; cv.width = cv.height = n;
  for (let y = Math.max(0, Math.floor(y0)); y < Math.min(k, y0 + half * 2 * k); y++) for (let x = Math.floor(x0); x < x0 + half * 2 * k; x++) L.push([x, y]);
  let bad = 0; await Promise.all(L.map(([x, y]) => pic(`/${kind}/${z}/${(x % k + k) % k}/${y}.${ext}`).then(i => { const a = Math.round((x - x0) * s), b = Math.round((y - y0) * s); g.drawImage(i, a, b, Math.round((x + 1 - x0) * s) - a, Math.round((y + 1 - y0) * s) - b); }, () => { bad++; })));
  if (bad && (need || bad > L.length / 3)) throw new Error('sin cuadros'); return cv;
}
async function terLoad(id, c) {
  c.ter = {}; const again = () => { if (parse()[0] === 'ruta' && !sw && !hold) rerender(); };
  try {
    if (!document.createElement('canvas').getContext('webgl')) throw new Error('sin webgl');
    const X = c.P.map(p => mapX(p.lon, 0) / 256), Y = c.P.map(p => mapY(p.lat, 0) / 256), a = Math.min(...X), b = Math.max(...X), d = Math.min(...Y), e = Math.max(...Y), mx = (a + b) / 2, my = (d + e) / 2, mt = 40075017 * Math.cos(c.P[0].lat * Math.PI / 180);
    const half = Math.max(Math.max(b - a, e - d) * 1.75, 1100 / mt), zf = px => Math.floor(Math.log2(px / 256 / (half * 2))), zh = Math.max(5, Math.min(14, zf(700))), n = Math.round(half * 2 * 2 ** zh * 256);
    const cv = await Promise.race([terTiles('relieve', 'png', zh, mx, my, half, n, true), new Promise((_, no) => setTimeout(no, 12e3, new Error('lento')))]), px = cv.getContext('2d').getImageData(0, 0, n, n).data;
    const at = (x, y) => { const q = (Math.min(n - 1, Math.max(0, y)) * n + Math.min(n - 1, Math.max(0, x))) * 4; return Math.max(0, px[q] * 256 + px[q + 1] + px[q + 2] / 256 - 32768); }, H = new Float32Array(TN * TN);
    for (let j = 0; j < TN; j++) for (let i = 0; i < TN; i++) { const u = i / (TN - 1) * n - 0.5, v = j / (TN - 1) * n - 0.5, x = Math.floor(u), y = Math.floor(v), s = u - x, t = v - y; H[j * TN + i] = (at(x, y) * (1 - s) + at(x + 1, y) * s) * (1 - t) + (at(x, y + 1) * (1 - s) + at(x + 1, y + 1) * s) * t; }
    for (let j = 1; j < TN - 1; j++) for (let i = 1; i < TN - 1; i++) { const q = j * TN + i, m = (H[q - 1] + H[q + 1] + H[q - TN] + H[q + TN]) / 4; if (Math.abs(H[q] - m) > 200) H[q] = m; } // un punto malo no hace una aguja
    const side = half * 2 * mt, R = c.P.map((p, i) => terAt(H, (X[i] - mx) / half, -(Y[i] - my) / half)), lo = Math.min(...R), rr = Math.max(...R) - lo, ex = Math.round(Math.min(2, Math.max(1.2, 0.125 * side / Math.max(rr, 60))) * 10) / 10, zs = 2 / side * ex;
    // Ruta cada tantos metros parejos, para que el recorrido avance a ritmo constante
    const end = c.P[c.P.length - 1].d, N = Math.min(900, Math.max(2, c.P.length)), S = []; let j = 1;
    for (let i = 0; i < N; i++) { const t = i / (N - 1) * end; while (j < c.P.length - 1 && c.P[j].d < t) j++; const A = c.P[j - 1], B = c.P[j], f = B.d > A.d ? Math.min(1, Math.max(0, (t - A.d) / (B.d - A.d))) : 0, m = (u, v) => u + (v - u) * f, x = (m(X[j - 1], X[j]) - mx) / half, y = -(m(Y[j - 1], Y[j]) - my) / half;
      S.push({ ...B, d: t, h: A.h === null || B.h === null ? B.h : m(A.h, B.h), i: j, x, y, z: (terAt(H, x, y) - lo) * zs + 0.004 }); }
    const xy = S.map(p => [p.x, p.y]); S.forEach((p, i) => { if (!i || i === N - 1) return; const L = xy.slice(Math.max(0, i - 3), i + 4); p.x = L.reduce((a, q) => a + q[0], 0) / L.length; p.y = L.reduce((a, q) => a + q[1], 0) / L.length; p.z = (terAt(H, p.x, p.y) - lo) * zs + 0.004; }); // sin el temblor del GPS
    const T = { H, S, lo, zs, ex, half, top: c.hasH ? S.reduce((a, p, i) => p.h !== null && (S[a].h === null || p.h > S[a].h) ? i : a, 0) : -1 };
    T.M = S.map((_, i) => { const L = S.slice(Math.max(0, i - 30), i + 31); return ['x', 'y', 'z'].map(k => L.reduce((a, p) => a + p[k], 0) / L.length); }); // camino suavizado que sigue la cámara
    T.C = ['x', 'y', 'z'].map(k => (Math.min(...S.map(p => p[k])) + Math.max(...S.map(p => p[k]))) / 2);
    // Parte desde el lado donde el cerro tapa menos la ruta
    let best = 1e9; for (let i = 0; i < 24; i++) { const y = i * Math.PI / 12, e = [Math.sin(y) * Math.cos(TPIT), -Math.cos(y) * Math.cos(TPIT), Math.sin(TPIT)]; let n = 0; for (let q = 0; q < S.length; q += 12) if (terHid(T, S[q], e)) n++; const w = n + (1 - Math.cos(y)) * 1.5; if (w < best) { best = w; T.yaw = y > Math.PI ? y - 2 * Math.PI : y; } }
    c.ter = T; again();
    const zi = Math.max(5, Math.min(17, zf(2048))); terTiles('satelite', 'jpg', zi, mx, my, half, 2048, false).then(i => { T.img = i; if (ruCur() === c && !R3.play) r3Draw(); }, () => {}); // sin foto queda el relieve pintado por altura
  } catch (e) { c.ter = 'no'; again(); }
}
const terAt = (H, x, y) => { const u = Math.min(TN - 1.001, Math.max(0, (x + 1) / 2 * (TN - 1))), v = Math.min(TN - 1.001, Math.max(0, (1 - y) / 2 * (TN - 1))), i = Math.floor(u), j = Math.floor(v), s = u - i, t = v - j, q = j * TN + i; return (H[q] * (1 - s) + H[q + 1] * s) * (1 - t) + (H[q + TN] * (1 - s) + H[q + TN + 1] * s) * t; };
const terHid = (T, p, e) => { for (let t = 0.02; t < 1; t += 0.02) { const x = p.x + e[0] * t, y = p.y + e[1] * t; if (Math.abs(x) > 1 || Math.abs(y) > 1) return false; if ((terAt(T.H, x, y) - T.lo) * T.zs > p.z + e[2] * t + 0.004) return true; } return false; };
const terHtml = (c, W, H) => { c.s3 = { ter: c.ter, yaw: c.ter.yaw, S: c.ter.S }; const d = Math.min(3, devicePixelRatio || 1), e = Math.min(2, d), st = `style="width:${W}px;height:${H}px"`;
  return `<canvas class="r3g" width="${Math.round(W * e)}" height="${Math.round(H * e)}" ${st} aria-hidden="true"></canvas><canvas class="r3c" width="${Math.round(W * d)}" height="${Math.round(H * d)}" ${st} role="img" aria-label="Tu ruta sobre el cerro en 3D. Desliza hacia los lados para girarla"></canvas>`; };
let GX = null; // un solo contexto WebGL vivo: iPhone permite pocos
function terGL(cv) {
  if (GX?.cv === cv) return GX; GX?.gl.getExtension('WEBGL_lose_context')?.loseContext(); GX = null;
  const gl = cv.getContext('webgl', { antialias: true, alpha: false }); if (!gl) return null;
  const prog = (v, f) => { const p = gl.createProgram(); [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, 'precision highp float;' + f]].forEach(([t, s]) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(p, o); }); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'shader');
    const U = {}, A = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; U[n] = gl.getUniformLocation(p, n); } for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_ATTRIBUTES); i++) { const n = gl.getActiveAttrib(p, i).name; A[n] = gl.getAttribLocation(p, n); } return { p, U, A }; };
  const land = prog('attribute vec3 p;attribute vec3 n;uniform mat4 m;uniform vec2 sh;varying vec3 q;varying vec3 w;void main(){q=p;w=n;vec4 c=m*vec4(p,1.);c.xy+=sh*c.w;gl_Position=c;}',
    'varying vec3 q;varying vec3 w;uniform sampler2D t;uniform float s;uniform vec2 hr;void main(){vec3 n=normalize(w);float l=clamp(dot(n,normalize(vec3(-.55,.5,.62))),0.,1.);float h=clamp((q.z-hr.x)/(hr.y-hr.x),0.,1.);vec3 a=mix(mix(vec3(.20,.25,.17),vec3(.45,.37,.27),smoothstep(0.,.6,h)),vec3(.80,.78,.75),smoothstep(.65,1.,h));vec3 b=texture2D(t,vec2(q.x+1.,1.-q.y)*.5).rgb;b=pow(b,vec3(.82))*1.22;vec3 c=mix(a,b,s)*(.42+.88*l);float r=length(q.xy);gl_FragColor=vec4(mix(c,vec3(.047,.051,.059),smoothstep(.72,.99,r)),1.);}');
  const line = prog('attribute vec3 a;attribute vec3 b;attribute vec4 k;attribute vec2 e;uniform mat4 m;uniform vec2 sh;uniform vec2 px;uniform float w;varying vec3 c;void main(){vec4 A=m*vec4(a,1.),B=m*vec4(b,1.);vec2 d=(B.xy/B.w-A.xy/A.w)*px;float l=length(d);d=l>.001?d/l:vec2(1.,0.);vec4 P=e.x>0.?B:A;P.xy+=(d*e.x+vec2(-d.y,d.x)*e.y)*w/px*P.w+sh*P.w;P.z-=(.0012+k.a*.0002)*P.w;c=k.rgb;gl_Position=P;}',
    'varying vec3 c;uniform vec4 o;void main(){gl_FragColor=vec4(mix(c,o.rgb,step(0.,o.r)),o.a);}');
  GX = { cv, gl, land, line, key: null }; cv.addEventListener('webglcontextlost', e => { e.preventDefault(); }); cv.addEventListener('webglcontextrestored', () => { if (GX?.cv === cv) { GX = null; r3Draw(); } });
  return GX;
}
function terBuild(X, c) {
  const { gl } = X, T = c.ter, V = new Float32Array(TN * TN * 6), I = new Uint16Array((TN - 1) * (TN - 1) * 6), h = (i, j) => (T.H[Math.min(TN - 1, Math.max(0, j)) * TN + Math.min(TN - 1, Math.max(0, i))] - T.lo) * T.zs, u = 2 / (TN - 1); let k = 0, lo = 1e9, hi = -1e9;
  for (let j = 0; j < TN; j++) for (let i = 0; i < TN; i++) { const z = h(i, j); lo = Math.min(lo, z); hi = Math.max(hi, z); V.set([i * u - 1, 1 - j * u, z, (h(i - 1, j) - h(i + 1, j)) / 2, (h(i, j + 1) - h(i, j - 1)) / 2, u], (j * TN + i) * 6); }
  for (let j = 0; j < TN - 1; j++) for (let i = 0; i < TN - 1; i++) { const a = j * TN + i; I.set([a, a + TN, a + 1, a + 1, a + TN, a + TN + 1], k); k += 6; }
  const buf = (t, d) => { const b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, d, gl.STATIC_DRAW); return b; }; if (X.v) { gl.deleteBuffer(X.v); gl.deleteBuffer(X.i); }
  X.v = buf(gl.ARRAY_BUFFER, V); X.i = buf(gl.ELEMENT_ARRAY_BUFFER, I); X.n = I.length; X.hr = [lo, Math.max(hi, lo + 0.05)]; X.key = T; X.img = null; X.mode = null;
}
function terLine(X, c) {
  const { gl } = X, S = c.ter.S, { f, L } = ruColor(c), O = L.map(x => x[0]), V = new Float32Array((S.length - 1) * 72), hard = ruMode === 'pulso' && c.hasV; let k = 0;
  for (let i = 1; i < S.length; i++) { const a = S[i - 1], b = S[i], q = f(b), n = parseInt(q.slice(1), 16), o = O.indexOf(q), rk = hard ? o + 1 : O.length - o; [[-1, -1], [1, -1], [-1, 1], [-1, 1], [1, -1], [1, 1]].forEach(e => { V.set([a.x, a.y, a.z, b.x, b.y, b.z, (n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255, rk, e[0], e[1]], k); k += 12; }); }
  X.l ||= gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, X.l); gl.bufferData(gl.ARRAY_BUFFER, V, gl.STATIC_DRAW); X.mode = ruMode;
}
// Cámara que mira al punto t desde lejos (D) y arriba. Devuelve la matriz y la cuenta para poner los rótulos
function terCam(t, yaw, D, asp) {
  const cp = Math.cos(TPIT), sp = Math.sin(TPIT), sy = Math.sin(yaw), cy = Math.cos(yaw), e = [t[0] + sy * cp * D, t[1] - cy * cp * D, t[2] + sp * D], r = [cy, sy, 0], u = [-sy * sp, cy * sp, cp], f = [-sy * cp, cy * cp, -sp], n = 0.02, F = 12, a = 1 / (TFOV * asp), b = 1 / TFOV, dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2], zz = (F + n) / (F - n), zw = -2 * F * n / (F - n), fe = -dot(f, e);
  return { e, m: [r[0] * a, u[0] * b, f[0] * zz, f[0], r[1] * a, u[1] * b, f[1] * zz, f[1], r[2] * a, u[2] * b, f[2] * zz, f[2], -dot(r, e) * a, -dot(u, e) * b, fe * zz + zw, fe] };
}
const terPt = (m, p) => { const w = m[3] * p.x + m[7] * p.y + m[11] * p.z + m[15]; return [(m[0] * p.x + m[4] * p.y + m[8] * p.z + m[12]) / w, (m[1] * p.x + m[5] * p.y + m[9] * p.z + m[13]) / w]; };
function terDraw(c, cv) {
  const T = c.ter, S = T.S, W = cv.offsetWidth, H = cv.offsetHeight, X = terGL(cv.previousElementSibling); if (!X || !W) return false; const { gl } = X; if (gl.isContextLost()) return S[S.length - 1];
  if (X.key !== T) terBuild(X, c); if (X.mode !== ruMode) terLine(X, c);
  if (T.img && X.img !== T.img) { X.t ||= gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, X.t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, T.img); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); const x = gl.getExtension('EXT_texture_filter_anisotropic'); if (x) gl.texParameterf(gl.TEXTURE_2D, x.TEXTURE_MAX_ANISOTROPY_EXT, 4); X.img = T.img; }
  // De lejos cabe la ruta entera entre el título y los números; al recorrerla la cámara se acerca y sigue el punto
  const asp = W / H, yT = 160, yB = H - 84, end = Math.max(1, Math.round(R3.prog * (S.length - 1))), box = D => { const { m } = terCam(T.C, R3.yaw, D, asp); let a = 9, b = -9, d = 9, e = -9; for (let i = 0; i < S.length; i += 9) { const q = terPt(m, S[i]); a = Math.min(a, q[0]); b = Math.max(b, q[0]); d = Math.min(d, q[1]); e = Math.max(e, q[1]); } return [a, b, d, e]; };
  let lo = 0.9, hi = 6; for (let i = 0; i < 9; i++) { const D = (lo + hi) / 2, [a, b, d, e] = box(D); if ((b - a) / 2 * W < W - 64 && (e - d) / 2 * H < yB - yT) hi = D; else lo = D; }
  const ease = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); }, near = R3.play ? ease(R3.prog / 0.12) * ease((1 - R3.prog) / 0.12) : 0, B = box(hi), mix = (a, b) => a + (b - a) * near, tgt = T.C.map((v, i) => mix(v, T.M[end][i])), mid = 1 - (yT + yB) / H, sh = [mix(-(B[0] + B[1]) / 2, 0), mix(mid - (B[2] + B[3]) / 2, mid)];
  let D = mix(hi, Math.max(0.5, hi * 0.5)), cam = terCam(tgt, R3.yaw, D, asp); for (let i = 0; i < 12 && Math.abs(cam.e[0]) < 1 && Math.abs(cam.e[1]) < 1 && cam.e[2] < (terAt(T.H, cam.e[0], cam.e[1]) - T.lo) * T.zs + 0.08; i++) cam = terCam(tgt, R3.yaw, D *= 1.12, asp); // nunca queda metida en el cerro
  const { m } = cam, pt = p => { const q = terPt(m, p); return [(q[0] + sh[0] + 1) / 2 * W, (1 - q[1] - sh[1]) / 2 * H]; };
  gl.viewport(0, 0, X.cv.width, X.cv.height); gl.clearColor(0.047, 0.051, 0.059, 1); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND);
  const use = (P, b, L, st) => { gl.useProgram(P.p); for (let i = 0; i < 4; i++) gl.disableVertexAttribArray(i); gl.bindBuffer(gl.ARRAY_BUFFER, b); L.forEach(([n, s, o]) => { gl.enableVertexAttribArray(P.A[n]); gl.vertexAttribPointer(P.A[n], s, gl.FLOAT, false, st * 4, o * 4); }); gl.uniformMatrix4fv(P.U.m, false, m); gl.uniform2f(P.U.sh, sh[0], sh[1]); };
  use(X.land, X.v, [['p', 3, 0], ['n', 3, 3]], 6); gl.uniform1f(X.land.U.s, X.img ? 1 : 0); gl.uniform2f(X.land.U.hr, X.hr[0], X.hr[1]); if (X.t) gl.bindTexture(gl.TEXTURE_2D, X.t); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, X.i); gl.drawElements(gl.TRIANGLES, X.n, gl.UNSIGNED_SHORT, 0);
  const P = X.line, stroke = (w, o, n) => { gl.uniform1f(P.U.w, w); gl.uniform4f(P.U.o, ...o); gl.drawArrays(gl.TRIANGLES, 0, n * 6); }, all = S.length - 1;
  use(P, X.l, [['a', 3, 0], ['b', 3, 3], ['k', 4, 6], ['e', 2, 10]], 12); gl.uniform2f(P.U.px, W / 2, H / 2); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
  gl.depthFunc(gl.GREATER); stroke(1.1, [-1, 0, 0, 0.45], end); gl.depthFunc(gl.LEQUAL); // detrás del cerro se ve tenue
  if (end < all) stroke(1, [1, 1, 1, 0.4], all); stroke(4.2, [0.03, 0.035, 0.045, 1], end); gl.depthMask(true); stroke(2.5, [-1, 0, 0, 1], end);
  const g = cv.getContext('2d'), d = cv.width / W, dot = (p, r, col) => { const q = pt(p), v = [cam.e[0] - p.x, cam.e[1] - p.y, cam.e[2] - p.z]; g.globalAlpha = terHid(T, p, v) ? 0.45 : 1; g.beginPath(); g.arc(q[0], q[1], r, 0, 7); g.fillStyle = col; g.fill(); g.lineWidth = 2.5; g.strokeStyle = '#fff'; g.stroke(); g.globalAlpha = 1; };
  g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H); dot(S[0], 5, '#22c55e'); if (R3.prog >= 1) dot(S[end], 5, '#0b0d10');
  if (T.top >= 0 && end >= T.top && S[T.top].h - S[0].h > 15) { const p = pt(S[T.top]), t = kc(HL.R[R3.id]?.alt_max ?? S[T.top].h) + ' m'; g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(p[0], p[1] - 30); g.stroke(); g.font = '700 14px "Plus Jakarta Sans",system-ui,sans-serif'; const w = g.measureText(t).width + 20, x = Math.max(8, Math.min(W - w - 8, p[0] - w / 2)); g.fillStyle = '#fff'; g.beginPath(); g.roundRect ? g.roundRect(x, p[1] - 55, w, 26, 8) : g.rect(x, p[1] - 55, w, 26); g.fill(); g.fillStyle = '#0b0d10'; g.textBaseline = 'middle'; g.fillText(t, x + 10, p[1] - 41.5); }
  let at = R3.prog < 1 ? end : null; if (at === null && ruAt !== null) at = S.reduce((a, p, i) => Math.abs(p.i - ruAt) < Math.abs(S[a].i - ruAt) ? i : a, 0);
  if (at !== null) { const q = pt(S[at]); g.globalAlpha = 0.3; g.fillStyle = '#fff'; g.beginPath(); g.arc(q[0], q[1], 15, 0, 7); g.fill(); dot(S[at], 7, '#ff5a1f'); }
  return S[end];
}

const r3Html = (c, W, H) => { if (c.ter?.H) return terHtml(c, W, H); const s = c.s3 = r3Scene(c, W, H), d = Math.min(3, devicePixelRatio || 1);
  return `<div class="r3f" style="width:${s.F}px;height:${s.F}px;left:${(W - s.F) / 2}px;top:${(H * 0.6 - s.F / 2).toFixed(1)}px">${mapTiles(s.v, s.F, s.F).map(t => `<img src="/mapa/${t.k}.png" alt="" width="257" height="257" style="left:${t.l}px;top:${t.t}px">`).join('')}</div><canvas class="r3c" width="${Math.round(W * d)}" height="${Math.round(H * d)}" style="width:${W}px;height:${H}px" role="img" aria-label="Tu ruta en 3D. Desliza hacia los lados para girarla"></canvas>`; };
function r3Draw() {
  const c = ruCur(), cv = $('view').querySelector('.r3c'); if (!c?.s3 || !cv) return false; if (c.s3.ter) return terDraw(c, cv);
  const { S, k, top } = c.s3, W = cv.offsetWidth, H = cv.offsetHeight, g = cv.getContext('2d'), d = cv.width / W, cy = H * 0.6, sb = Math.sin(R3.yaw), cb = Math.cos(R3.yaw), sa = Math.sin(TILT), ca = Math.cos(TILT);
  const raw = (x, y, z) => { const a = x * cb - y * sb, b = x * sb + y * cb, q = PER / (PER - (b * sa + z * ca)); return [a * q, (b * ca - z * sa) * q, b]; };
  // La ruta completa siempre cabe entre el título y los números, gire como gire
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; S.forEach(p => [p.z, 0].forEach(z => { const q = raw(p.x, p.y, z); x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }));
  const yT = 128, yB = H - 92, sc = Math.min(1.5, (W - 64) / (x1 - x0 || 1), (yB - yT) / (y1 - y0 || 1)), tx = -(x0 + x1) / 2 * sc, ty = (yT + yB) / 2 - cy - (y0 + y1) / 2 * sc, proj = (x, y, z) => { const q = raw(x, y, z); return [W / 2 + tx + q[0] * sc, cy + ty + q[1] * sc, q[2]]; };
  cv.previousElementSibling.style.transform = `translate(${tx.toFixed(2)}px,${ty.toFixed(2)}px) scale(${sc.toFixed(4)}) perspective(${PER}px) rotateX(${TILT}rad) rotateZ(${R3.yaw}rad) scale(${k})`;
  g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H); g.lineJoin = g.lineCap = 'round';
  const { f, L } = ruColor(c), O = L.map(x => x[0]), end = Math.max(1, Math.round(R3.prog * (S.length - 1))), A = S.slice(0, end + 1).map(p => proj(p.x, p.y, p.z)), B = S.slice(0, end + 1).map(p => proj(p.x, p.y, 0)), Q = [];
  for (let i = 1; i <= end; i++) Q.push({ i, k: f(S[i]), z: A[i][2] + A[i - 1][2] });
  const line = (L, a, b) => { g.beginPath(); g.moveTo(L[a][0], L[a][1]); for (let i = a + 1; i <= b; i++) g.lineTo(L[i][0], L[i][1]); g.stroke(); };
  g.strokeStyle = '#000'; g.globalAlpha = 0.5; g.lineWidth = 5; line(B, 0, end); // sombra en el piso
  const mid = (i, t) => [B[i][0] + (A[i][0] - B[i][0]) * t, B[i][1] + (A[i][1] - B[i][1]) * t];
  Q.filter(x => !S[x.i].dup).sort((a, b) => a.z - b.z).forEach(({ i, k }) => { g.fillStyle = k; [[0, 0.45, 0.1], [0.45, 0.8, 0.22], [0.8, 1, 0.4]].forEach(([a, b, o]) => { const p = [mid(i - 1, a), mid(i, a), mid(i, b), mid(i - 1, b)]; g.globalAlpha = o; g.beginPath(); p.forEach((q, j) => j ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.fill(); }); });
  const rk = x => (ruMode === 'pulso' && c.hasV ? 1 : -1) * O.indexOf(x.k), T = [...Q].sort((a, b) => rk(a) - rk(b) || a.i - b.i);
  [[11, 0.16], [6, 0.35], [3, 1]].forEach(([w, o]) => { g.lineWidth = w; g.globalAlpha = o; let i = 0; while (i < T.length) { let j = i; while (j + 1 < T.length && T[j + 1].k === T[i].k && T[j + 1].i === T[j].i + 1) j++; g.strokeStyle = T[i].k; line(A, T[i].i - 1, T[j].i); i = j + 1; } });
  g.globalAlpha = 1; const dot = (p, r, col) => { g.beginPath(); g.arc(p[0], p[1], r, 0, 7); g.fillStyle = col; g.fill(); g.lineWidth = 2.5; g.strokeStyle = '#fff'; g.stroke(); };
  dot(A[0], 5, '#22c55e'); if (R3.prog >= 1) dot(A[end], 5, '#0b0d10');
  if (top >= 0 && end >= top && S[top].h - S[0].h > 15) { const p = A[top], t = kc(HL.R[R3.id]?.alt_max ?? S[top].h) + ' m'; g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(p[0], p[1] - 30); g.stroke(); g.font = '700 14px "Plus Jakarta Sans",system-ui,sans-serif'; const w = g.measureText(t).width + 20, x = Math.max(8, Math.min(W - w - 8, p[0] - w / 2)); g.fillStyle = '#fff'; g.beginPath(); g.roundRect ? g.roundRect(x, p[1] - 55, w, 26, 8) : g.rect(x, p[1] - 55, w, 26); g.fill(); g.fillStyle = '#0b0d10'; g.textBaseline = 'middle'; g.fillText(t, x + 10, p[1] - 41.5); }
  let at = R3.prog < 1 ? end : null; if (at === null && ruAt !== null) at = S.reduce((a, p, i) => Math.abs(p.i - ruAt) < Math.abs(S[a].i - ruAt) ? i : a, 0);
  if (at !== null) { g.globalAlpha = 0.3; g.fillStyle = '#fff'; g.beginPath(); g.arc(A[at][0], A[at][1], 15, 0, 7); g.fill(); g.globalAlpha = 1; dot(A[at], 7, '#ff5a1f'); }
  return S[end];
}
const r3Hud = p => { const el = $('view').querySelector('.r3n'); if (!el) return; if (!el._h) el._h = el.innerHTML; const h = p ? `<span><b>${fmtN(p.d / 1000)} km</b><small>vas en</small></span>${p.h !== null ? `<span><b>${kc(p.h)} m</b><small>altura</small></span>` : ''}${p.v !== null ? `<span><b>${p.v}</b><small>pulso</small></span>` : ''}` : el._h; if (el.innerHTML !== h) el.innerHTML = h; if (!p) el._h = null; };
// Dibuja la ruta desde el inicio. play: el recorrido completo con los datos en vivo; sin play, la entrada corta al abrir la pantalla
function r3Run(play) {
  cancelAnimationFrame(R3.raf); const ms = play ? 11000 : 1900, y0 = (ruCur()?.s3?.yaw ?? 0) - (play ? 0.55 : 0.45), t0 = performance.now(); R3.play = play; r3Btn();
  const step = t => { const q = Math.min(1, Math.max(0, (t - t0) / ms)); R3.prog = play ? q : 1 - (1 - q) ** 3; R3.yaw = play ? y0 + q * 1.1 : y0 + (1 - (1 - q) ** 3) * 0.45; const p = r3Draw(); if (!p) { R3.prog = 1; R3.play = false; return; } if (play) r3Hud(q < 1 ? p : null); if (q < 1) R3.raf = requestAnimationFrame(step); else { R3.play = false; r3Btn(); } };
  R3.raf = requestAnimationFrame(step);
}
function r3Stop() { cancelAnimationFrame(R3.raf); R3.prog = 1; if (R3.play) { R3.play = false; r3Hud(null); r3Btn(); } }
const PLAYI = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.500v15l12-7.500z"/></svg>', STOPI = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>';
const r3Btn = () => { const b = $('view').querySelector('[data-r3play]'); if (b) b.innerHTML = R3.play ? STOPI + 'Detener' : PLAYI + 'Recorrer'; };
function r3Show(id) { if (peekHash || !ruCur()?.s3) return; if (R3.id !== id) { r3Stop(); R3.id = id; R3.yaw = ruCur().s3.yaw; if (!calm.matches) { R3.prog = 0.01; r3Run(false); } } r3Btn(); r3Draw(); }
let r3g = null;
document.addEventListener('pointerdown', e => { const el = e.target.closest?.('.r3c'); if (el) r3g = { x: e.clientX, y: R3.yaw }; });
document.addEventListener('pointermove', e => { if (!r3g || !(e.buttons || e.pointerType === 'touch')) return; if (!R3.play && R3.prog < 1) r3Stop(); if (R3.play) return; R3.yaw = r3g.y - (e.clientX - r3g.x) / 130; if (!r3g.f) { r3g.f = 1; requestAnimationFrame(() => { if (r3g) r3g.f = 0; r3Draw(); }); } });
['pointerup', 'pointercancel'].forEach(n => document.addEventListener(n, () => { r3g = null; }));
document.addEventListener('click', e => { if (e.target.closest?.('[data-r3play]')) { if (R3.play) { r3Stop(); r3Draw(); } else r3Run(true); } });
// Para contarlo: comparaciones que se sienten y marcas propias (solo con otra salida contra la cual medir)
function ruBrag(w, r) {
  const O = routed().filter(x => x.id !== w.id), best = f => O.length && f(w) > 0 && O.every(x => f(x) < f(w)), L = [];
  if (best(x => +x.km || 0)) L.push(['Tu salida más larga', `${fmtN(w.km)} km de una vez`]);
  if (best(x => HL.R[x.id].up || 0)) L.push(['Tu mayor subida', `${kc(r.up)} metros hacia arriba`]);
  if (best(x => HL.R[x.id].alt_max || 0)) L.push(['Lo más alto que has llegado', `${kc(r.alt_max)} metros sobre el mar`]);
  if (r.up >= 60) L.unshift([r.up >= 285 && r.up < 315 ? 'Subiste el Costanera Center completo' : `Subiste ${fmtN(r.up / 300)} ${r.up >= 300 && fmtN(r.up / 300) !== '1' ? 'veces' : 'de'} la Gran Torre Costanera`, `Mide 300 metros y tú subiste ${kc(r.up)}`]);
  return L.length ? `<div class="brg">${L.slice(0, 3).map(([a, b], i) => `<div${i ? '' : ' class="on"'}><b>${a}</b><small>${b}</small></div>`).join('')}</div>` : '';
}
// Nivel de esfuerzo de 1 a 10 (escala propia): minutos por el número de su zona (Edwards), con tope suave
const effLvl = Z => Math.max(1, Math.round(100 * (1 - Math.exp(-Z.reduce((a, s, i) => a + s / 60 * (i + 1), 0) / 300))) / 10);
// Tramos de la salida en el tiempo: subida hasta lo más alto, cumbre si se descansó ahí, y bajada. Un paseo casi plano queda en un solo tramo.
function legs(w, c) {
  const b = zoneBase(w.date), all0 = b && zoneCalc(c.Q.map(q => ({ t: q[0] * 1e3, v: q[1] })), b.lims); if (!all0) return null; const P = c.P, end = P[P.length - 1].t, L = P.filter(p => p.h !== null), Q = c.Q.map(q => ({ t: q[0], v: q[1] })); let cut = [['Todo el recorrido', 0, end]];
  if (L.length > 9 && Math.max(...L.map(p => p.h)) - L[0].h >= 40) {
    // Arriba: el rato seguido cerca de lo más alto. Una loma larga no se reparte entre la subida y la bajada
    const hi = Math.max(...L.map(p => p.h)), k = L.findIndex(p => p.h === hi), top = hi - Math.min(15, (hi - Math.min(...L.map(p => p.h))) * 0.12); let i = k, j = k; while (i > 0 && L[i - 1].h >= top) i--; while (j < L.length - 1 && L[j + 1].h >= top) j++;
    const A = L[i].t, B = L[j].t, m = L[j].d - L[i].d; cut = B - A > 420 ? [['Subida', 0, A], [m > 200 ? 'Arriba' : 'Cumbre', A, B], ['Bajada', B, end]] : [['Subida', 0, L[k].t], ['Bajada', L[k].t, end]]; cut = cut.filter(z => z[2] - z[1] > end * 0.03);
  }
  const S = cut.map(([n, a, z]) => { const q = Q.filter(p => p.t >= a && p.t < z).map(p => ({ t: p.t * 1e3, v: p.v })), Z = zoneCalc(q, b.lims) || [0, 0, 0, 0, 0]; return { n, a, z, q, Z, top: Z.indexOf(Math.max(...Z)), load: q.reduce((s, p) => s + Math.max(0.05, (p.v - b.rest) / (b.max - b.rest)), 0) }; }), all = S.reduce((s, o) => s + o.load, 0);
  S.forEach(o => { o.kcal = w.kcal && all ? w.kcal * o.load / all : 0; }); const hard = [...S].sort((p, q) => q.load / q.q.length - p.load / p.q.length)[0];
  // Pulso suavizado a un punto cada 2 píxeles
  return { S, b, end, lvl: effLvl(all0), hard, at: (n, r = end * 0.023) => Array.from({ length: n }, (_, i) => { const t = i / (n - 1) * end, V = Q.filter(p => Math.abs(p.t - t) <= Math.max(r, end / n)); return V.length ? V.reduce((s, p) => s + p.v, 0) / V.length : null; }).map((v, i, a) => v ?? a.find(y => y !== null)) };
}
const znOf = (v, l) => l.filter(x => v >= x).length, lvlW = v => v < 3 ? 'Esfuerzo suave' : v < 5 ? 'Esfuerzo moderado' : v < 7.5 ? 'Esfuerzo alto' : 'Esfuerzo muy alto';
const legHead = (w, g) => `<div class="lvl"><b>${fmtN(g.lvl)}</b><span>${lvlW(g.lvl)}<small>${w.kcal ? `de 10 · ${kc(w.kcal)} kcal` : 'de 10'}</small></span></div>`;
const legSay = g => { const o = g.hard; return g.S.length < 2 ? '' : `<p class="lsay">Lo más duro fue ${o.n === 'Arriba' ? 'el tramo de arriba' : `la ${o.n.toLowerCase()}`}: <b>${o.top ? `${zoneT(o.Z[o.top])} en zona ${ZN[o.top][0].toLowerCase()}` : `pulso promedio ${Math.round(o.q.reduce((a, p) => a + p.v, 0) / o.q.length)}`}</b>.</p>`; };
const legRows = g => `<div class="lrs">${g.S.map(o => `<div><span><b>${o.n}</b><small>${durT((o.z - o.a) / 60)}${o.kcal ? ` · ${kc(o.kcal)} kcal` : ''}</small></span><em style="color:${ZN[o.top][1]}">${ZN[o.top][0]}</em></div>`).join('')}</div>`;
// El cerro pintado: la silueta de la salida en el tiempo con el color de la zona de pulso en cada momento.
function effCard(w, r, c) {
  const g = c.hasH ? legs(w, c) : null; if (!g || g.S.length < 2) return zoneCard(w); // sin cerro que pintar, la curva de siempre
  const W = Math.min(620, innerWidth) - 70, n = Math.round(W / 2), V = g.at(n), X = t => t / g.end * W, l = g.b.lims, C = v => ZN[znOf(v, l)][1];
  const how = `<details class="ixhow"><summary>Cómo se calcula</summary><p>El color es tu pulso: suave hasta ${l[0] - 1}, moderado hasta ${l[1] - 1}, medio hasta ${l[2] - 1}, fuerte hasta ${l[3] - 1} y máximo desde ${l[3]}. Sale de tu pulso normal en reposo, ${g.b.rest}, y de un máximo de ${g.b.max}, que es 220 menos tu edad. Cada etapa lleva el nombre de la zona en la que más estuviste.</p><p>El nivel junta cuánto rato caminaste y en qué zona: cada minuto vale más mientras más alta es la zona. Es una escala de esta app, no una medida médica.</p>${w.kcal ? '<p>El total de calorías es del reloj. El reparto entre etapas es una estimación según el tiempo y tu pulso en cada una.</p>' : ''}</details>`;
  const H = 168, L = c.P.filter(p => p.h !== null), hs = L.map(p => p.h), lo = Math.min(...hs), hi = Math.max(...hs), Y = h => 30 + (hi - h) / Math.max(60, hi - lo) * (H - 62), pts = L.map(p => `${X(p.t).toFixed(1)},${Y(p.h).toFixed(1)}`).join(' '), pk = L[hs.indexOf(hi)];
  const st = V.map((v, i) => `<stop offset="${(i / (n - 1)).toFixed(4)}" stop-color="${C(v)}"/>`).join('');
  return `<h2>Tu esfuerzo</h2><div class="card">${legHead(w, g)}<svg class="lgx" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs><linearGradient id="lg1" gradientUnits="userSpaceOnUse" x1="0" x2="${W}" y1="0" y2="0">${st}</linearGradient><linearGradient id="lg2" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".85"/><stop offset="1" stop-color="#fff" stop-opacity=".28"/></linearGradient><mask id="lgm"><rect width="${W}" height="${H}" fill="url(#lg2)"/></mask></defs><polygon points="0,${H} ${pts} ${W},${H}" fill="url(#lg1)" mask="url(#lgm)"/><polyline points="${pts}" fill="none" stroke="url(#lg1)" stroke-width="3" stroke-linejoin="round"/><text x="${X(pk.t)}" y="${Y(hi) - 12}" text-anchor="middle">${kc(r.alt_max ?? hi)} m</text>${g.S.slice(1).map(s => `<line x1="${X(s.a)}" x2="${X(s.a)}" y1="${Y(hi) + 8}" y2="${H}"/>`).join('')}${g.S.filter(s => X(s.z - s.a) > 60).map(s => `<text class="in" x="${X((s.a + s.z) / 2)}" y="${H - 12}" text-anchor="middle">${s.n}</text>`).join('')}</svg><div class="lramp"><small>Suave</small><i style="background:linear-gradient(90deg,${ZN.map(z => z[1]).join(',')})"></i><small>Máximo</small></div>${legSay(g)}${legRows(g)}${how}</div>`;
}
function routePage(id) {
  tab('n-sal'); dock(); const w = HL?.W.find(x => x.id === id), r = HL?.R?.[id];
  if (!w || !r) { VIEW.html = `${back()}<h1>Tu salida</h1><p class="lead">${HL ? 'Esta salida no tiene ruta guardada.' : 'Cargando…'}</p>`; return; }
  const c0 = RU[id], key = r.updated_at + (w.pulse || '');
  if (c0?.key !== key && c0?.wait !== key) { RU[id] = { ...c0, wait: key, bad: false }; if (!peekHash) ruAt = null;
    api('GET', '/route/' + encodeURIComponent(id)).then(d => { RU[id] = { key, c: Object.assign(routeCalc(d.points, d.pulse, w.km), { date: w.date }) }; }).catch(() => { RU[id] = { ...c0, wait: key, bad: true }; setTimeout(() => { if (RU[id]?.bad) RU[id].wait = null; }, 5e3); }).finally(() => { if (parse()[0] === 'ruta' && !sw && !hold) rerender(); }); }
  const c = RU[id]?.c, W = Math.min(620, innerWidth) - 36, FW = Math.min(620, innerWidth), H = r3h(), st = (v, l) => v ? `<span><b>${v}</b><small>${l}</small></span>` : '';
  const kmE = w.km && r.up !== null ? w.km + r.up / 100 : 0, pace = w.km && r.moving ? r.moving / w.km : 0;
  const stats = `<div class="card rst">${st(r.moving && durT(Math.min(r.moving, w.minutes || r.moving)), 'en movimiento')}${st(r.down !== null && kc(r.down) + ' m', 'bajaste')}${st(r.alt_max !== null && kc(r.alt_max) + ' m', 'punto más alto')}${st(w.hr_avg && Math.round(w.hr_avg), 'pulso promedio')}${st(w.hr_max && Math.round(w.hr_max), 'pulso máximo')}${st(w.kcal && kc(w.kcal), 'kcal en movimiento')}${st(pace && `${Math.floor(Math.round(pace * 60) / 60)}:${pad(Math.round(pace * 60) % 60)}`, 'minutos por km')}${st(r.temp !== null && `${Math.round(r.temp)} °C`, r.humidity !== null ? `humedad ${Math.round(r.humidity)}%` : 'temperatura')}${st(r.effort && `${fmtN(r.effort)} de 10`, 'esfuerzo, según Apple')}</div>`;
  const big = `<div class="r3n">${st(r.up !== null && `↑ ${kc(r.up)} m`, 'subiste')}${st(w.km && fmtN(w.km) + ' km', 'distancia')}${st(w.minutes && durT(w.minutes), 'tiempo total')}</div>`;
  const hero = (x, y = '') => `<div class="r3" style="height:${H}px">${x}<div class="r3t"><h1>${esc(wName(w))}</h1><p>${esc(cap(fmtD(w.date, { weekday: 'long', day: 'numeric', month: 'long' })))}, ${esc(w.start.slice(11))}</p></div>${big}</div>${y}`;
  if (!c) { VIEW.html = `${hero(`<span class="r3w">${RU[id]?.bad ? 'No se pudo cargar la ruta. Revisa tu conexión.' : 'Cargando tu ruta…'}</span>`)}${stats}`; return; }
  const { L } = ruColor(c), { sube: S, plano: N, baja: B } = c.T, all = S.sec + N.sec + B.sec || 1, diff = S.hr && N.hr && S.sec > 180 && N.sec > 180 ? S.hr - N.hr : null, vel = S.sec > 600 && S.up > 30 ? roundTo(S.up / (S.sec / 3600), 10) : 0;
  const zb = zoneBase(w.date), hard = c.K.filter(k => k.hr && k.m > 500).sort((a, b) => b.hr - a.hr)[0], seg = (n, x) => x.sec ? `<div class="idxrow rtr"><span>${n}</span>${pctBar(x.sec / all, n === 'Subida' ? '#ff5a1f' : n === 'Bajada' ? '#3b82f6' : '#22c55e')}<small>${durT(x.sec / 60)}${x.hr ? ` · pulso ${x.hr}` : ''}</small></div>` : '';
  if (!c.ter && !peekHash) terLoad(id, c); const wait = c.ter !== 'no' && !c.ter?.H, T = c.ter?.H ? c.ter : null;
  VIEW.html = `${hero(wait ? '<span class="r3w">Levantando el cerro…</span>' : r3Html(c, FW, H), `<div class="r3k"><small>${T ? `Relieve aumentado ${fmtN(T.ex)} veces` : c.hasH ? 'Altura aumentada para que se note' : ''}</small>${T ? '<small class="mcred">Imagen © Esri, Maxar, Earthstar Geographics. Altura: Mapzen, SRTM</small>' : MAPCRED}</div><div class="r3b"><button data-r3play>${PLAYI}Recorrer</button><button data-bigmap>Ver mapa</button></div>`)}
  ${c.hasV ? `<div class="seg" role="group" aria-label="Color de la ruta"><button data-rumode="sube" aria-pressed="${ruMode === 'sube'}">Pendiente</button><button data-rumode="pulso" aria-pressed="${ruMode === 'pulso'}">${zoneBase(w.date) ? 'Zonas de pulso' : 'Pulso'}</button></div>` : ''}
  <div class="flgd mlg">${L.map(x => `<span><i style="background:${x[0]}"></i>${x[1]}</span>`).join('')}<span><i class="dot" style="background:#22c55e"></i>Inicio</span><span><i class="dot" style="background:#0b0d10"></i>Fin</span></div>
  ${ruBrag(w, r)}${stats}${effCard(w, r, c)}
  ${c.hasH || c.hasV ? `<div class="card pfc">${profile2(c, W - 34)}<p class="rread small" aria-live="polite">${ruRead(ruAt === null ? null : c.P[ruAt])}</p></div>` : ''}
  ${c.hasH && r.up >= 20 ? `<h2>Lo que te costó la subida</h2><div class="card">${kmE ? `<b class="ct">Fue como caminar ${fmtN(kmE)} km en plano</b><p class="small" style="margin:4px 0 12px">Tus ${fmtN(w.km)} km, más 1 km por cada 100 metros que subiste. Es la regla que se usa en montaña.</p>` : ''}
    ${seg('Subida', S)}${seg('Plano', N)}${seg('Bajada', B)}
    ${diff > 0 ? `<p style="margin:12px 0 0">Subiendo, tu pulso fue <b>${diff} latidos más alto</b> que en plano.</p>` : ''}${vel ? `<p style="margin:8px 0 0">Subes a <b>${kc(vel)} metros de altura por hora</b>. Si ese número crece con las salidas y tu pulso no, estás en mejor forma.</p>` : ''}
    ${r.alt_max >= 2500 ? '<p class="small" style="margin:10px 0 0">Pasaste los 2.500 metros. Ahí hay menos oxígeno y es normal que el pulso suba más con el mismo ritmo, así que no la compares con una salida más baja.</p>' : ''}</div>` : ''}
  ${c.K.length > 1 ? fold('kms', 'Kilómetro a kilómetro', hard ? `El más exigente: el ${hard.n}, con pulso ${hard.hr}` : 'Tiempo, altura y pulso') + `<div class="kmt"><small>Km</small><small>Tiempo</small><small>Altura</small><small>Pulso</small>${c.K.map(k => `<b>${k.m < 950 && k === c.K[c.K.length - 1] ? fmtN((k.n * 1000 - 1000 + k.m) / 1000) : k.n}</b><span>${Math.floor(Math.round(k.sec) / 60)}:${pad(Math.round(k.sec) % 60)}</span><span>${c.hasH ? `${k.up > 0.5 ? '+' : ''}${nfmt(Math.round(k.up))} m` : '–'}</span><span>${k.hr ? `${k.hr}${zb ? `, z${zb.lims.filter(l => k.hr >= l).length + 1}` : ''}` : '–'}</span>`).join('')}</div></div></details>` : ''}`;
  r3Show(id);
}
// Mapa a pantalla completa: se arrastra con un dedo y se acerca con dos, o con los botones
let BM = null;
function bigMap(c) {
  closeMap(); const el = document.createElement('div'); el.id = 'bigmap'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Mapa de la salida');
  el.innerHTML = `<div class="bmv"><div class="bmt"></div><div class="bml"></div></div><button class="ghostbtn bmx" data-bm="x">Cerrar</button><div class="bmz"><button class="ghostbtn" data-bm="1" aria-label="Acercar">${I.plus}</button><button class="ghostbtn" data-bm="-1" aria-label="Alejar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M5 12h14"/></svg></button></div>${MAPCRED}`;
  document.body.appendChild(el); BM = { el, c, v: mapFit(c.P, innerWidth, innerHeight, 60), T: new Map(), F: new Map(), box: el.querySelector('.bmv') }; bmDraw(); el.querySelector('.bmx').focus();
  el.addEventListener('pointerdown', e => { if (!BM || e.target.closest('button')) return; el.setPointerCapture(e.pointerId); BM.F.set(e.pointerId, [e.clientX, e.clientY]); BM.g = null; });
  el.addEventListener('pointermove', e => { if (!BM?.F.has(e.pointerId)) return; const old = BM.F.get(e.pointerId); BM.F.set(e.pointerId, [e.clientX, e.clientY]); const F = [...BM.F.values()];
    if (F.length === 1) { BM.v.x -= e.clientX - old[0]; BM.v.y -= e.clientY - old[1]; bmSoon(); return; }
    const d = Math.hypot(F[0][0] - F[1][0], F[0][1] - F[1][1]), mx = (F[0][0] + F[1][0]) / 2, my = (F[0][1] + F[1][1]) / 2; BM.g ||= { d, mx, my }; BM.g.s = d / BM.g.d; BM.box.style.transformOrigin = `${BM.g.mx}px ${BM.g.my}px`; BM.box.style.transform = `scale(${BM.g.s})`; });
  const up = e => { if (!BM?.F.delete(e.pointerId) || !BM.g) return; const g = BM.g; BM.g = null; BM.box.style.transform = ''; bmZoom(Math.round(Math.log2(g.s || 1)), g.mx, g.my); };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  el.addEventListener('click', e => { const b = e.target.closest('[data-bm]'); if (!b) return; e.stopPropagation(); b.dataset.bm === 'x' ? closeMap() : bmZoom(+b.dataset.bm, innerWidth / 2, innerHeight / 2); });
}
function closeMap() { if (BM) { BM.el.remove(); BM = null; } }
function bmZoom(n, x, y) { if (!BM) return; const v = BM.v, z = Math.max(3, Math.min(17, v.z + n)), k = 2 ** (z - v.z), ox = x - innerWidth / 2, oy = y - innerHeight / 2; BM.v = { z, x: (v.x + ox) * k - ox, y: (v.y + oy) * k - oy }; bmDraw(); }
let bmT = 0; const bmSoon = () => { if (!bmT) bmT = requestAnimationFrame(() => { bmT = 0; bmDraw(); }); };
function bmDraw() {
  if (!BM) return; const w = innerWidth, h = innerHeight, L = mapTiles(BM.v, w, h), on = new Set(), box = BM.box.querySelector('.bmt');
  L.forEach(t => { const id = t.k + '@' + Math.round((t.l + BM.v.x) / 256 / 2 ** BM.v.z); on.add(id); let i = BM.T.get(id); if (!i) { i = new Image(256, 256); i.alt = ''; i.draggable = false; i.src = `/mapa/${t.k}.png`; BM.T.set(id, i); box.appendChild(i); } i.style.left = t.l + 'px'; i.style.top = t.t + 'px'; });
  BM.T.forEach((i, k) => { if (!on.has(k)) { i.remove(); BM.T.delete(k); } }); BM.box.querySelector('.bml').innerHTML = mapLine(BM.c, BM.v, w, h);
}
addEventListener('resize', bmSoon); addEventListener('hashchange', closeMap); document.addEventListener('keydown', e => { if (e.key === 'Escape') closeMap(); });
document.addEventListener('click', e => { const m = e.target.closest?.('[data-rumode]'); if (m) { ruMode = m.dataset.rumode; rerender(); } else if (e.target.closest?.('[data-bigmap]') && Date.now() >= noClickUntil) { const c = ruCur(); if (c) bigMap(c); } });

/* ---------- corregir una comida ya anotada ---------- */
// Cambia momento, día, nombre, cantidad y calorías. El id lleva el día y el momento, así que moverla es anotarla con el id nuevo y borrar el viejo.
let fed = null;
const fedAmt = f => {
  const m = String(f.qty || '').match(/^(\d+(?:[.,]\d+)?) ?(g|ml)$/), pre = `${fmtN(f.portions || 1)} × `, x = MENU.find(y => y.id === f.menu_id), n = +f.portions || 1;
  // Lo elegido en Mi lista se cuenta en porciones, para que el − y + de la lista sigan calzando
  if (m && !(x && f.id === logId(f.date, f.meal, x.id))) return { amt: +m[1].replace(',', '.'), unit: m[2] };
  const one = String(f.qty || '').startsWith(pre) ? f.qty.slice(pre.length) : n === 1 ? f.qty : x?.qty;
  return one == null ? { amt: 0, unit: '' } : { amt: n, unit: 'porciones', one };
};
const fedNew = f => { const a = fedAmt(f); return { id: f.id, f, meal: f.meal, d: f.date, name: f.name, all: false, ...a, base: { ...f, amt: a.amt }, val: { kcal: f.kcal, protein: f.protein, carbs: f.carbs, fat: f.fat } }; };
const fedOk = () => fed.name.trim() && fed.val.kcal >= 0 && (!fed.unit || fed.amt > 0) && fed.d <= today;
const fedMates = () => FOOD.filter(f => f.date === fed.f.date && f.meal === fed.f.meal && f.id !== fed.id);
function fedDock() { dock(`<button class="primary" id="fedsave"${fedOk() ? '' : ' disabled'}>Guardar cambios</button>`); }
function editFood(f) {
  tab('n-com'); if (fed?.id !== f.id) fed = fedNew(f); const E = fed, moved = E.meal !== f.meal || E.d !== f.date, n = fedMates().length; fedDock();
  VIEW.html = `${back()}<h1>Corregir comida</h1><p class="lead">Estaba en ${MEALS[f.meal].toLowerCase()}, ${f.date === today ? 'hoy' : esc(fmtD(f.date))}</p>
  <div class="seg meals" role="group" aria-label="Momento del día">${Object.entries(MEALS).map(([k, l]) => `<button data-fmeal="${k}" aria-pressed="${E.meal === k}">${l}</button>`).join('')}</div>
  <div id="fedall">${moved && n ? `<div class="card fedall"><b class="ct">¿Qué cambio de lugar?</b><div class="opts"><button data-fedall="" aria-pressed="${!E.all}">Solo este alimento</button><button data-fedall="1" aria-pressed="${E.all}">Los ${n + 1} de ${MEALS[f.meal].toLowerCase()}</button></div></div>` : ''}</div>
  <div class="card fedc"><label><span>Alimento</span><input data-fed="name" value="${esc(f.name)}" maxlength="120"></label>
    ${E.unit ? `<label><span>Cantidad<small>${E.one ? esc('1 porción: ' + E.one.replace(/^1 porción, /, '')) : ''}</small></span><input data-fed="amt" inputmode="decimal" value="${dc(E.base.amt)}"><i>${E.unit === 'porciones' ? 'porc.' : E.unit}</i></label>` : ''}
    <label><span>Calorías<small id="fedp">${fedProt()}</small></span><input data-fed="kcal" inputmode="decimal" value="${Math.round(f.kcal)}"><i>kcal</i></label>
    <label><span>Día</span><input type="date" data-fed="d" value="${f.date}" max="${today}"></label></div>
  ${E.unit ? '<p class="small" style="margin:10px 0 0">Si cambias la cantidad, las calorías se recalculan solas.</p>' : ''}
  <button class="ghostbtn" data-fdel="${esc(f.id)}" style="width:100%;margin-top:14px">${I.trash} Quitar esta comida</button>`;
}
const fedProt = () => fed.val.protein != null ? `${Math.round(fed.val.protein)} g de proteína` : '';
function fedEdit(t) {
  const E = fed, k = t.dataset.fed, b = E.base; if (!E) return;
  if (k === 'name') E.name = t.value;
  else if (k === 'd') { if (/^\d{4}-\d{2}-\d{2}$/.test(t.value)) { E.d = t.value; rerender(); } return; }
  else {
    const v = t.value.trim() === '' ? NaN : +t.value.replace(',', '.');
    if (k === 'amt') { E.amt = v; if (v > 0) { const q = v / b.amt; Object.keys(E.val).forEach(m => { E.val[m] = b[m] == null ? null : m === 'kcal' ? Math.round(b[m] * q) : Math.round(b[m] * q * 10) / 10; }); const i = document.querySelector('[data-fed=kcal]'); if (i) i.value = E.val.kcal; $('fedp').textContent = fedProt(); } }
    else { E.val.kcal = v; if (v >= 0 && (!E.unit || E.amt > 0)) b.kcal = E.unit ? v * b.amt / E.amt : v; }
  }
  fedDock();
}
function moveFood(f, d, meal, ch = {}) {
  let id = f.id; const pre = `${f.date}_${f.meal}_`;
  if (d !== f.date || meal !== f.meal) { id = logId(d, meal, (f.id.startsWith(pre) ? f.id.slice(pre.length) : f.id).slice(0, 50)); if (FOOD.some(x => x.id === id)) id += '-' + Date.now().toString(36); }
  const row = { id, date: d, meal, name: f.name, qty: f.qty, kcal: f.kcal, protein: f.protein, carbs: f.carbs, fat: f.fat, menu_id: f.menu_id, portions: f.portions || 1, ...ch };
  // Primero se anota la nueva y después se borra la vieja: si se corta la señal, nunca se pierde
  FOOD = FOOD.filter(x => x.id !== f.id); FOOD.push(row); enqueue('food:' + id, 'PUT', '/food/' + id, row);
  if (id !== f.id) enqueue('food:' + f.id, 'DELETE', '/food/' + f.id);
}
function fedSave() {
  const E = fed; if (!E || !fedOk()) return; foodSeq++; const f = E.f, moved = E.d !== f.date || E.meal !== f.meal, mates = moved && E.all ? fedMates() : [], ch = { name: E.name.trim(), ...E.val };
  if (E.unit && E.amt !== fedAmt(f).amt) { if (E.one != null) { ch.portions = E.amt; ch.qty = E.amt === 1 ? E.one : `${fmtN(E.amt)} × ${E.one || 'porción'}`; } else ch.qty = `${fmtN(E.amt)} ${E.unit}`; }
  moveFood(f, E.d, E.meal, ch); mates.forEach(x => moveFood(x, E.d, E.meal));
  cacheState(); hOpen[`comida-${E.d}-${E.meal}`] = true; fed = null; toast(moved ? `Quedó en ${MEALS[E.meal].toLowerCase()}` : 'Comida corregida'); go(foodUrl(E.d));
}

/* ---------- agregar comidas desde la lista del usuario ---------- */
// La lista (MENU) la llena Claude con lo que el usuario cuenta en el chat. Aquí se elige y queda anotado en el día y momento elegidos.
const CATS = ['Platos', 'Carnes, pescados y huevos', 'Panes y cereales', 'Lácteos', 'Frutas y verduras', 'Dulces y snacks', 'Bebidas', 'Otros'];
const mealNow = () => { const h = new Date().getHours(); return isNight() ? 'cena' : h < 11 ? 'desayuno' : h < 16 ? 'almuerzo' : h < 20 ? 'once' : 'cena'; };
let add = { meal: '', q: '', cat: '' };
const logId = (d, meal, id) => `${d}_${meal}_${id}`;
function setPortions(d, meal, x, n) {
  foodSeq++; const id = logId(d, meal, x.id), k = v => v == null ? null : Math.round(v * n * 10) / 10; FOOD = FOOD.filter(f => f.id !== id);
  if (n > 0) { const f = { id, date: d, meal, name: x.name, qty: n === 1 ? x.qty : `${fmtN(n)} × ${x.qty || 'porción'}`, kcal: k(x.kcal), protein: k(x.protein), carbs: k(x.carbs), fat: k(x.fat), menu_id: x.id, portions: n }; FOOD.push(f); enqueue('food:' + id, 'PUT', '/food/' + id, f); }
  else enqueue('food:' + id, 'DELETE', '/food/' + id);
  cacheState();
}
// El botón suma solo lo elegido en esta pantalla para el momento marcado, no el total del día
function addDock(d, on) { const t = foodSum(foodOn(d).filter(f => f.meal === add.meal && on(f))).kcal; dock(`<button class="primary" data-go="${foodUrl(d)}">Listo${t ? ` · ${kc(t)} kcal` : ''}</button>`); }
const inList = d => f => f.id === logId(d, add.meal, f.menu_id);
const inQuick = d => f => f.id.startsWith(quickId(d, add.meal, ''));
function listHtml() {
  const cats = CATS.filter(c => MENU.some(x => x.cat === c)); if (!cats.includes(add.cat)) add.cat = '';
  return MENU.length ? `<div class="search"><input id="fq" type="search" placeholder="Buscar en tus comidas" value="${esc(add.q)}" autocomplete="off" aria-label="Buscar en tus comidas">
    ${cats.length > 1 ? `<div class="seg" role="group" aria-label="Categoría"><button data-fcat="" aria-pressed="${!add.cat}">Todas</button>${cats.map(c => `<button data-fcat="${esc(c)}" aria-pressed="${add.cat === c}">${esc(c)}</button>`).join('')}</div>` : ''}</div><div id="flist"></div>`
    : '<div class="card small" style="margin-top:14px">Tu lista está vacía. Cuéntame en el chat lo que comes y lo voy guardando aquí por categoría, con sus calorías, para que después solo lo elijas.</div>';
}
function addFood(d) {
  tab('n-com'); add.meal ||= mealNow(); addDock(d, inList(d));
  VIEW.html = `${back()}<h1>Agregar comida</h1><p class="lead">${d === today ? 'Hoy' : esc(cap(fmtD(d)))}</p>
  ${nightPick('comer', d)}<div class="seg meals" role="group" aria-label="Momento del día">${Object.entries(MEALS).map(([k, l]) => `<button data-fmeal="${k}" aria-pressed="${add.meal === k}">${l}</button>`).join('')}</div>
  ${listHtml()}`;
  if (MENU.length) foodList(d);
}
function foodList(d) {
  const uses = {}; FOOD.forEach(f => { if (f.menu_id) uses[f.menu_id] = (uses[f.menu_id] || 0) + 1; });
  const q = norm(add.q).split(/\s+/).filter(Boolean), L = MENU.filter(x => (!add.cat || x.cat === add.cat) && q.every(w => norm(x.name).includes(w))).sort((a, b) => (uses[b.id] || 0) - (uses[a.id] || 0) || a.name.localeCompare(b.name, 'es'));
  $('flist').innerHTML = CATS.map(c => { const X = L.filter(x => x.cat === c); return X.length ? `<h2>${esc(c)}</h2><div class="card fpick">${X.map(x => { const n = +FOOD.find(f => f.id === logId(d, add.meal, x.id))?.portions || 0;
    return `<div class="frow"><span><b>${esc(x.name)}</b><small>${esc([x.qty, kc(x.kcal) + ' kcal'].filter(Boolean).join(' · '))}</small></span><span class="fst">${n ? `<button data-fn="${esc(x.id)}" data-n="${n > 1 ? n - 0.5 : n === 1 ? 0.5 : 0}" aria-label="Menos ${esc(x.name)}">−</button><b>${fmtN(n)}</b>` : ''}<button class="p" data-fn="${esc(x.id)}" data-n="${n ? n + 0.5 : 1}" aria-label="${n ? 'Más' : 'Agregar'} ${esc(x.name)}">+</button></span></div>`; }).join('')}</div>` : ''; }).join('') || '<div class="card small" style="margin-top:12px">No está en tu lista. Cuéntamela en el chat y la agrego.</div>';
}

/* ---------- registro rápido, sin foto ---------- */
// Comidas estándar por tamaño, para anotar en dos toques aunque no sea exacto. Cada una: id, nombre, qué incluye,
// [kcal, proteína, carbohidratos, grasas] del tamaño del medio, y sus tres tamaños como [nombre, veces el del medio].
const SZ_A = [['Chica', 0.65], ['Mediana', 1], ['Grande', 1.4]], SZ_O = [['Chico', 0.65], ['Mediano', 1], ['Grande', 1.4]], SZ_N = [['1', 1], ['2', 2], ['3', 3]];
const QUICK = [
  ['Platos', [
    ['ensalada', 'Ensalada de verduras', 'Con un poco de aceite', [110, 2, 8, 8], SZ_A],
    ['ensalada-proteina', 'Ensalada con proteína', 'Con pollo, atún o huevo', [350, 28, 14, 20], SZ_A],
    ['carne-ensalada', 'Carne con ensalada', 'O pollo o pescado', [400, 40, 10, 22], SZ_O],
    ['carne-acompanamiento', 'Carne con acompañamiento', 'O pollo o pescado, con arroz, papas o puré', [600, 40, 55, 24], SZ_O],
    ['pasta', 'Pasta con salsa', '', [545, 20, 80, 16], SZ_O],
    ['legumbres', 'Legumbres', 'Porotos, lentejas o garbanzos', [380, 20, 58, 7.5], SZ_O],
    ['guiso', 'Cazuela o guiso', '', [400, 28, 42, 13], SZ_O],
    ['sopa', 'Sopa o crema', '', [180, 6, 24, 6], SZ_A],
    ['acompanamiento', 'Arroz, papas o puré', 'Solo el acompañamiento', [230, 4.5, 45, 3.5], SZ_A],
  ]],
  ['Al paso', [
    ['sandwich', 'Sándwich', 'Con carne, pollo o jamón y queso', [445, 22, 42, 21], SZ_O],
    ['completo', 'Completo', '', [475, 14, 42, 28], SZ_O],
    ['hamburguesa', 'Hamburguesa', 'Sin las papas', [560, 28, 42, 31], SZ_A],
    ['papas-fritas', 'Papas fritas', '', [380, 4.5, 48, 19], SZ_A],
    ['pizza', 'Pizza', 'Trozos', [265, 11, 32, 10], SZ_N],
    ['empanada', 'Empanada de horno', '', [450, 17, 48, 21], SZ_A],
    ['sushi', 'Sushi', 'Rolls', [375, 12, 55, 12], [['Medio', 0.5], ['1', 1], ['2', 2]]],
  ]],
  ['Desayuno y once', [
    ['pan', 'Pan con algo', 'Palta, queso o jamón', [300, 10, 38, 12], [['Medio', 0.5], ['1', 1], ['2', 2]]],
    ['huevos', 'Huevos', 'Unidades', [85, 6.3, 0.6, 6.4], SZ_N],
    ['cereal', 'Avena o cereal con leche', '', [300, 11, 48, 7], SZ_O],
    ['yogur', 'Yogur', '', [130, 6, 18, 4], SZ_O],
    ['fruta', 'Fruta', 'Unidades', [80, 0.8, 20, 0.3], SZ_N],
  ]],
  ['Dulces y picoteo', [
    ['postre', 'Postre o torta', '', [300, 4, 42, 13], SZ_O],
    ['helado', 'Helado', '', [200, 3.5, 24, 10], SZ_O],
    ['galletas', 'Galletas o chocolate', '', [200, 2.5, 25, 10], [['Poco', 0.5], ['Normal', 1], ['Harto', 2]]],
    ['frutos-secos', 'Frutos secos', 'Puñados', [180, 5.5, 6, 15.5], SZ_N],
    ['picoteo', 'Papas u otro snack salado', '', [200, 2.5, 20, 12.5], [['Poco', 0.5], ['Normal', 1], ['Harto', 2]]],
  ]],
  ['Bebidas', [
    ['bebida', 'Bebida o jugo con azúcar', '', [145, 0, 36, 0], [['Vaso', 0.6], ['Lata', 1], ['Medio litro', 1.45]]],
    ['cafe-leche', 'Café con leche', '', [100, 6, 9, 4], SZ_O],
    ['cerveza', 'Cerveza', 'Latas', [140, 1.5, 11, 0], SZ_N],
    ['vino', 'Vino', 'Copas', [125, 0.1, 4, 0], SZ_N],
    ['trago', 'Pisco sour u otro trago', 'Vasos', [200, 0.2, 18, 0], SZ_N],
  ]],
];
const quickId = (d, meal, k) => logId(d, meal, 'rapido-' + k), quickKcal = (x, n) => Math.round(x[3][0] * n / 5) * 5, UNO = { Trozos: 'trozo', Rolls: 'roll', Unidades: 'unidad', Puñados: 'puñado', Latas: 'lata', Copas: 'copa', Vasos: 'vaso' };
const quickQty = (x, i) => { const l = x[4][i][0], u = UNO[x[2]]; return `${l}${u ? ' ' + (+l > 1 ? x[2].toLowerCase() : u) : ''}, aprox.`; };
// Tocar un tamaño lo anota; tocar otro lo cambia y tocar el mismo lo quita
function quickSet(d, meal, k, i) {
  const x = QUICK.flatMap(g => g[1]).find(y => y[0] === k), id = quickId(d, meal, k), old = FOOD.find(f => f.id === id), n = x[4][i][1], g = v => Math.round(v * n * 10) / 10; foodSeq++; FOOD = FOOD.filter(f => f.id !== id);
  if (old?.qty === quickQty(x, i)) enqueue('food:' + id, 'DELETE', '/food/' + id);
  else { const f = { id, date: d, meal, name: x[1], qty: quickQty(x, i), kcal: quickKcal(x, n), protein: g(x[3][1]), carbs: g(x[3][2]), fat: g(x[3][3]), menu_id: null, portions: 1 }; FOOD.push(f); enqueue('food:' + id, 'PUT', '/food/' + id, f); }
  cacheState();
}
const quickHtml = d => `${QUICK.map(([t, L]) => `<h2>${t}</h2><div class="card qk">${L.map(x => { const q = FOOD.find(f => f.id === quickId(d, add.meal, x[0]))?.qty;
    return `<div class="qkr"><b>${x[1]}</b>${x[2] ? `<small>${x[2]}</small>` : ''}<div role="group" aria-label="${x[1]}">${x[4].map(([l, n], i) => `<button data-qk="${x[0]}" data-s="${i}" aria-pressed="${q === quickQty(x, i)}">${l}<small>${kc(quickKcal(x, n))} kcal</small></button>`).join('')}</div></div>`; }).join('')}</div>`).join('')}
  <p class="small" style="margin:12px 0 0">Toca un tamaño para anotarlo y vuelve a tocarlo para quitarlo. Son valores típicos, no exactos: si tienes tiempo, la foto es más precisa.</p>`;
function quickPage(d) {
  tab('n-com'); add.meal ||= mealNow(); addDock(d, inQuick(d));
  VIEW.html = `${back(foodUrl(d), 'Comidas')}<h1>Registro rápido</h1><p class="lead">${d === today ? 'Hoy' : esc(cap(fmtD(d)))} · calorías aproximadas</p>
  ${nightPick('rapido', d)}<div class="seg meals" role="group" aria-label="Momento del día">${Object.entries(MEALS).map(([k, l]) => `<button data-fmeal="${k}" aria-pressed="${add.meal === k}">${l}</button>`).join('')}</div>
  ${quickHtml(d)}`;
}

/* ---------- comida por foto o audio ---------- */
// Claude estima la comida con fotos, con lo que el usuario cuenta (audio pasado a texto, o escrito) o con las dos cosas (src/plate.js), y el usuario lo corrige.
// Se anota solo al tocar Guardar. Ni las fotos ni los audios se guardan.
// A un alimento con duda (sure: false) no se le suma nada: la app solo lo avisa.
let AI = false, plate = null; const PICS = 4;
const plateNew = () => ({ meal: mealNow(), hint: '', imgs: [], foods: null, note: '', busy: false, err: '', keep: true, ask: [], learn: [], off: new Set(), said: [], wait: false, audio: '', chat: [], talk: false, stale: false, usd: 0 }); // chat: conversación { me, t, foods }; talk: esperando respuesta; stale: cambiaron las fotos después de calcular; ask: preguntas de Claude con la respuesta (a); learn: datos que Claude propone recordar; off: los que el usuario desmarcó; said: todo lo que el usuario ya contó; audio: grabación que falta pasar a texto
// Todo para anotar una comida en una sola pantalla: además de foto, texto y audio, la lista y el registro rápido. Lo que se toca ahí queda anotado al tiro
let porLista = localStorage.getItem('mg-anota') !== 'rapido';
const eligeHtml = d => `<section class="c-el"><h2>O elígela aquí</h2><div class="seg" role="group" aria-label="De dónde elegir"><button data-anota="lista" aria-pressed="${porLista}">Mi lista</button><button data-anota="rapido" aria-pressed="${!porLista}">Registro rápido</button></div>${porLista ? listHtml() : quickHtml(d)}</section>`;
// Con algo escrito sin calcular no sale Listo, para que no se pierda
function eligeDock(d) { const t = foodSum(foodOn(d).filter(f => f.meal === add.meal && (inList(d)(f) || inQuick(d)(f)))).kcal; if (t && !plate?.hint.trim()) addDock(d, f => inList(d)(f) || inQuick(d)(f)); else dock(); }
function platePage(d) {
  tab('n-com'); plate ||= plateNew(); plate.d = d; const P = plate, F = P.foods, n = P.imgs.length; add.meal = P.meal;
  const head = `${back(foodUrl(d), 'Comidas')}<h1>¿Qué comiste?</h1><p class="lead">${d === today ? 'Hoy' : esc(cap(fmtD(d)))}</p>`;
  const meals = `${nightPick('foto', d)}<div class="seg meals" role="group" aria-label="Momento del día">${Object.entries(MEALS).map(([k, l]) => `<button data-fmeal="${k}" aria-pressed="${P.meal === k}">${l}</button>`).join('')}</div>`;
  if (DEMO || !AI) { eligeDock(d); VIEW.html = `${head}${meals}<div class="card small">${DEMO ? 'La foto y el audio no están disponibles en la demo.' : 'Falta conectar tu clave de Claude. Cuando la guardes en Cloudflare, cierra y abre la app.'}</div>${eligeHtml(d)}`; if ($('flist')) foodList(d); return; }
  const pics = x => n ? `<div class="plpics${n === 1 ? ' one' : ''}">${P.imgs.map((s, i) => `<div><img src="${s}" alt="Foto ${i + 1} de tu comida">${x ? `<button data-plx="${i}" aria-label="Quitar foto ${i + 1}">${I.trash}</button>` : ''}</div>`).join('')}</div>` : '';
  const pick = n < PICS ? `<div class="plre"><label class="${n || F ? 'ghostbtn' : 'primary'} phup" style="box-shadow:none">${I.cam} ${n ? 'Agregar otra foto' : 'Sacar o elegir fotos'}<input type="file" accept="image/*" multiple class="phin" data-ch="plate"></label></div>` : '';
  const err = P.err ? `<p class="plerr" role="alert">${esc(P.err)}</p>` : '';
  if (P.busy) { dock(); VIEW.html = `${head}${pics()}<div class="card plwait" role="status"><i></i><span><b>${n ? 'Mirando tu plato' : 'Calculando tu comida'}</b><small>Puede tardar cerca de medio minuto. No cierres la app.</small></span></div>`; return; }
  if (!F) {
    if (n) dock(); else eligeDock(d);
    VIEW.html = `${head}${meals}${pics(true)}${pick}${n ? '' : '<p class="f-cn c-ti">Que se vea el plato completo, con un cubierto al lado para calcular el tamaño.</p>'}${voiceCard(P, n ? '¿Algo que no se vea? (opcional)' : 'O cuéntame qué comiste', n ? 'Ej.: es un plato chico, frito en aceite, me comí la mitad' : 'Ej.: un plato de porotos con carne y media palta')}${err}
    <button class="primary${n ? '' : ' c-ca'}" id="plgo" style="width:100%;margin-top:14px;box-shadow:none"${plateReady(P) ? '' : ' disabled'}>Calcular calorías</button>
    ${n ? '' : eligeHtml(d)}`; if ($('flist')) foodList(d); return;
  }
  plateDock();
  VIEW.html = `${head}${meals}
  ${askCard(P)}
  ${F.length ? `<h2>Revisa y corrige</h2><div class="card plfoods">${F.map((f, i) => `<div class="plf"><div class="plr"><input data-pl="name" data-i="${i}" value="${esc(f.name)}" maxlength="80" aria-label="Alimento"><button class="fdel" data-pldel="${i}" aria-label="Quitar ${esc(f.name)}">${I.trash}</button></div>
    <div class="plr"><label><input data-pl="grams" data-i="${i}" inputmode="decimal" value="${dc(f.grams)}"><span>${f.cat === 'Bebidas' ? 'ml' : 'g'}</span></label><label><input data-pl="kcal" data-i="${i}" inputmode="decimal" value="${dc(f.kcal)}"><span>kcal</span></label><small id="plp${i}">${Math.round(f.protein)} g prot.</small></div>${f.doubt ? `<small class="plq" id="plq${i}">No estoy seguro de este. Revísalo o cuéntame más abajo</small>` : ''}</div>`).join('')}</div>
  <p class="small" style="margin:10px 0 0">Si cambias los gramos, las calorías se recalculan solas.${P.note ? ' ' + esc(P.note) : ''}</p>
  <label class="plk"><input type="checkbox" id="plkeep"${P.keep ? ' checked' : ''} data-ch="plkeep"><span>Guardar lo nuevo en mi lista, para elegirlo otra vez</span></label>` : '<div class="card small" style="margin-top:14px">No encontré comida. Prueba con otra foto o cuéntame qué es.</div>'}
  <div id="plmem">${memCard(P)}</div>
  ${chatCard(P, err)}
  ${pics(true)}${pick}${P.stale ? `<button class="primary dim" id="plgo" style="width:100%;margin-top:10px;box-shadow:none"${plateReady(P) ? '' : ' disabled'}>Volver a calcular con ${n === 1 ? 'esta foto' : n ? 'estas fotos' : 'lo que conté'}</button>` : ''}<button class="ghostbtn" data-go="#/foto/${d}" style="width:100%;margin-top:10px">Empezar de nuevo</button>
  <p class="small" style="margin:12px 0 0">Es una estimación. Esta comida lleva cerca de US$${nfmt(P.usd, { minimumFractionDigits: 2, maximumFractionDigits: 3 })} de tu cuenta de Claude, con las preguntas incluidas.</p>`;
}
// Lo que queda para la próxima vez: datos que el usuario contó y sus correcciones a mano, nunca una estimación de Claude. Se guarda con la comida
const slugOf = (s, n = 32) => norm(s).replace(/[^a-z0-9]+/g, '-').slice(0, n).replace(/^-|-$/g, '') || 'comida';
function memList(P) {
  const far = (a, b) => b > 0 && Math.abs(a / b - 1) > .08, fix = (P.foods || []).filter(f => plateOk(f) && f.hand && f.orig).flatMap(f => { const n = f.name.trim(), o = f.orig, u = f.cat === 'Bebidas' ? 'ml' : 'g';
    return [far(f.grams, o.grams) && { id: 'porcion-' + slugOf(n), text: `Tu porción de ${n}: ${fmtN(f.grams)} ${u}` }, far(f.kcal / f.grams, o.kcal / o.grams) && { id: 'kcal-' + slugOf(n), text: `${n}: ${kc(f.kcal / f.grams * 100)} kcal por 100 ${u}` }].filter(Boolean); });
  return [...P.learn, ...fix.filter((x, i) => fix.findIndex(y => y.id === x.id) === i)];
}
function memCard(P) {
  const L = memList(P); if (!L.length) return '';
  return `<div class="card plmem"><b class="ct">Para la próxima vez</b><p class="small">Al guardar, voy a recordar esto. Desmarca lo que fue solo por hoy.</p>${L.map(x => `<label class="plk"><input type="checkbox" data-id="${esc(x.id)}"${P.off.has(x.id) ? '' : ' checked'} data-ch="plmem"><span>${esc(x.text)}</span></label>`).join('')}</div>`;
}
window.__plmem = inp => { plate.off[inp.checked ? 'delete' : 'add'](inp.dataset.id); };
const factId = t => { const b = `dato-${slugOf(t, 40)}`; let id = b, n = 2; while (FACTS.some(x => x.id === id && norm(x.text) !== norm(t))) id = `${b}-${n++}`; return id; };
const learned = (P, L, all) => { const old = all ? [] : P.learn; P.learn = [...old, ...(L || []).filter(x => !old.some(y => norm(y.text) === norm(x.text))).map(x => ({ id: x.replaces || factId(x.text), text: x.text }))].filter((x, i, A) => A.findLastIndex(y => y.id === x.id) === i); };
function setFact(id, text) { foodSeq++; FACTS = FACTS.filter(x => x.id !== id); if (text) { FACTS.unshift({ id, text }); enqueue('fact:' + id, 'PUT', '/fact/' + id, { text }); } else enqueue('fact:' + id, 'DELETE', '/fact/' + id); cacheState(); }
let factNew = '';
function factPage() {
  tab('n-com'); dock();
  VIEW.html = `${back('#/comidas', 'Comidas')}<h1>Lo que Claude recuerda</h1><p class="lead">Datos tuyos que usa cada vez que calcula una comida</p>
  ${FACTS.length ? `<div class="card recall">${FACTS.map(x => `<div class="li"><span>${esc(x.text)}</span><button class="fdel" data-fact="${esc(x.id)}" aria-label="Borrar: ${esc(x.text)}">${I.trash}</button></div>`).join('')}</div>` : '<div class="card small">Todavía no hay nada. Se va llenando cuando corriges un cálculo o cuentas cuánto pesa algo.</div>'}
  <div class="card plv"><label class="plh"><span>Agregar un dato</span><textarea id="factnew" rows="3" maxlength="200" placeholder="Ej.: mi bol de arroz lleno pesa 180 g">${esc(factNew)}</textarea></label><div class="plvb"><button class="primary" id="factadd"${factNew.trim() ? '' : ' disabled'}>Guardar</button></div></div>
  <p class="small" style="margin:12px 0 0">Lo que más ayuda: el peso de tus platos y porciones de siempre, tus recetas y las marcas que compras.</p>`;
}
// Hay algo que calcular y nada a medio grabar
const plateReady = P => !REC && !P.wait && !P.audio && !!(P.imgs.length || P.hint.trim() || P.said.length);
function plateHint(v) { plate.hint = v; const b = $('plgo'), s = $('plsend'); if (b) b.disabled = !plateReady(plate); if (s) s.disabled = !v.trim() || plate.talk; const c = document.querySelector('[data-voz=clear]'); if (!!c !== !!v.trim()) rerender(); }
// Contar la comida: se graba, el audio vuelve como texto y el usuario lo corrige o lo borra antes de calcular
function voiceCard(P, label, ph, send) { // send: va dentro de la conversación, con botón Enviar
  const box = send ? 'plv in' : 'card plv';
  if (REC) return `<div class="${box}"><div class="plrec" role="status"><i></i><b>Grabando</b><span id="rect">${recTime()}</span></div><div class="plvb"><button class="ghostbtn" data-voz="drop">${I.trash} Borrar</button><button class="primary" data-voz="stop">${I.check} Listo</button></div></div>`;
  if (P.wait) return `<div class="${box} plwait" role="status"><i></i><span><b>Pasando tu audio a texto</b><small>Después puedes corregirlo o borrarlo.</small></span></div>`;
  if (P.audio) return `<div class="${box}"><b>Tu audio todavía no se pasa a texto</b><div class="plvb"><button class="ghostbtn" data-voz="forget">${I.trash} Borrar</button><button class="primary" data-voz="retry">Reintentar</button></div></div>`;
  const t = P.hint, rows = Math.min(12, Math.max(2, t.split('\n').reduce((a, l) => a + Math.ceil((l.length + 1) / Math.max(20, Math.min(620, innerWidth) / 8 - 16)), 0)));
  return `<div class="${box}"><label class="plh"><span>${label}</span><textarea id="plhint" rows="${rows}" maxlength="4000" placeholder="${ph}">${esc(t)}</textarea></label>${send ? `<div class="plvb">${t.trim() ? `<button class="ghostbtn sq" data-voz="clear" aria-label="Borrar el texto">${I.trash}</button>` : ''}<button class="ghostbtn sq" data-voz="start" aria-label="Grabar audio"${P.talk ? ' disabled' : ''}>${I.mic}</button><button class="primary" id="plsend"${t.trim() && !P.talk ? '' : ' disabled'}>Enviar</button></div>` : `<div class="plvb">${t.trim() ? `<button class="ghostbtn" data-voz="clear">${I.trash} Borrar</button>` : ''}<button class="primary dim" data-voz="start">${I.mic} ${t.trim() ? 'Grabar más' : 'Grabar audio'}</button></div>`}</div>`;
}
// Conversar con Claude sobre lo que calculó. Si de ahí sale un cambio, el usuario decide si lo usa; no se guarda la conversación
function chatCard(P, err) {
  const last = P.chat.findLastIndex(x => x.foods), now = foodSum(P.foods.filter(plateOk)).kcal;
  return `<div class="card plchat"><b class="ct">Pregúntale a Claude</b>${P.chat.length ? `<div class="plms" aria-live="polite">${P.chat.map((x, i) => `<div class="plm${x.me ? ' me' : ''}"><p>${esc(x.t)}</p>${x.foods && i === last ? x.used ? `<small>${I.check} Cambio aplicado</small>` : `<button class="primary" data-pluse="${i}">Usar el cambio · ${kc(foodSum(plateFoods(x.foods)).kcal)} kcal</button><small>Ahora son ${kc(now)} kcal</small>` : ''}</div>`).join('')}${P.talk ? '<div class="plm plwait" role="status"><i></i><span>Pensando</span></div>' : ''}</div>` : '<p class="small">Pregunta por qué calculó algo, o cuéntale qué falta o está mal para corregirlo.</p>'}
  ${err}${voiceCard(P, P.chat.length ? 'Tu mensaje' : 'Tu pregunta o corrección', 'Ej.: ¿por qué tantas calorías el arroz? Falta el pan', true)}</div>`;
}
// Preguntas para afinar: se contestan con un toque y son opcionales. Si el cálculo ya está bien, basta con Guardar
function askCard(P) {
  if (!P.ask.length) return ''; const n = P.ask.filter(x => x.a).length;
  return `<div class="card plask"><b class="ct">Para ser más exacto</b><p class="small">Son todas mis preguntas: responde las que sepas y vuelvo a calcular. Si ya está bien, toca Guardar.</p>${P.ask.map((x, i) => `<div role="group" aria-label="${esc(x.q)}"><span>${esc(x.q)}</span><div class="opts">${x.options.map((o, j) => `<button data-ask="${i}" data-opt="${j}" aria-pressed="${x.a === o}">${esc(o)}</button>`).join('')}</div></div>`).join('')}${n ? '<button class="primary dim" data-replate>Volver a calcular</button>' : ''}</div>`;
}
const plateOk = f => f.name.trim() && f.grams > 0;
function plateDock() { const L = plate.foods.filter(plateOk); dock(L.length ? `<button class="primary" id="plsave">Guardar · ${kc(foodSum(L).kcal)} kcal</button>` : ''); }
function plateEdit(t) {
  const f = plate.foods[+t.dataset.i], k = t.dataset.pl; if (!f) return;
  if (k === 'name') { f.name = t.value; f.menu_id = null; f.basis = ''; plateDock(); $('plmem').innerHTML = memCard(plate); return; }
  const v = Math.max(0, num(t.value.replace(',', '.')) || 0); f.hand = true;
  if (k === 'grams') { // base: lo que estimó Claude, para que borrar y reescribir no pierda la proporción
    const b = f.base, r = v / b.grams; f.grams = v; f.kcal = Math.round(b.kcal * r); ['protein', 'carbs', 'fat'].forEach(m => f[m] = Math.round(b[m] * r * 10) / 10);
    const kI = document.querySelector(`[data-pl=kcal][data-i="${t.dataset.i}"]`); if (kI) kI.value = dc(f.kcal); $('plp' + t.dataset.i).textContent = `${Math.round(f.protein)} g prot.`;
  } else { f.doubt = false; f.kcal = Math.round(v); $('plq' + t.dataset.i)?.remove(); if (f.grams > 0) f.base.kcal = f.kcal * f.base.grams / f.grams; }
  plateDock(); $('plmem').innerHTML = memCard(plate);
}
// Lo que manda Claude, listo para la pantalla. Si dejó igual algo corregido a mano, se conserva de cuánto partió (orig)
const plateFoods = (L, now) => L.map(f => { const x = { ...f, doubt: !f.sure }, o = f.hand && now?.find(y => y.hand && y.orig && y.name.trim() === f.name && Math.round(y.kcal) === f.kcal); return { ...x, base: { ...x }, orig: o ? o.orig : { grams: f.grams, kcal: f.kcal } }; });
const plateSend = P => (P.foods || []).filter(plateOk).map(({ base, orig, doubt, ...f }) => ({ ...f, basis: f.hand ? '' : f.basis, sure: !doubt }));
// Todo lo que el usuario contó de esta comida: relato, respuestas a las preguntas y lo que escribió en la conversación
const plateTold = (P, chat) => [...P.said, ...P.ask.filter(x => x.a).map(x => `${x.q} ${x.a}`), ...(chat ? P.chat.filter(x => x.me && !x.in).map(x => x.t) : [])];
async function plateTalk() {
  const P = plate, t = P?.hint.trim(); if (!t || !P.foods || P.talk || P.busy || REC || P.wait) return;
  const m = { me: true, t }; document.activeElement?.blur?.(); P.chat.push(m); P.hint = ''; P.err = ''; P.talk = true; const box = $('plhint'); if (box) box.value = ''; plateShow(P); chatEnd(P);
  const chat = P.chat.map(x => ({ me: !!x.me, t: x.foods ? `${x.t}\n(${x.used ? 'La persona aceptó el cambio que propuse' : 'Propuse un cambio que la persona no ha aceptado'}: ${x.foods.map(f => `${f.name} ${f.grams} g ${f.kcal} kcal`).join('; ')})` : x.t }));
  try { const o = await api('POST', '/food/chat', { images: P.imgs, hint: plateTold(P).join('\n'), foods: plateSend(P), chat, date: P.d }); learned(P, o.learn); P.usd += o.usage.usd; P.chat.push({ t: o.reply, foods: o.foods }); }
  catch (e) { P.chat = P.chat.filter(x => x !== m); P.hint = [t, P.hint.trim()].filter(Boolean).join(' '); P.err = navigator.onLine === false ? 'Necesitas señal para preguntarle a Claude.' : e?.message || 'Claude no pudo responder. Prueba de nuevo.'; }
  P.talk = false; plateShow(P); chatEnd(P);
}
const chatEnd = P => { if (parse()[0] === 'foto' && plate === P) [...document.querySelectorAll('.plm')].pop()?.scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' }); };
function chatUse(i) { const P = plate, x = P.chat[i]; if (!x?.foods || P.talk) return; P.foods = plateFoods(x.foods, P.foods); x.used = true; rerender(); toast('Cambio aplicado'); }
window.__plkeep = inp => { plate.keep = inp.checked; };
window.__plate = async inp => { const L = [...(inp.files || [])]; if (!L.length) return; inp.value = ''; const P = plate; P.err = '';
  for (const f of L.slice(0, PICS - P.imgs.length)) { try { const s = await shrink(f); if (P.imgs.length < PICS) { P.imgs.push(s); P.stale = !!P.foods; } } catch (e) { P.err = 'No pude leer una de las fotos. Prueba con otra.'; } }
  if (L.length > PICS && !P.err) P.err = `Puedes mandar hasta ${PICS} fotos.`;
  plateShow(P); };
const plateShow = P => { if (parse()[0] === 'foto' && plate === P) rerender(); };
// Grabación en curso: { P, mr, stream, t0, tick, drop }. Se corta sola a los 3 minutos o si la app pasa a segundo plano
let REC = null; const RECMAX = 180;
const recTime = () => { const s = REC ? Math.floor((Date.now() - REC.t0) / 1000) : 0; return `${Math.floor(s / 60)}:${pad(s % 60)}`; };
function recStop(drop) { if (!REC) return; if (drop) REC.drop = true; if (REC.mr.state !== 'inactive') REC.mr.stop(); }
let recAsk = false; // mientras el iPhone pregunta por el micrófono, otro toque no abre una segunda grabación
async function recStart() {
  const P = plate; if (REC || recAsk || P.wait) return; P.err = '';
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) { P.err = 'Este teléfono no deja grabar aquí. Escríbelo o díctalo con el teclado.'; plateShow(P); return; }
  let stream; recAsk = true;
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true } }); }
  catch (e) { P.err = e?.name === 'NotAllowedError' ? 'No tengo permiso para usar el micrófono. Actívalo en los ajustes del iPhone, o escribe lo que comiste.' : 'No pude abrir el micrófono. Prueba de nuevo o escríbelo.'; plateShow(P); return; }
  finally { recAsk = false; }
  const off = () => stream.getTracks().forEach(t => t.stop());
  if (parse()[0] !== 'foto' || plate !== P || document.hidden) { off(); return; }
  const type = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'].find(t => MediaRecorder.isTypeSupported(t)), parts = [];
  let mr; try { mr = new MediaRecorder(stream, { ...(type ? { mimeType: type } : {}), audioBitsPerSecond: 48000 }); mr.ondataavailable = e => { if (e.data.size) parts.push(e.data); }; mr.start(1000); }
  catch (e) { off(); P.err = 'No pude grabar. Prueba de nuevo o escríbelo.'; plateShow(P); return; }
  const R = REC = { P, mr, t0: Date.now(), drop: false };
  R.tick = setInterval(() => { const e = $('rect'); if (e) e.textContent = recTime(); if (Date.now() - R.t0 > RECMAX * 1000) recStop(); }, 250);
  mr.onstop = async () => {
    clearInterval(R.tick); off(); if (REC === R) REC = null;
    if (R.drop || !parts.length) { plateShow(P); return; }
    const blob = new Blob(parts, { type: (mr.mimeType || type || 'audio/mp4').split(';')[0] });
    P.audio = await new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => ok(''); r.readAsDataURL(blob); });
    hearAudio(P);
  };
  plateShow(P);
}
// Si falla, la grabación queda en P.audio para reintentar sin volver a hablar
async function hearAudio(P) {
  if (!P.audio || P.wait) return; P.wait = true; P.err = ''; plateShow(P);
  try { const o = await api('POST', '/food/audio', { data: P.audio }); P.audio = ''; if (o.text) P.hint = [P.hint.trim(), o.text].filter(Boolean).join(' '); else P.err = 'No escuché nada en el audio. Prueba de nuevo más cerca del micrófono.'; }
  catch (e) { P.err = navigator.onLine === false ? 'Necesitas señal para pasar el audio a texto.' : e?.message || 'No pude pasar el audio a texto.'; }
  P.wait = false; plateShow(P);
}
function voice(k) {
  const P = plate; if (k === 'start') recStart(); else if (k === 'stop') recStop(); else if (k === 'drop') recStop(true); else if (k === 'retry') hearAudio(P);
  else if (k === 'forget') { P.audio = ''; P.err = ''; rerender(); }
  else if (k === 'clear') { document.activeElement?.blur?.(); P.hint = ''; const t = $('plhint'); if (t) t.value = ''; rerender(); }
}
async function plateRead() {
  const P = plate; if (!P || P.busy || P.talk || REC || P.wait || !(P.imgs.length || P.hint.trim() || P.said.length)) return;
  const previous = plateSend(P), told = [...plateTold(P, true), P.hint.trim()].filter(Boolean);
  const show = () => { if (parse()[0] === 'foto' && plate === P) { route(); SC().scrollTo(0, 0); } };
  document.activeElement?.blur?.(); P.busy = true; P.err = ''; show();
  try { const o = await api('POST', '/food/photo', { images: P.imgs, hint: told.join('\n'), previous }); P.foods = plateFoods(o.foods, P.foods); learned(P, o.learn, true); P.note = o.note; P.usd += o.usage.usd; P.stale = false; P.chat.forEach(x => { x.in = true; x.foods = null; }); P.hint = ''; P.said = told; P.ask = o.questions || []; }
  catch (e) { P.err = navigator.onLine === false ? 'Necesitas señal para calcular.' : e?.message || 'No se pudo calcular. Prueba de nuevo.'; }
  P.busy = false; show();
}
function plateSave() {
  const P = plate, L = P.foods.filter(plateOk); if (!L.length) return; foodSeq++;
  const tag = Date.now().toString(36); memList(P).filter(x => !P.off.has(x.id)).forEach(x => setFact(x.id, x.text));
  L.forEach((f, i) => {
    const name = f.name.trim(), qty = `${fmtN(f.grams)} ${f.cat === 'Bebidas' ? 'ml' : 'g'}`, val = { kcal: f.kcal, protein: f.protein, carbs: f.carbs, fat: f.fat };
    let mid = f.menu_id || MENU.find(x => norm(x.name) === norm(name))?.id || null;
    if (!mid && P.keep) { mid = slugOf(name); if (MENU.some(x => x.id === mid)) mid += '-' + tag.slice(-5); const x = { name, cat: f.cat, qty, ...val }; MENU.push({ id: mid, ...x }); enqueue('menu:' + mid, 'PUT', '/menu/' + mid, x); }
    const id = `${P.d}_${P.meal}_foto-${tag}-${i}`, row = { id, date: P.d, meal: P.meal, name, qty, ...val, menu_id: mid, portions: 1 };
    FOOD.push(row); enqueue('food:' + id, 'PUT', '/food/' + id, row);
  });
  cacheState(); plate = null; toast('Comida guardada'); go(foodUrl(P.d));
}

/* ---------- analytics ---------- */
const e1rm = x => { const kg = +x.kg || 0, r = +x.reps || 0; return kg > 0 && r > 0 ? kg * (1 + Math.min(r, 30) / 30) : 0; };
const started = () => once('started', () => Object.values(SES).filter(isStarted).sort((a, b) => a.date < b.date ? -1 : 1));
const exName = slug => Object.values(REX).find(e => e.slug === slug)?.name || CB[slug]?.n || slug;
// Por ejercicio: mejor 1RM estimado y peso máximo de cada sesión (las asistidas no cuentan: ahí menos kilos es mejor)
function strengthHist() {
  const A = new Set(Object.values(REX).filter(isAssist).map(e => e.slug)), H = {};
  started().forEach(s => { const by = {}; Object.values(s.ex).forEach(a => a.forEach(x => { if (!x.ok || isCardioSet(x) || A.has(x.slug) || !(+x.kg > 0) || !(+x.reps > 0)) return; const b = by[x.slug] ||= { date: s.date, rm: 0, kg: 0, reps: 0 }; b.rm = Math.max(b.rm, e1rm(x)); if (+x.kg > b.kg || (+x.kg === b.kg && +x.reps > b.reps)) { b.kg = +x.kg; b.reps = +x.reps; } })); Object.entries(by).forEach(([k, v]) => (H[k] ||= []).push(v)); });
  return H;
}
function isPR(e, x, s) { // la serie que acabas de marcar supera todo lo anterior
  if (isAssist(e) || isCardio(e) || !(+x.kg > 0)) return false;
  const prev = Object.values(SES).filter(o => o.id !== s.id && o.date <= s.date).flatMap(o => okSetsSlug(o, e.slug)).filter(y => +y.kg > 0);
  if (!prev.length) return false; const mk = Math.max(...prev.map(y => +y.kg)), mr = Math.max(...prev.map(e1rm));
  return +x.kg > mk ? `¡Récord personal! ${fmtN(x.kg)} kg en ${e.name}` : e1rm(x) > mr * 1.005 ? `¡Récord personal! Tu mejor marca en ${e.name}` : false;
}
const plannedSets = s => { const r = RB[s.r]; const all = Object.values(s.ex).reduce((n, a) => n + a.length, 0); if (!r) return all; return Math.max(1, r.ex.reduce((n, e) => n + (isCardio(e) ? 1 : e.sets), 0)); };
// Puntaje de comida de un bloque de días. Cuenta los días con comidas anotadas, sin contar hoy porque está a medias.
// Cada día: 80% calorías y 20% proteína. Calorías: nota completa entre el piso y el techo; sobre el techo baja a 0 al llegar al gasto,
// y bajo el piso baja en proporción. El piso queda tan abajo del techo como el gasto arriba.
function foodScore(foods, goals, A, B, now) {
  const D = {}; foods.forEach(f => { if (f.date >= A && f.date < B && f.date < now) { const d = (D[f.date] ||= { k: 0, p: 0 }); d.k += +f.kcal || 0; d.p += +f.protein || 0; } });
  const P = [];
  const sc = Object.keys(D).sort().map(d => { const g = goals.filter(x => x.date <= d).pop() || goals[0]; if (!g) return null;
    const k = D[d].k, m = g.spend > g.kcal ? g.spend - g.kcal : g.kcal * 0.24, lo = g.kcal - m, c = k > g.kcal ? Math.max(0, 1 - (k - g.kcal) / m) : k < lo ? k / lo : 1;
    if (g.protein) P.push(Math.min(1, D[d].p / g.protein)); return c; }).filter(x => x !== null);
  return { n: sc.length, c: sc.length ? sc.reduce((a, b) => a + b, 0) / sc.length : 0, p: P.length ? P.reduce((a, b) => a + b, 0) / P.length : null };
}
// Lo que el Índice FIRME usa de Apple Health, un registro por día: { date, sueno, dormir, pulso, pasos, w } (w: entrenamientos del reloj que son cardio)
const wOut = w => /aire libre|exterior|outdoor|sender|hik|trek|excurs/i.test(w.name), wLift = w => /fuerza|strength|pesas|core|flexib|yoga|pilates|estiramiento/i.test(w.name);
// El reloj manda. Cada cardio marcado en FIRME se une con un entrenamiento del reloj del mismo día y tipo, uno a uno, y sus datos
// reemplazan lo anotado. Lo que el reloj no grabó se queda como lo anotó el usuario. La caminadora solo se une con lo grabado bajo techo.
const sKind = s => /treadmill/.test(s) ? 'cinta' : /cycl|bike|spin|ride/.test(s) ? 'bici' : /ellip/.test(s) ? 'elip' : /row/.test(s) ? 'remo' : /stair|step/.test(s) ? 'escala' : /swim/.test(s) ? 'agua' : /run|walk|jog|hik|hill/.test(s) ? 'pie' : '';
const wKind = n => /camin|walk|corr|carrera|trot|run|sender|hik|trek|excurs/i.test(n) ? 'pie' : /cicl|bici|cycl|bik/i.test(n) ? 'bici' : /el[ií]pt/i.test(n) ? 'elip' : /remo|row/i.test(n) ? 'remo' : /escal|stair|step/i.test(n) ? 'escala'  : /nata|nadar|swim/i.test(n) ? 'agua' : /otro|other|mixt|mixed|cardio/i.test(n) ? 'otro' : '';
const wFit = (x, w) => { const a = sKind(x.slug || ''), b = wKind(w.name); return b === 'otro' ? 1 : a === 'cinta' ? (b === 'pie' && !wOut(w) ? 3 : 0) : a === 'pie' && b === 'pie' ? (wOut(w) ? 3 : 2) : a && a === b ? 3 : 0; };
function cross(X, W) {
  const M = new Map(), used = new Set(), by = f => (a, b) => (f(a) < f(b) ? -1 : f(a) > f(b) ? 1 : 0);
  X = [...X].sort(by(x => x.at || x.done_at || '')); W = W.filter(w => +w.minutes > 0).sort(by(w => w.start || ''));
  [3, 2, 1].forEach(n => X.forEach(x => { if (M.has(x)) return; const w = W.find(w => !used.has(w) && wFit(x, w) === n); if (w) { M.set(x, w); used.add(w); } }));
  return M;
}
// Minutos de cardio de un día: todo lo que grabó el reloj, más lo marcado en FIRME que el reloj no grabó
const dayCardio = (X, W) => { const M = cross(X, W), sum = L => L.reduce((a, x) => a + (+x.minutes || 0), 0); return sum(W) + sum(X.filter(x => !M.has(x))); };
function hxRows(daily, workouts) {
  const D = {}, at = d => (D[d] ||= { date: d });
  daily.forEach(x => { if (['sueno', 'dormir', 'pulso', 'pasos'].includes(x.key)) at(x.date)[x.key] = +x.value; });
  workouts.forEach(w => { if (!wLift(w)) (at(w.date).w ||= []).push(w); });
  return Object.values(D).sort((a, b) => a.date < b.date ? -1 : 1);
}
const clamp01 = v => Math.max(0, Math.min(1, v));
// Kilos del bloque contra el promedio de las 4 semanas anteriores con pesas. Sin semanas anteriores no hay con qué comparar (null)
function loadScore(before, kg) {
  const W = {}; before.forEach(([m, v]) => { W[m] = (W[m] || 0) + v; });
  const L = Object.keys(W).sort().map(m => W[m]).filter(v => v > 0).slice(-4), avg = L.reduce((a, b) => a + b, 0) / L.length;
  return L.length ? { s: Math.min(IX_TOP, kg / avg), avg } : null;
}
// Notas de salud de un bloque de 7 días, de 0 a 1 (cardio y pasos pueden pasar de 1: compensan un bloque flojo).
// Cardio: 150 min por semana (recomendación de la OMS); lo que grabó el reloj reemplaza a lo anotado en FIRME (cross). Pasos: 7.000 al día, sin contar hoy.
// Sueño: completa desde 7 horas y 0 en 4; dormir más no resta. Horario: completa si te duermes a ±30 min de tu hora típica, 0 a ±2 horas.
// Pulso en reposo: el bloque contra los 28 días anteriores (mínimo 7); completa hasta 1 latido más, 0 con 7 más.
const MIN_N = 3, IX_CARDIO = 150, IX_STEPS = 7000;
function healthParts(H, A, B, now, gym) {
  const from = new Date(Date.parse(A + 'T00:00Z') - 28 * 864e5).toISOString().slice(0, 10), W = H.filter(x => x.date >= A && x.date < B), avg = L => L.length ? L.reduce((a, b) => a + b, 0) / L.length : 0;
  const S = W.filter(x => x.sueno > 0).map(x => x.sueno), T = W.filter(x => x.dormir != null).map(x => x.dormir), P = W.filter(x => x.pulso > 0).map(x => x.pulso), P0 = H.filter(x => x.date >= from && x.date < A && x.pulso > 0).map(x => x.pulso), K = W.filter(x => x.pasos > 0 && x.date < now).map(x => x.pasos);
  const by = Object.fromEntries(W.map(x => [x.date, x])), days = [...new Set([...W.map(x => x.date), ...Object.keys(gym)])], min = days.reduce((a, d) => a + dayCardio(gym[d] || [], by[d]?.w || []), 0);
  const mt = T.length ? median(T) : 0, dev = avg(T.map(x => Math.abs(x - mt))), dp = P.length && P0.length ? median(P) - median(P0) : 0;
  return { cardio: { on: W.length > 0, v: min }, pasos: { n: K.length, v: avg(K) }, sueno: { n: S.length, v: avg(S), s: avg(S.map(x => clamp01((x - 4) / 3))) },
    horario: { n: T.length >= MIN_N ? T.length : 0, v: dev, s: clamp01(1 - (dev - 0.5) / 1.5) }, pulso: { n: P.length >= MIN_N && P0.length >= 7 ? P.length : 0, v: dp, s: clamp01(1 - (dp - 1) / 6) } };
}
// Índice FIRME: 100 puntos en cuatro grupos.
// La meta es bajar de peso y estar en mejor forma, por eso comida y movimiento pesan 40 juntos, igual que entrenar.
// Lo que aún no tiene datos no resta: sus puntos se reparten entre lo demás. El índice es la suma de los puntos que se muestran.
const IXW = { Entrenamiento: { cons: 18, cump: 6, carga: 8, prog: 8 }, Movimiento: { cardio: 10, pasos: 5 }, Comida: { cal: 20, prot: 5 }, Descanso: { sueno: 10, horario: 5, pulso: 5 } };
// Arrastre. El índice no mira la semana
// del calendario: mira los últimos 28 días en 4 bloques de 7 que terminan en el día que se calcula, y lo más nuevo pesa más.
const IX_CARRY = [0.4, 0.3, 0.2, 0.1], IX_TOP = 1.5; // IX_TOP: cuánto puede compensar, como máximo, un bloque muy bueno a uno flojo
// Un bloque: cada medida con su nota y qué parte del bloque tiene datos (de 0 a 1). act: días del bloque desde la primera sesión en FIRME,
// así los días de antes de empezar no cuentan como faltas.
function ixBlock({ act, target, days, cump, carga, prog, food, hp }) {
  const g = act / 7, part = (v, w) => v === null || !(w > 0) ? null : [v, w], pace = v => g ? Math.min(IX_TOP, v / g) : 0, go = g * Math.min(1, pace(days / target));
  return { cons: part(pace(days / target), g), cump: part(cump, go), carga: part(carga, g), prog: part(prog, go), cal: part(food.c, food.n / 7), prot: part(food.p, food.n / 7),
    cardio: part(pace(hp.cardio.v / IX_CARDIO), hp.cardio.on ? g : 0), pasos: part(Math.min(IX_TOP, hp.pasos.v / IX_STEPS), hp.pasos.n / 7), sueno: part(hp.sueno.s, hp.sueno.n / 7), horario: part(hp.horario.s, hp.horario.n / 7), pulso: part(hp.pulso.s, hp.pulso.n / 7),
    hSueno: part(hp.sueno.v, hp.sueno.n / 7), hHorario: part(hp.horario.v, hp.horario.n / 7), hPulso: part(hp.pulso.v, hp.pulso.n / 7) };
}
// Promedio de los bloques (del más nuevo al más viejo). n: días con dato en los 28. Comida, sueño y pasos necesitan 3 en total.
function carry(L) {
  // Las primeras semanas no tienen con qué comparar la carga: son la base, así que valen completas en cuanto hay una comparación
  if (L.some(o => o.carga)) L = L.map(o => o.carga || !o.cons || !o.cons[0] ? o : { ...o, carga: [1, o.cons[1]] });
  const X = {}, n = {};
  Object.keys(L[0]).forEach(k => { let a = 0, b = 0, c = 0; L.forEach((o, j) => { if (o[k]) { a += IX_CARRY[j] * o[k][1] * o[k][0]; b += IX_CARRY[j] * o[k][1]; c += o[k][1] * 7; } }); n[k] = Math.round(c); X[k] = b ? a / b : null; });
  const V = Object.fromEntries(Object.values(IXW).flatMap(o => Object.keys(o)).map(k => [k, X[k] === null || (['cal', 'prot', 'sueno', 'pasos'].includes(k) && n[k] < MIN_N) ? null : Math.min(1, X[k])]));
  // Series y fuerza no se pierden por una semana sin ir: vale lo último que se vio, y se apagan de a poco cuando la constancia baja de 30%
  ['cump', 'prog'].forEach(k => { if (!X.cons) V[k] = 0; else if (V[k] !== null) V[k] *= Math.min(1, X.cons / 0.3); });
  return { V, X, n };
}
function indice(V) {
  const G = Object.entries(IXW).map(([k, C]) => { const L = Object.entries(C).filter(([c]) => V[c] !== null), raw = L.reduce((a, [, m]) => a + m, 0); return { k, raw, on: raw > 0, v: raw ? L.reduce((a, [c, m]) => a + m * V[c], 0) / raw : 0 }; });
  const sum = G.reduce((a, g) => a + g.raw, 0); G.forEach(g => { g.max = Math.floor(g.raw * 100 / sum); });
  let left = 100 - G.reduce((a, g) => a + g.max, 0); [...G].filter(g => g.on).sort((a, b) => (b.raw * 100 / sum) % 1 - (a.raw * 100 / sum) % 1).forEach(g => { if (left > 0) { g.max++; left--; } });
  G.forEach(g => { g.pts = Math.round(g.max * g.v); });
  return { idx: G.reduce((a, g) => a + g.pts, 0), G, V, unit: 100 / sum };
}
// El índice de un día. Los datos de cada bloque salen de las sesiones, las comidas y el reloj.
const ixStart = () => started()[0]?.date || today; // antes de la primera sesión no hay índice
function ixDay(D) {
  const S = started(), H = once('fuerza', strengthHist), s0 = ixStart(), target = Math.max(1, Math.min(3, [0, 1, 2, 3, 4, 5, 6].filter(d => PLAN[d]).length || 3));
  const L = IX_CARRY.map((_, j) => {
    const B = addDays(D, 1 - 7 * j), A = addDays(B, -7), ss = S.filter(s => s.date >= A && s.date < B), act = Math.max(0, Math.min(7, dayN(B) - dayN(s0)));
    const ok = ss.reduce((x, s) => x + Object.values(s.ex).reduce((y, l) => y + l.filter(z => z.ok).length, 0), 0), plan = ss.reduce((x, s) => x + plannedSets(s), 0), cump = plan ? Math.min(1, ok / plan) : 0;
    const sc = []; Object.values(H).forEach(L => { const cur = L.filter(v => v.date >= A && v.date < B), prev = L.filter(v => v.date < A); if (!cur.length || !prev.length) return; const c = Math.max(...cur.map(v => v.rm)), p = Math.max(...prev.slice(-3).map(v => v.rm)); sc.push(c > p * 1.005 ? 1 : c >= p * 0.995 ? 0.6 : 0.2); });
    const prog = !ss.length ? 0 : sc.length ? sc.reduce((x, y) => x + y, 0) / sc.length : null;
    // La carga se compara con los bloques de 7 días anteriores que ya eran completos en FIRME
    const back = S.filter(s => s.date < A).map(s => [addDays(A, -7 * Math.ceil((dayN(A) - dayN(s.date)) / 7)), vol(s).v]).filter(([m]) => m >= s0), carga = loadScore(back, ss.reduce((x, s) => x + vol(s).v, 0)), gym = {}; ss.forEach(s => { (gym[s.date] ||= []).push(...cardioSets(s)); });
    return { avg: carga && carga.avg, ...ixBlock({ act, target, days: new Set(ss.map(s => s.date)).size, cump, carga: carga && carga.s, prog, food: foodScore(FOOD, GOALS, A, B, today), hp: healthParts(HX, A, B, today, gym) }) };
  });
  const avg = L[0].avg; L.forEach(o => { delete o.avg; }); const c = carry(L);
  return { D, L, target, avg, ...c, ...indice(c.V) };
}
// Hoy va a medias, así que solo puede sumar: vale lo más alto entre el índice hasta ayer y el que ya incluye hoy. Lo de hoy entra completo mañana.
const ixNow = () => once('ixnow', () => { const h = ixDay(today), y = addDays(today, -1); if (y < ixStart()) return h; const a = ixDay(y); return h.idx > a.idx ? h : a; });
// Para comparar: cada 7 días cuando ya hay dos semanas de FIRME; antes, día a día
const ixStep = () => dayN(today) - dayN(ixStart()) >= 13 ? 7 : 1;
const ixPast = n => { const k = ixStep(); return Array.from({ length: n }, (_, i) => addDays(today, -k * (n - i))).filter(d => d >= ixStart() && (k === 1 || dayN(d) - dayN(ixStart()) >= 6)).map(d => ({ ...ixDay(d), d })); };
const MG = { Piernas: ['Cuádriceps', 'Isquiotibiales', 'Pantorrillas', 'Aductores', 'Tibial anterior'], Glúteos: ['Glúteos'], Pecho: ['Pecho'], Espalda: ['Espalda', 'Trapecio', 'Zona lumbar'], Hombros: ['Hombros'], Brazos: ['Bíceps', 'Tríceps', 'Antebrazos'], Core: ['Core'] };
function muscleBalance(days = 28) {
  const from = new Date(); from.setDate(from.getDate() - days); const F = ymd(from), out = Object.fromEntries(Object.keys(MG).map(k => [k, 0]));
  started().filter(s => s.date >= F).forEach(s => Object.values(s.ex).forEach(a => a.forEach(x => { if (!x.ok || isCardioSet(x)) return; const p = CB[x.slug]?.p || []; new Set(p.map(m => Object.keys(MG).find(g => MG[g].includes(m))).filter(Boolean)).forEach(g => out[g]++); })));
  return Object.entries(out).map(([g, n]) => ({ g, n, wk: n / (days / 7) }));
}
const pctBar = (v, col = 'var(--acc)') => `<span class="pbar"><i style="width:${Math.round(Math.max(0, Math.min(1, v)) * 100)}%;background:${col}"></i></span>`;
const idxCol = v => v >= 75 ? '#22c55e' : v >= 50 ? 'var(--acc)' : '#f87171';
// El índice en puntos: entrenamiento por un lado (constancia, cumplimiento y progreso), comida y sueño aparte.
const idxName = v => v >= 80 ? 'Muy firme' : v >= 60 ? 'Firme' : v >= 40 ? 'En camino' : 'Partiendo';
// Grupos que se muestran: los que cuentan y los que están por contar. Sin Apple Health no hay Movimiento ni Descanso.
function idxShown(w) {
  return w.G.filter(g => g.on || (g.k === 'Comida' ? GOALS.length : HX.length)).map(g => ({ ...g, wait: g.k === 'Comida' ? `${w.n.cal} de ${MIN_N} días` : `${Math.max(w.n.sueno, w.n.pasos)} de ${MIN_N} días` }));
}
// Qué subiría más el índice: cuánto tendría en 7 días con esa medida completa, contra lo que tiene hoy
function idxGain(w) {
  const { V, unit, L } = w, m = Object.assign({}, ...Object.values(IXW)), up = carry([Object.fromEntries(Object.keys(L[0]).map(k => [k, [1, 1]])), ...L.slice(0, 3)]).V;
  const T = { cons: `Entrena ${w.target === 1 ? 'un día' : `${w.target} días`}`, cump: 'Completa todas las series', carga: w.avg && `Mueve ${tons(w.avg)} toneladas`, prog: 'Sube un poco de peso o de repeticiones', cardio: `Camina ${IX_CARDIO} minutos en total`,
    pasos: 'Llega a 7.000 pasos por día', cal: 'Quédate dentro de tu techo de calorías', prot: 'Llega a tu meta de proteína', sueno: 'Duerme 7 horas o más', horario: 'Acuéstate a una hora parecida' };
  return Object.keys(T).filter(k => T[k] && V[k] !== null).map(k => ({ k, t: T[k], n: Math.round(unit * m[k] * (up[k] - V[k])) })).filter(x => x.n >= 1).sort((a, b) => b.n - a.n).slice(0, 3);
}
// Dónde vas en cada una, con tus datos de los últimos 7 días
function gainHint(k, w) {
  const W = d7(), F = W.filter(d => d < today && foodOn(d).length && goalAt(d)), S = W.flatMap(doneOn), n = new Set(S.map(s => s.date)).size, g = goalAt(today);
  return ({
    cons: () => `Llevas ${n || 'ninguno'} en los últimos 7`, carga: () => `Llevas ${tons(S.reduce((a, s) => a + vol(s).v, 0))} en los últimos 7 días`, cump: () => `Haces el ${pct(w.V.cump * 100)}`,
    prog: () => { const L = sugs().filter(harder).map(x => esc(x.e.name)); return L.length ? `${yList(L.slice(0, 2))} ${L.length > 1 ? 'están listos' : 'está listo'} para subir` : 'Busca el máximo de repeticiones en todas las series'; },
    cardio: () => `Llevas ${Math.round(W.reduce((a, d) => a + cardioMin(d), 0))} en los últimos 7 días`, pasos: () => `Vas en ${kc(w.X.pasos * IX_STEPS)} en promedio`,
    cal: () => { const o = F.filter(d => foodSum(foodOn(d)).kcal > goalAt(d).kcal).length; return !F.length ? '' : o ? `Te pasaste ${o} de los últimos ${F.length} días anotados` : `Vas bien: ${F.length} días seguidos bajo el techo`; },
    prot: () => F.length ? `Vas en ${Math.round(F.reduce((a, d) => a + foodSum(foodOn(d)).protein, 0) / F.length)} g al día en promedio, de ${Math.round(g.protein)}` : '',
    sueno: () => `Vas en ${hhmm(w.X.hSueno || 0)} en promedio`, horario: () => `Ahora cambia unos ${durTxt(w.X.hHorario || 0)} de un día a otro` }[k] || (() => ''))();
}
// Cada grupo del índice con sus puntos. Al tocarlo, lo que lo compone, en sus propias unidades
function idxGroups(w) {
  const { V, X, n } = w, row = (k, t, x, wait) => V[k] === null ? (wait ? `<p class="no"><span>${t}</span><small>${wait}</small></p>` : '') : `<p><span>${t}</span>${pctBar(V[k], idxCol(V[k] * 100))}<small>${x}</small></p>`;
  const need = (k, u) => `${n[k]} de ${MIN_N} ${u}`, dp = Math.round(X.hPulso || 0), pc = k => pct((V[k] || 0) * 100);
  const body = { Entrenamiento: () => row('cons', 'Constancia', `${fmtN(Math.round((V.cons || 0) * w.target * 10) / 10)} de ${w.target} días`) + row('cump', 'Series', `${pc('cump')} hechas`) + row('carga', 'Carga', `${pc('carga')} de lo tuyo`, 'aún sin semanas para comparar') + row('prog', 'Fuerza', !V.cons ? '–' : V.prog >= 0.8 ? 'subiendo' : V.prog >= 0.5 ? 'estable' : 'bajando', 'aún sin comparar'),
    Movimiento: () => row('cardio', 'Cardio', `${Math.round((X.cardio || 0) * IX_CARDIO)} de ${IX_CARDIO} min`) + row('pasos', 'Pasos al día', kc((X.pasos || 0) * IX_STEPS), need('pasos', 'días')),
    Comida: g => g.on ? row('cal', 'Calorías', `${pc('cal')} en rango`) + row('prot', 'Proteína', `${pc('prot')} de la meta`) : `<p class="no"><span>Llevas ${g.wait} anotados, sin contar hoy. Con ${MIN_N} empieza a contar.</span></p>`,
    Descanso: () => row('sueno', 'Sueño', hhmm(X.hSueno || 0), need('sueno', 'noches')) + row('horario', 'Horario', `± ${Math.round((X.hHorario || 0) * 60)} min`, 'aún sin comparar') + row('pulso', 'Pulso reposo', dp === 0 ? 'tu normal' : `${dp > 0 ? '+' : '−'}${Math.abs(dp)} lpm`, 'aún sin comparar') };
  return `<div class="r-gs">${idxShown(w).map(g => `<details><summary><span>${g.k}</span>${pctBar(g.on ? g.v : 0, idxCol(g.v * 100))}<em>${g.on ? `<b class="num">${g.pts}</b> de ${g.max}` : g.wait}</em>${I.down}</summary><div>${body[g.k](g)}</div></details>`).join('')}</div>`;
}
const ixHow = () => `<details class="ixhow"><summary>Cómo se calcula el índice</summary><p>Muestra cómo estás hoy según tus últimas 4 semanas, y no parte de cero los lunes. Lo más nuevo pesa más: los últimos 7 días valen 40%, los 7 anteriores 30%, y luego 20% y 10%. Los números de arriba son ese promedio, por semana o por día.</p>
    <p>Una semana floja lo baja de a poco y una buena lo sube de a poco. Lo que haces hoy puede sumar enseguida, y lo que falte no resta hasta mañana. Los días antes de tu primera sesión no cuentan como faltas.</p>
    <p><b>Entrenamiento, 40:</b> los días que podías ir, hasta 3 por semana (18), las series completadas (6), los kilos movidos contra tus 4 semanas anteriores (8) y tu fuerza estimada (8).</p>
    <p><b>Comida, 25:</b> calorías dentro de tu techo (20) y proteína (5).</p>
    ${HX.length ? `<p><b>Descanso, 20:</b> 7 horas o más por noche (10), dormirte a una hora parecida (5) y tu pulso en reposo contra tu normal (5).</p><p><b>Movimiento, 15:</b> 150 minutos de cardio (10) y 7.000 pasos por día (5).</p>` : ''}
    <p>Lo que aún no tiene datos no te resta: sus puntos se reparten entre lo demás. Por eso los máximos pueden cambiar.</p></details>`;

/* ---------- rendimiento ---------- */
// Cuatro vistas, una pregunta cada una:
// Resumen = cómo voy, Fuerza = si estoy más fuerte, Cuerpo = si mejora mi estado físico, Historial = qué he hecho.
// Cada una abre con su respuesta en grande y muestra un gráfico por vez.
let proV = 'resumen', cuV = 'dias';
const PV = [['resumen', 'Resumen'], ['fuerza', 'Fuerza'], ['cuerpo', 'Cuerpo'], ['historial', 'Historial']];
// Bloques de 7 días que terminan hoy: así ninguna suma parte de cero el lunes
const weeksBack = n => Array.from({ length: n }, (_, i) => { const A = addDays(today, -6 - 7 * (n - 1 - i)), Z = addDays(A, 6); return { a: pd(A), b: pd(addDays(A, 7)), A, l: i === n - 1 ? 'Hoy' : dShort(Z) }; });
const weeksMon = n => { const m = ymd(monOf(new Date())); return Array.from({ length: n }, (_, i) => { const A = addDays(m, -7 * (n - 1 - i)); return { a: pd(A), A }; }); }; // de lunes a domingo, solo para el calendario
const cardioWeeks = n => weeksBack(n).map(w => ({ ...w, v: Array.from({ length: 7 }, (_, j) => cardioMin(addDays(w.A, j))).reduce((x, y) => x + y, 0) }));
const pct = v => `${Math.round(v)}\u202f%`;
// La respuesta grande de una pantalla: número, unidad y una línea debajo
const grande = (txt, un, sub, c = 'var(--ink)', mx = 104) => `<p class="f-big num" style="font-size:${tam(txt, [104, 96, 88, 80, 72, 64, 58, 50, 42].filter(x => x <= mx), un ? un.length * 12 + 8 : 0)}px;color:${c}">${txt}${un ? `<small>${un}</small>` : ''}</p>${sub ? `<p class="f-bs">${sub}</p>` : ''}`;

// --- números del cuerpo: promedio cada 7 días, con 3 días o más. Mientras no haya dos promedios, los últimos 7 días uno por uno ---
// o: { n: nombre, c: color, r: decimales, f, fd, fv: cómo se escribe en el gráfico, en la diferencia y en la fila, u: qué es, good: 1 mejor alto, -1 mejor bajo, bar: barras con meta, cerrado: hoy no cuenta }
function nTend(k, o) {
  const D = o.D || HL?.D || {}, has = d => D[d]?.[k] != null && !(o.cerrado && d >= today), R1 = v => +v.toFixed(o.r || 0), f = o.f || (v => fmtN(R1(v))), all = Object.keys(D).filter(has).sort(); if (!all.length) return null;
  const mean = w => { const L = Array.from({ length: 7 }, (_, j) => addDays(w.A, j)).filter(has).map(d => D[d][k]); return L.length >= 3 ? R1(L.reduce((a, b) => a + b, 0) / L.length) : null; };
  const W = weeksBack(8).map(w => ({ l: w.l, v: mean(w) })), i = W.findIndex(x => x.v !== null), S = i < 0 ? [] : W.slice(i), T = S.filter(x => x.v !== null), sem = T.length > 1, L7 = d7().filter(has);
  const P = sem ? S : L7.length ? d7().map(d => ({ l: lHoy(d), v: has(d) ? R1(D[d][k]) : null })) : all.slice(-7).map(d => ({ l: dShort(d), v: R1(D[d][k]) })), last = sem ? T[T.length - 1] : { v: L7.length >= 3 ? R1(L7.reduce((a, d) => a + D[d][k], 0) / L7.length) : R1(D[all[all.length - 1]][k]) };
  const old = sem && S[S.length - 1].v === null, dif = sem ? R1(last.v - T[T.length - 2].v) : 0, df = (o.fd || f)(Math.abs(dif)), cmp = !sem ? 'Con dos semanas de datos verás la tendencia.' : `${old ? `Último promedio, al ${last.l}. ` : ''}${!dif || df === '0 min' ? 'Igual que' : `<b${Math.sign(dif) === o.good ? ' class="mej"' : ''}>${df} ${dif > 0 ? 'más' : 'menos'}</b> que`} ${old ? 'el anterior' : 'los 7 días antes'}.`;
  return { k, n: o.n, v: (o.fv || f)(last.v), g: graf(P, { line: !o.bar, c: o.c, fmt: f, min: o.min, goal: o.goal, ref: o.ref }) + (o.x || ''), t: `${o.u}${sem ? ', promedio de cada 7 días' : ''}${o.nota ? `; ${o.nota}` : ''}. ${cmp}${o.t ? ` ${o.t(last.v)}` : ''}`, how: o.how };
}
const PUL = { n: 'Pulso', c: '#ff5a1f', u: 'Latidos por minuto en reposo', good: -1, min: 4, how: '<p>Son tus latidos por minuto en calma. Suele bajar cuando estás descansado y en mejor forma, y sube con cansancio, alcohol, estrés o enfermedad.</p><p>Un día suelto dice poco: importa hacia dónde va en varias semanas.</p>' };
const nPulso = () => nTend('pulso', PUL);
const VFC = { n: 'Variabilidad', c: '#a48bf7', u: 'Milisegundos entre un latido y otro', good: 1, min: 8, how: '<p>Mide cuánto cambia el tiempo entre un latido y otro: mejor alta. Suele bajar con cansancio, estrés o poco sueño.</p><p>Compárate contigo y no con otras personas, porque cambia mucho de una a otra.</p>' };
const nVfc = () => nTend('vfc', VFC);
const nPasosS = () => nTend('pasos', { n: 'Pasos', c: CSTEP, f: kc, u: 'Pasos al día', nota: 'la línea es tu meta de 7.000', good: 1, bar: 1, goal: IX_STEPS, cerrado: 1, how: '<p>Los cuenta tu reloj o tu teléfono. Hoy no entra en el promedio hasta que termine el día.</p>' });
const OXI = { n: 'Oxígeno', c: CSTEP, r: 1, u: 'Oxígeno en la sangre, en %', nota: 'lo más común es de 95 a 100', good: 1, min: 3, ref: 95, t: v => v < 95 ? 'Está un poco bajo lo más común.' : '',
  how: '<p>La mayoría de las personas está entre 95 y 100%, y algunas viven sin problemas con menos, según Apple. El reloj lo mide a ratos, también mientras duermes, cuando es normal que baje un poco. Es una medición de bienestar, no médica.</p><p>Si sigue bajo 95% varias semanas, vale la pena mencionarlo en un control. Si sientes falta de aire, no esperes.</p><p>Entrenar casi no cambia este número. Para ver si mejora tu capacidad, mira el VO2 máx.</p>' };
const nOxi = () => nTend('oxigeno', OXI);
function nCardio() {
  const W = cardioWeeks(8).map(w => ({ l: w.l, v: Math.round(w.v) })), i = W.findIndex(w => w.v); if (i < 0) return null; const L = W.slice(Math.min(i, 5)), v = L[L.length - 1].v;
  return { k: 'cardio', n: 'Cardio', v: String(v), g: graf(L, { c: CMOVE, goal: IX_CARDIO, fmt: String }), t: `Minutos cada 7 días; la línea es tu meta de ${IX_CARDIO}. ${v >= IX_CARDIO ? '<b class="mej">Meta cumplida.</b>' : `Te faltan <b>${IX_CARDIO - v}</b>.`}`, go: '#/progreso', pv: 'cuerpo', how: '<p>Suma caminar, trotar, correr y bicicleta. Si lo grabaste con el reloj, valen los datos del reloj. Las pesas no cuentan aquí.</p>' };
}
// El VO2 máx con su escala: dónde está frente a gente de tu edad
const vo2Full = () => { const x = nVo2(), o = vo2Now(); return x && { ...x, g: (o.V.length > 1 ? x.g : '') + vo2Bar(o), t: `${o.V.length > 1 ? '' : `Tu punto de partida, medido el ${esc(dMesL(o.l.d))}. `}${x.t}`, how: `<p>Estima cuánto oxígeno aprovecha tu cuerpo al esforzarse: más alto es mejor. Se actualiza con caminatas al aire libre que inicies en el reloj. La caminadora no cuenta.</p><p>Es una estimación, no una medición de laboratorio, y puede marcar menos de lo real. Fíjate más en si sube con los meses que en el número de un día.</p>${o.P ? '<p>La escala compara con mediciones de laboratorio en personas de tu edad y sexo, en Estados Unidos: "bajo" es el 25% más bajo y "alto", el 25% más alto.</p>' : '<p>Para compararte con gente de tu edad, completa tu año de nacimiento y sexo en Tus medidas.</p>'}` }; };

/* Resumen */
const ixBars = (D, H) => { const mx = Math.max(...D.map(x => x.v)), lo = Math.max(0, Math.min(...D.map(x => x.v)) - 20); return `<span class="h-br" role="img" aria-label="Cómo ha cambiado: ${D.map(x => `${x.l}, ${x.v}`).join('; ')}">${D.map((x, i) => `<span${i === D.length - 1 ? ' class="on"' : ''}><b class="num">${x.v}</b><i style="height:${Math.max(4, (x.v - lo) / (mx - lo || 1) * H).toFixed(0)}px"></i>${x.l}</span>`).join('')}</span>`; };
const ixHist = c => [...ixPast(4).map(x => ({ l: dShort(x.d), v: x.idx })), { l: 'Hoy', v: c.idx }];
function resumenView() {
  const c = ixNow(), D = ixHist(c), a = D[D.length - 2], x = a ? c.idx - a.v : 0, ago = ixStep() === 7 ? 'hace 7 días' : 'ayer', G = idxGain(c), N = numeros('rend', [nCarga(), nCardio(), nPulso(), nVo2()].filter(Boolean).map(q => ({ ...q, go: '#/progreso', pv: q.k === 'carga' ? 'fuerza' : 'cuerpo' })));
  return `<section class="r-1"><div class="r-ix"><span><small>Índice FIRME</small><strong class="num" style="color:${idxCol(c.idx)};font-size:${tam(String(c.idx), [118, 104, 92, 80, 70], D.length > 1 ? Math.min(D.length, innerWidth > 350 ? 5 : 4) * 37 + 12 : 0)}px">${c.idx}</strong></span>${D.length > 1 ? ixBars(D, 74) : ''}</div>
    <p class="f-bs"><b>${idxName(c.idx)}</b>${a ? x ? `, ${Math.abs(x)} ${x > 0 ? 'más' : 'menos'} que ${ago}` : `, igual que ${ago}` : '. Recién empieza'}</p>${idxGroups(c)}</section>
  ${G.length ? hSec('Lo que más te suma en 7 días', `<div class="r-ls">${G.map(g => { const h = gainHint(g.k, c); return `<p><span><b>${g.t}</b>${h ? `<small>${h}</small>` : ''}</span><em class="num">+${g.n}</em></p>`; }).join('')}</div>`) : ''}
  ${N ? hSec('Tus números', N) : ''}${ixHow()}`;
}

/* Fuerza */
const plainEx = L => [...new Map(L.filter(e => !isCardio(e) && !isTime(e)).map(e => [e.slug, e])).values()];
// Pesos que conviene cambiar la próxima vez: primero los que suben
const harder = x => isAssist(x.e) ? x.s.kg < (kgOf(x.e) || Infinity) || /^Baja la ayuda/.test(x.s.h) : /^Sube a/.test(x.s.h);
const sugs = () => once('sugs', () => { const L = plainEx(R.flatMap(r => r.ex)).map(e => ({ e, s: suggest(e) })).filter(x => x.s && !x.s.keep); return [...L.filter(harder), ...L.filter(x => !harder(x))]; });
// Un ejercicio desde la primera vez hasta ahora. Los asistidos se miden por su ayuda: ahí menos kilos es mejor.
function fzOf(slug) {
  const as = Object.values(REX).some(e => e.slug === slug && isAssist(e)), L = as ? sessionsForSlug(slug).map(s => ({ d: s.date, v: Math.max(...okSetsSlug(s, slug).map(x => +x.kg || 0)) })).sort((a, b) => a.d < b.d ? -1 : 1) : (once('fuerza', strengthHist)[slug] || []).map(x => ({ d: x.date, v: x.rm, kg: x.kg, reps: x.reps })); if (!L.length) return null;
  const f = L[0].v, l = L[L.length - 1].v, n = L.length, ch = n < 2 || !f ? null : as ? f - l : (l - f) / f * 100;
  return { slug, as, L, f, l, n, ch, up: ch === null ? -1e3 : as ? (f ? ch / f * 100 : 0) : ch };
}
function fzRow(x, mx) {
  const N = v => fmtN(Math.round(v)), one = x.ch === null, c = one ? 0 : Math.round(x.ch), good = c > 0, top = [...x.L].sort((a, b) => x.as ? a.v - b.v : b.kg - a.kg || b.reps - a.reps)[0], bw = !x.as && bLast('peso'), a = Math.min(x.f, x.l), b = Math.max(x.f, x.l), w = v => (v / mx * 100).toFixed(1);
  const sub = one ? `${x.as ? 'ayuda de ' : ''}<b>${N(x.l)} kg</b>, primera vez` : x.as ? `ayuda de ${N(x.f)} a <b>${N(x.l)} kg</b>` : `de ${N(x.f)} a <b>${N(x.l)} kg</b>`;
  return `<details class="r-fz"><summary><span><strong>${esc(exName(x.slug))}</strong><small>${sub}</small></span><i class="r-ba${x.as ? ' ay' : ''}">${one ? '' : `<i style="width:${w(a)}%"></i><u class="${good ? '' : 'no'}" style="left:${w(a)}%;width:${w(b - a)}%"></u>`}</i><em class="num${good ? ' ok' : ''}">${one ? '' : !c ? 'igual' : x.as ? `${good ? '−' : '+'}${N(Math.abs(c))} kg` : `${good ? '+' : '−'}${pct(Math.abs(c))}`}</em></summary>
    <div>${x.n > 1 ? graf(x.L.slice(-7).map(p => ({ l: dShort(p.d), v: Math.round(p.v) })), { line: 1, c: '#ff5a1f', min: 4 }) : ''}<p class="f-cn">${x.as ? `Kilos de ayuda en cada sesión: menos es mejor. Lo menos que has usado es <b>${N(top.v)} kg</b>, el ${esc(dMesL(top.d))}.` : `Lo que podrías levantar una sola vez, según tus kilos y repeticiones. Tu serie más pesada fue de <b>${fmtN(top.kg)} kg por ${top.reps}</b>, el ${esc(dMesL(top.d))}${bw ? `. Son ${fmtN(Math.round(top.kg / bw * 10) / 10)} veces tu peso` : ''}.`}</p></div></details>`;
}
function fuerzaView() {
  const all = [...new Set([...Object.keys(once('fuerza', strengthHist)), ...Object.values(REX).filter(isAssist).map(e => e.slug)])].map(fzOf).filter(Boolean).sort((a, b) => b.up - a.up), G = all.filter(x => !x.as && x.ch !== null), av = G.length ? Math.round(G.reduce((a, x) => a + x.ch, 0) / G.length) : null;
  const RP = R.filter(r => plainEx(r.ex).some(e => all.some(x => x.slug === e.slug))); if (!RP.some(r => r.id === fzR)) fzR = 'all'; // solo las rutinas con ejercicios de peso
  const inR = fzR === 'all' ? null : new Set(plainEx(RB[fzR].ex).map(e => e.slug)), L = inR ? all.filter(x => inR.has(x.slug)) : all, off = inR ? plainEx(RB[fzR].ex).filter(e => !all.some(x => x.slug === e.slug)).map(e => esc(e.name)) : [], mx = Math.max(1, ...all.map(x => Math.max(x.f, x.l)));
  const S = sugs(), acc = x => { const done = accKg(x.e.slug) === +x.s.kg; return `<p><span><b>${esc(x.e.name)}</b><small><strong>${esc(x.s.h)}.</strong> ${esc(x.s.t)}</small></span>${done ? `<em class="ok">${I.check}Listo</em>` : `<button class="r-ac" data-acc="${esc(x.e.slug)}" data-kg="${x.s.kg}">Aceptar</button>`}</p>`; };
  const C = nCarga(null, 8), mb = muscleBalance(), top = Math.max(1, ...mb.map(x => x.n)), low = [...mb].filter(x => x.n < top * 0.35).sort((a, b) => a.n - b.n).slice(0, 3).map(x => x.g.toLowerCase());
  const head = av !== null ? grande(`${av > 0 ? '+' : av < 0 ? '−' : ''}${pct(Math.abs(av))}`, '', av > 0 ? '<b>más fuerte</b> que cuando empezaste' : av < 0 ? '<b>menos</b> que cuando empezaste' : '<b>igual</b> que cuando empezaste', av > 0 ? 'var(--ok)' : 'var(--ink)') + `<p class="f-cn">Promedio de ${nMas(G.length, 'ejercicio', 'ejercicios')}, según lo que podrías levantar una sola vez.</p>`
    : C ? grande(C.v, 't', '<b>movidas</b> en los últimos 7 días') + '<p class="f-cn">Cuando repitas un ejercicio con peso verás cuánto más fuerte estás.</p>' : `<p class="f-bs"><b>Aquí verás cuánto más fuerte estás.</b> Aparece cuando marques tus primeras series con peso.</p>`;
  return `<section class="r-1">${head}</section>
  ${S.length ? hSec('Para tu próxima vez', `<div class="r-ls r-sg">${S.map(acc).join('')}</div><p class="f-cn">Al aceptar, ese peso queda puesto cuando te toque el ejercicio.</p>`) : ''}
  ${all.length ? hSec('Por ejercicio', `${RP.length > 1 ? `<div class="seg${RP.reduce((n, r) => n + r.name.length, 5) > 30 ? ' segw' : ''}" role="group" aria-label="Filtrar por rutina"><button data-pr="all" aria-pressed="${fzR === 'all'}">Todos</button>${RP.map(r => `<button data-pr="${r.id}" aria-pressed="${fzR === r.id}">${esc(r.name)}</button>`).join('')}</div>` : ''}<div>${L.slice(0, 6).map(x => fzRow(x, mx)).join('') || '<p class="f-cn">Todavía no haces estos ejercicios con peso.</p>'}</div>${L.length > 6 ? `<details class="more"><summary>${L.length === 7 ? 'Ver uno más' : `Ver los otros ${L.length - 6}`}${I.down}</summary>${L.slice(6).map(x => fzRow(x, mx)).join('')}</details>` : ''}${off.length && L.length ? `<p class="f-cn">Todavía sin peso anotado: ${yList(off)}.</p>` : ''}`) : ''}
  ${C ? hSec('Kilos que mueves', `${C.g}<p class="f-cn">${C.t}</p>`) : ''}
  ${mb.some(x => x.n) ? hSec('Músculos que trabajas', `<div class="r-mu">${mb.map(x => `<p><span>${x.g}</span>${pctBar(x.n / top, x.n < top * 0.35 ? '#767d88' : 'var(--acc)')}<small><b class="num">${fmtN(x.wk)}</b> series</small></p>`).join('')}</div><p class="f-cn">${low.length ? `<b>Te falta ${esc(yList(low))}.</b>` : '<b>Vas parejo en todo el cuerpo.</b>'} Series por semana, promedio de las últimas 4.</p>`) : ''}`;
}

/* Cuerpo */
// Grasa y masa magra de la pesa de la casa, con la misma forma que weightNow()
function medNow(k) {
  if (k === 'peso') return weightNow(); const D = HL?.D || {}, V = Object.keys(D).filter(d => D[d][k]).sort(); if (!V.length) return null;
  const r1 = v => Math.round(v * 10) / 10, avg = end => { const L = Array.from({ length: 7 }, (_, j) => D[addDays(end, j - 6)]?.[k]).filter(Boolean); return { n: L.length, v: L.length >= 3 ? L.reduce((a, b) => a + b, 0) / L.length : null }; };
  const s = { date: V[0], v: D[V[0]][k] }, l = { date: V[V.length - 1], v: D[V[V.length - 1]][k] }, z = addDays(s.date, 6), a = avg(today), b = avg(z), byAvg = !!(a.v && b.v && addDays(z, 7) <= today), tot = byAvg ? r1(r1(a.v) - r1(b.v)) : V.length > 1 ? r1(r1(l.v) - r1(s.v)) : null;
  const W = Array.from({ length: 8 }, (_, i) => { const d = addDays(today, -7 * (7 - i)); return { v: avg(d).v, l: i === 7 ? 'Hoy' : dShort(d) }; }), i = W.findIndex(x => x.v), weeks = i < 0 ? [] : W.slice(i);
  return { a, l, s, tot, byAvg, days: d7().map(d => ({ v: D[d]?.[k] ?? null, l: lHoy(d) })), weeks: weeks.filter(x => x.v).length > 1 ? weeks : [], when: l.date === today ? 'hoy' : l.date === addDays(today, -1) ? 'ayer' : 'el ' + dShort(l.date) };
}
const MED = { peso: { n: 'Peso', c: '#ff5a1f', u: 'kg', good: -1, q: '' }, grasa: { n: 'Grasa', c: '#fbbf24', u: '%', good: -1, q: ' de grasa' }, magra: { n: 'Masa magra', c: CSTEP, u: 'kg', good: 1, q: ' de masa magra' } };
const MEDHOW = {
  peso: o => `<p>De un día a otro el peso puede cambiar un kilo o más por agua, sal y comida. No es grasa. Por eso el promedio dice más que el número de un día.</p><p>${o.byAvg ? 'Lo que has bajado o subido compara tu promedio de estos 7 días con el de tus primeros 7.' : 'Por ahora, lo que has bajado o subido compara tu último pesaje con el primero, y parte puede ser agua. Desde la segunda semana compara promedios.'}</p><p>Para que se pueda comparar, pésate al despertar, después del baño, sin ropa y antes de comer.</p>${o.old?.length ? `<p>${o.old.length === 1 ? `Los ${fmtN(o.old[0].v)} kg del ${dShort(o.old[0].date)} los anotaste a mano antes de conectar la pesa. Siguen guardados, pero no los comparo` : 'Lo que anotaste a mano antes de conectar la pesa sigue guardado, pero no lo comparo'}, porque pudo ser otra pesa.</p>` : ''}`,
  grasa: () => '<p>Viene de la pesa de tu casa, que la estima pasando una corriente suave por el cuerpo. Un día suelto cambia con el agua y la comida: mira hacia dónde va en varias semanas.</p><p>Pésate siempre a la misma hora, al despertar y sin zapatos.</p>',
  magra: () => '<p>Es todo lo que no es grasa: músculo, agua, huesos y órganos. También viene de la pesa de tu casa.</p><p>Bajar de peso va bien si baja la grasa y la masa magra casi no se mueve.</p>' };
// Peso, grasa o masa magra: cada día o el promedio de cada 7 días
function nMed(k, wk) {
  const o = medNow(k), m = MED[k]; if (!o) return null; const P = wk ? o.weeks : o.days, some = P.some(x => x.v), g = goalAt(today), exp = k === 'peso' && g?.spend > g?.kcal ? Math.round((g.spend - g.kcal) * 7 / 770) / 10 : 0;
  return { k, n: m.n, v: wKg(wk && o.a.v ? o.a.v : o.l.v), g: some ? graf(P, { line: 1, c: m.c, fmt: wKg, min: 2 }) : '', o,
    t: `${!some ? (wk ? `La curva por semana aparece con el segundo promedio. ${o.a.v ? `El primero es de ${wKg(o.a.v)}${m.u === '%' ? '%' : ' kg'}.` : 'Cada uno necesita 3 mediciones en 7 días.'}` : `No hay mediciones en los últimos 7 días. La última es de ${o.when}.`) : `${m.u === '%' ? 'Porcentaje de grasa del cuerpo' : k === 'magra' ? 'Kilos sin contar la grasa' : 'Kilos'}${wk ? ', promedio de cada 7 días' : ''}.`}${exp ? ` Con tu techo de comidas se esperan cerca de ${wKg(exp)} menos por semana.` : ''}`, how: MEDHOW[k](o) };
}
function cuerpoView() {
  const wk = cuV === 'sem', L = ['peso', 'grasa', 'magra'].map(k => nMed(k, wk)).filter(Boolean), on = numOn('cuerpo', L), C = [nCardio(), vo2Full(), nPulso(), nVfc(), nPasosS(), nOxi()].filter(Boolean).map(x => ({ ...x, go: '' }));
  const top = () => { const { o, k } = on, m = MED[k], t = o.tot, from = esc(dMesL(o.s.date)); return t ? grande(`${t < 0 ? '−' : '+'}${wKg(Math.abs(t))}`, m.u === '%' ? Math.abs(t) === 1 ? 'punto' : 'puntos' : m.u, `<b>${t < 0 ? 'menos' : 'más'}${m.q}</b>${o.byAvg ? ' en promedio' : ''} desde el ${from}`, Math.sign(t) === m.good ? 'var(--ok)' : 'var(--ink)')
    : grande(wKg(o.l.v), m.u, t === null ? `<b>Tu punto de partida</b>, del ${from}` : `<b>Igual</b>${o.byAvg ? ' en promedio' : ''} que el ${from}`); };
  return `<section class="r-1">${on ? `${top()}<div class="r-nm">${numeros('cuerpo', L.map(x => ({ ...x, how: '' })))}</div><div class="seg" role="group" aria-label="Cómo ver la curva"><button data-cuv="dias" aria-pressed="${!wk}">Últimos 7 días</button><button data-cuv="sem" aria-pressed="${wk}">Por semana</button></div><details class="ixhow"><summary>Cómo leerlo</summary>${on.how}</details>` : '<p class="f-bs"><b>Aquí verás cómo cambia tu cuerpo.</b> Súbete a la pesa o anota tu peso en Tus medidas.</p>'}</section>
  ${C.length ? hSec('Tu condición', numeros('cond', C)) : ''}<div class="f-rws">${fRow('Tus medidas', 'Peso, cintura y fotos de progreso', '#/medidas')}</div>`;
}

/* Historial */
// Doce semanas de un vistazo: cada columna es una semana y cada color, un tipo de actividad. Tocar un día abre lo que hiciste; si fueron varias cosas, las lista debajo
let heatSel = null;
function heat() {
  const W = weeksMon(12), M = W.map((w, i) => i === 0 || w.a.getMonth() !== W[i - 1].a.getMonth() ? cap(dfmt(w.a, { month: 'short' }).replace('.', '')) : ''), D = W.map(w => Array.from({ length: 7 }, (_, j) => addDays(w.A, j)));
  const cell = d => { const A = actsOn(d), i = `<i class="${d > today ? 'f' : ''}${d === (heatSel || today) ? ' on' : ''}"${A.length ? ` style="background:${actCol(A[0])}"` : ''}>${A.length ? actIco(A[0]) : ''}</i>`; return A.length ? `<button ${A.length > 1 ? `data-hday="${d}" aria-expanded="${heatSel === d}"` : `data-go="${esc(actGo(A[0]))}"`} aria-label="${esc(`${fmtD(d)}: ${A.map(actName).join(' y ')}`)}">${i}</button>` : i; };
  return `<div class="heat" role="group" aria-label="Tus últimas 12 semanas"><span></span>${M.map(m => `<small>${m}</small>`).join('')}${['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((n, j) => `<small>${n}</small>${D.map(w => cell(w[j])).join('')}`).join('')}</div>
    ${calLg(D.flat().flatMap(actsOn))}${heatSel && actsOn(heatSel).length ? `<div class="hsel">${actsOn(heatSel).map(actRow).join('')}</div>` : ''}`;
}
// Cada sesión como su barra: un disco por ejercicio, más alto mientras más kilos moviste
function sesCards(L) {
  const X = L.map(s => { const D = discos(s), v = vol(s); return { s, D, v, kg: v.v >= 100 }; }), mx = Math.max(1, ...X.filter(x => x.kg).flatMap(x => x.D.map(d => d.v))), mr = Math.max(1, ...X.filter(x => !x.kg).flatMap(x => x.D.map(d => d.v)));
  return X.map(({ s, D, v, kg }) => { const [a, b] = sesTot(D, v); return `<button data-go="#/sesion/${esc(s.id)}" style="--rc:${rColor(s.r)}">${barra(D, 0, 0, kg ? mx : mr)}<b class="num">${a} ${kg ? 't' : b.replace('minutos de cardio', 'min').replace('minuto de cardio', 'min').replace('repeticiones', 'reps').replace('segundos', 's')}</b><small>${esc(rName(s.r, s.name))}</small><small>${esc(s.date === today ? 'Hoy' : dMes(s.date))}</small></button>`; }).join('');
}
// Todo lo que has hecho, por tipo. Las sesiones van como barras; las salidas y el cardio, en lista
function actList(n) {
  const L = [...new Set([...started().map(s => s.date), ...(HL?.W || []).map(w => w.date)])].sort().reverse().flatMap(d => [...actsOn(d), ...cardIn(d)]), N = {}; L.forEach(a => { N[actK(a)] = (N[actK(a)] || 0) + 1; });
  const ks = Object.keys(AK).filter(k => N[k]), f = N[actF] ? actF : ks[0], F = L.filter(a => actK(a) === f), S = f === 'gym' ? F.filter(a => a.s).map(a => a.s) : [], rest = f === 'gym' ? F.filter(a => !a.s) : F, more = (k, h) => k > 0 ? `<details class="more"><summary>${k === 1 ? 'Ver una anterior' : `Ver ${k} anteriores`}${I.down}</summary>${h()}</details>` : '';
  if (!ks.length) return hSec('Tus actividades', '<p class="f-cn">Aún no hay actividades. Aparecen al marcar tu primera serie o al llegar una salida de tu reloj.</p>');
  return hSec('Tus actividades', `${ks.length > 1 ? `<div class="akt" role="group" aria-label="Ver solo un tipo" style="grid-template-columns:repeat(${ks.length},minmax(0,1fr))">${ks.map(k => `<button data-akf="${k}" aria-pressed="${f === k}" style="--k:${AK[k][1]}">${AK[k][2]}<b>${N[k]}</b><small>${AK[k][0]}</small></button>`).join('')}</div>` : ''}
    ${S.length ? `<div class="r-ss">${sesCards(S.slice(0, n))}</div>${more(S.length - n, () => `<div class="r-ss">${sesCards(S.slice(n, 300))}</div>`)}<p class="f-cn">Un disco por ejercicio, más alto mientras más moviste. Toca una sesión para verla.</p>` : ''}${rest.length ? `<div class="r-ac2">${rest.slice(0, n).map(actRow).join('')}</div>${more(rest.length - n, () => rest.slice(n, 300).map(actRow).join(''))}` : ''}`);
}
function historialView() {
  const S = started(), W0 = weeksMon(12)[0].A, days = new Set(S.filter(s => s.date >= W0).map(s => s.date)).size, dates = [...new Set(S.map(s => s.date))], gaps = dates.slice(1).map((d, i) => dayN(d) - dayN(dates[i])).slice(-20), since = dates.length ? dayN(today) - dayN(dates[dates.length - 1]) : null, ms = monthN(), st = weekStreak(), av = gaps.length > 2 ? fmtN(Math.round(gaps.reduce((x, y) => x + y, 0) / gaps.length * 10) / 10) : '';
  return `<section class="r-1">${grande(String(days), '', `<b>${days === 1 ? 'día entrenado' : 'días entrenados'}</b> en 12 semanas${since === null ? '' : `. ${since === 0 ? 'Hoy entrenaste' : `El último fue ${since === 1 ? 'ayer' : `hace ${since} días`}`}`}`)}${heat()}</section>
  <div class="f-est r-es"><span><b class="num">${ms}</b><small>este mes</small></span><span><b class="num">${st} sem.</b><small>de racha</small></span>${av ? `<span><b class="num">${av} días</b><small>entre sesiones</small></span>` : ''}</div>
  ${actList(8)}<div class="f-rws">${fRow('Cambios recientes', 'Lo que has editado en tus rutinas y tus pesos', '#/historial')}</div>`;
}
const proSeg = () => `<div class="seg f-top" role="group" aria-label="Qué quieres ver">${PV.map(([k, n]) => `<button data-pv="${k}" aria-pressed="${proV === k}">${n}</button>`).join('')}</div>`;
function progress() {
  tab('n-pro'); dock();
  VIEW.html = `${proSeg()}${{ resumen: resumenView, fuerza: fuerzaView, cuerpo: cuerpoView, historial: historialView }[proV]()}`;
}
// Un día de la semana: puedo ir o no voy. Qué rutina toca lo decide forecast().
function diaPlan(wd) {
  if (!R.length) { toast('Primero crea una rutina en este grupo'); return; } if (PLAN[wd]) delete PLAN[wd]; else PLAN[wd] = R[0].id;
  cacheState(); enqueue('plan:' + wd, 'PUT', '/plan', { weekday: wd, routine_id: PLAN[wd] || null }); rerender();
}
function plan() {
  tab('n-rut'); dock(); const FC = forecast(14), on = Object.values(PLAN).some(Boolean), nextOf = wd => Object.keys(FC).sort().find(ds => pd(ds).getDay() === wd);
  VIEW.html = `${rutSeg(true)}<section class="h-wk p-cal">${weekStrip(null, true)}</section>
  <section class="h-sec"><h2>Días que puedes ir</h2><div class="p-7">${[1, 2, 3, 4, 5, 6, 0].map(d => { const ok = !!PLAN[d], r = ok && FC[nextOf(d)]; return `<button data-pday="${d}" aria-pressed="${ok}" aria-label="${DL[d]}: ${ok ? `puedes ir${r ? `, toca ${esc(r.name)}` : ''}` : 'no vas'}"><b>${DN[d]}</b><i${r ? ' style="background:var(--acc)"' : ''}></i></button>`; }).join('')}</div>
  <p class="f-cn">${on ? 'Toca un día para cambiarlo.' : 'No tienes días marcados: toca los que puedes ir.'} Entre una rutina y otra dejo un día de descanso, y te toca la que llevas más tiempo sin hacer.</p></section>
  <details class="ixhow"><summary>Cómo sugiero el peso</summary><p>Uso progresión doble en el rango de repeticiones de cada ejercicio (por defecto 15 a 20). Si en la sesión anterior llegaste al máximo de repeticiones en todas las series, te sugiero subir 2,5 kg (o 5 kg si ya pasas de 30 kg). Si una serie quedó 3 repeticiones bajo el mínimo, te sugiero bajar.</p><p>En los ejercicios asistidos es al revés: menos ayuda significa más difícil.</p></details>`;
}

/* ---------- configurador ---------- */
function config() {
  tab('n-rut'); dock();
  VIEW.html = `${back('#/rutinas', 'Rutinas')}<h1>Configurar rutinas</h1><p class="lead">Crea, ordena y edita tus rutinas</p>
  ${R.map((r, i) => `<div class="cfgrow"><button class="main" data-go="#/config/${r.id}"><span class="sw" style="--sc:${r.color};width:14px;height:40px;border-radius:6px;border:0"></span><span><b>${esc(r.name)}</b><span class="small">${r.ex.length} ejercicios</span></span></button>
    <button class="ib" data-rmove="${r.id}" data-d="-1" aria-label="Subir ${esc(r.name)}" ${i === 0 ? 'disabled' : ''}>${I.up}</button><button class="ib" data-rmove="${r.id}" data-d="1" aria-label="Bajar ${esc(r.name)}" ${i === R.length - 1 ? 'disabled' : ''}>${I.dn}</button></div>`).join('')}
  <div class="row2"><button class="primary" id="newr" style="flex:none;padding:0 18px">${I.plus} Nueva rutina</button></div>`;
}
function configRoutine(r) {
  tab('n-rut');
  VIEW.html = `${back('#/config', 'Configurar')}<h1>${esc(r.name)}</h1><p class="lead">Datos de la rutina y sus ejercicios</p>
  <div class="form card"><label>Nombre<input id="rn" value="${esc(r.name)}" data-rf="name" maxlength="40"></label><label>Descripción<input id="rs" value="${esc(r.sub || '')}" data-rf="sub" maxlength="80" placeholder="Por ejemplo: pecho, hombro y tríceps"></label>
  <label>Color<span class="swatches">${COLORS.map(c => `<button class="sw" style="--sc:${c}" data-rcolor="${c}" aria-label="Color ${c}" aria-pressed="${r.color === c}"></button>`).join('')}</span></label></div>
  <h2>Ejercicios (${r.ex.length})</h2>
  ${r.ex.map((e, i) => `<div class="cfgrow"><button class="main" data-go="#/config/${r.id}/ej/${e.id}">${thumb(e.slug)}<span><b>${esc(e.name)}<span class="kindtag">${KIND[e.kind]}</span></b><span class="small">${target(e)}</span></span></button>
    <button class="ib" data-emove="${e.id}" data-d="-1" aria-label="Subir" ${i === 0 ? 'disabled' : ''}>${I.up}</button><button class="ib" data-emove="${e.id}" data-d="1" aria-label="Bajar" ${i === r.ex.length - 1 ? 'disabled' : ''}>${I.dn}</button></div>`).join('') || '<div class="card mute">Todavía no tiene ejercicios.</div>'}
  <div class="row2"><button class="ghostbtn" id="delr" style="color:#f87171">${I.trash} Eliminar rutina</button></div>`;
  dock(`<button class="primary" data-go="#/elegir/${r.id}">${I.plus} Agregar ejercicios</button>`);
}
function configExercise(r, e) {
  tab('n-rut'); dock();
  const c = C(e);
  VIEW.html = `${back('#/config/' + r.id, r.name)}<h1>${esc(e.name)}</h1><p class="lead">MoveKit: ${esc(c.n)}</p>
  <div class="form card">
    <label>Nombre que ves en la rutina<input id="en" value="${esc(e.name)}" data-ef="name" maxlength="60"></label>
    <label>Tipo<select id="ek" data-ef="kind">${Object.entries(KIND).map(([k, v]) => `<option value="${k}" ${e.kind === k ? 'selected' : ''}>${v}${k === 'asistida' ? ' (el peso es la ayuda)' : k === 'cardio' ? ' (minutos y km)' : k === 'tiempo' ? ' (segundos por serie)' : ''}</option>`).join('')}</select></label>
    ${isCardio(e) ? `<div class="grid3"><label>Minutos<input id="emin" inputmode="decimal" pattern="[0-9]*[.,]?[0-9]*" enterkeyhint="done" autocomplete="off" value="${esc(dc(e.target_min))}" data-ef="target_min"></label><label>Kilómetros<input id="ekm" inputmode="decimal" pattern="[0-9]*[.,]?[0-9]*" enterkeyhint="done" autocomplete="off" value="${esc(dc(e.target_km))}" data-ef="target_km"></label><span></span></div>`
    : `<div class="grid3"><label>Series<input id="es" inputmode="numeric" pattern="[0-9]*" enterkeyhint="done" autocomplete="off" value="${esc(e.sets)}" data-ef="sets"></label>${isTime(e) ? `<label>Segundos<input id="esec" inputmode="numeric" pattern="[0-9]*" enterkeyhint="done" autocomplete="off" value="${esc(e.target_sec ?? 30)}" data-ef="target_sec"></label><span></span>` : `<label>Reps mín.<input id="elo" inputmode="numeric" pattern="[0-9]*" enterkeyhint="done" autocomplete="off" value="${esc(e.rep_lo)}" data-ef="rep_lo"></label><label>Reps máx.<input id="ehi" inputmode="numeric" pattern="[0-9]*" enterkeyhint="done" autocomplete="off" value="${esc(e.rep_hi)}" data-ef="rep_hi"></label>`}</div>
       <label>${isAssist(e) ? 'Ayuda para la primera vez (kg)' : 'Peso para la primera vez (kg)'}<input id="ekg" inputmode="decimal" pattern="[0-9]*[.,]?[0-9]*" enterkeyhint="done" autocomplete="off" value="${esc(dc(e.target_kg))}" data-ef="target_kg" placeholder="Después, el último que hiciste"></label>`}
    <label>Nota<textarea id="enote" data-ef="note" maxlength="200" placeholder="Por ejemplo: asiento en la posición 4">${esc(e.note || '')}</textarea></label>
  </div>
  <div class="row2"><button class="ghostbtn" data-go="#/ficha/${r.id}/${e.slug}">Ver ficha del ejercicio</button><button class="ghostbtn" id="dele" data-e="${e.id}" style="color:#f87171">${I.trash} Quitar de la rutina</button></div>
  <p class="small" style="margin-top:14px">Los cambios se guardan solos. Tu historial de este ejercicio se mantiene aunque lo quites.</p>`;
}
const EQF = ['Todos', 'Máquina', 'Polea', 'Mancuerna', 'Barra', 'Peso corporal', 'Kettlebell', 'Banda elástica', 'Cardio'];
function picker(r) {
  tab('n-rut');
  const mus = [...new Set(CAT.flatMap(x => x.p))].sort();
  const hoy = pick.mode === 'hoy';
  VIEW.html = `${back(hoy ? '#/rutina/' + r.id : '#/config/' + r.id, 'Volver', hoy ? 'Agregar a tu sesión' : 'Agregar ejercicios')}
  <div class="search"><input id="q" type="search" placeholder="Buscar entre ${CAT.length} ejercicios" value="${esc(pick.q)}" autocomplete="off" aria-label="Buscar ejercicio">
  <div class="seg" role="group" aria-label="Equipo">${EQF.map(x => `<button data-eq="${esc(x)}" aria-pressed="${pick.eq === x}">${esc(x)}</button>`).join('')}</div>
  <select id="mus" aria-label="Músculo principal"><option value="">Todos los músculos</option>${mus.map(m => `<option ${pick.mus === m ? 'selected' : ''}>${esc(m)}</option>`).join('')}</select></div>
  <div id="plist"></div>`;
  dock(`<button class="primary" data-go="${hoy ? '#/rutina/' : '#/config/'}${r.id}">Listo · volver a ${esc(r.name)}</button>`);
  pickList(r);
}
function pickList(r) {
  const q = norm(pick.q).split(/\s+/).filter(Boolean), inR = new Set((pick.mode === 'hoy' ? xs(r) : r.ex).map(e => e.slug));
  const res = CAT.filter(x => (pick.eq === 'Todos' || (pick.eq === 'Cardio' ? x.mp.includes('Cardio') : x.eq.includes(pick.eq))) && (!pick.mus || x.p.includes(pick.mus)) && (!q.length || q.every(w => hay(x).includes(w))));
  if (q.length) { const score = x => { const n = norm(x.n), en = norm(x.en); return q.every(w => n.startsWith(w) || n.includes(' ' + w)) ? 0 : q.every(w => n.includes(w)) ? 1 : q.every(w => en.includes(w)) ? 2 : 3; }; res.sort((a, b) => score(a) - score(b)); }
  $('plist').innerHTML = `<p class="count">${res.length} ejercicios</p>${res.slice(0, pick.n).map(x => `<div class="pick"><button class="main" data-go="#/ficha/${r.id}/${x.s}">${thumb(x.s)}<span><b>${esc(x.n)}</b><span class="small">${esc([x.p.join(', '), x.eq.join(', ')].filter(Boolean).join(' · '))}</span></span></button>
    <button class="add${inR.has(x.s) ? ' done' : ''}" data-add="${x.s}" aria-label="${inR.has(x.s) ? 'Ya está; agregar otra vez' : pick.mode === 'hoy' ? 'Agregar a la sesión de hoy' : 'Agregar a ' + esc(r.name)}">${inR.has(x.s) ? I.check : I.plus}</button></div>`).join('')}
    ${res.length > pick.n ? `<button class="ghostbtn" id="more" style="width:100%;margin-top:6px">Mostrar más (${res.length - pick.n})</button>` : ''}`;
}
function ficha(r, slug) {
  tab('n-rut');
  const x = CB[slug]; if (!x) { go('#/elegir/' + r.id); return; }
  const hoy = pick.mode === 'hoy', inR = (hoy ? xs(r) : r.ex).some(e => e.slug === slug);
  VIEW.html = `${back((hoy ? '#/hoy/' : '#/elegir/') + r.id, 'Ejercicios')}<h1>${esc(x.n)}</h1><p class="lead">${esc(x.en)}</p>
  <div class="media"><video class="mk" data-src="${PREVIEW(slug)}" poster="${POSTER(slug)}" playsinline muted loop preload="none" aria-label="Video de ${esc(x.n)}"></video><div class="mch">${x.p.slice(0, 2).map(m => `<span>${esc(m)}</span>`).join('')}</div><a href="https://movekit.com/exercises/${slug}" target="_blank" rel="noopener">Ver técnica ↗</a></div>
  ${x.desc ? `<p class="desc">${esc(x.desc)}</p>` : ''}
  <div class="facts"><div><span>Equipo</span>${esc(x.eq.join(', ') || '—')}</div><div><span>Nivel</span>${esc(x.d || '—')}${x.u ? ' · unilateral' : ''}</div></div>${musclesHtml(x, true)}`;
  dock(`<button class="primary" data-add="${slug}" data-back="1">${hoy ? (inR ? 'Agregar otra vez a hoy' : 'Agregar a la sesión de hoy') : (inR ? 'Agregar otra vez a ' : 'Agregar a ') + esc(r.name)}</button>`);
  watchVideos();
}
/* ---------- músculos: qué son y para qué sirven ---------- */
const MUS = {
  'Pecho': 'Pectorales, en la parte delantera del torso. Empujan los brazos hacia adelante y los juntan, como al hacer una flexión o un press.',
  'Espalda': 'Dorsales y músculos de la espalda media. Tiran de los brazos hacia abajo y hacia atrás, como al hacer una dominada o un remo.',
  'Zona lumbar': 'Músculos a los lados de la columna, abajo. Mantienen la espalda recta y la estiran al levantarte desde una flexión del tronco.',
  'Trapecio': 'Músculo en forma de rombo entre el cuello y la espalda alta. Sube y junta los hombros y estabiliza las escápulas.',
  'Hombros': 'Deltoides, que cubren la articulación del hombro. Levantan el brazo hacia adelante, hacia el lado y hacia atrás.',
  'Bíceps': 'Parte delantera del brazo. Doblan el codo y giran el antebrazo con la palma hacia arriba.',
  'Tríceps': 'Parte trasera del brazo. Estiran el codo, como al empujar o al bajar en un fondo.',
  'Antebrazos': 'Entre el codo y la muñeca. Dan fuerza de agarre y mueven la muñeca.',
  'Core': 'Abdominales, oblicuos y la faja profunda del tronco. Estabilizan la columna y transmiten fuerza entre piernas y brazos.',
  'Glúteos': 'Glúteo mayor, medio y menor, en la cadera. Extienden la cadera al pararte o subir, y abren la pierna hacia el lado.',
  'Cuádriceps': 'Parte delantera del muslo. Estiran la rodilla, como al pararte desde una sentadilla o en la extensión de piernas.',
  'Isquiotibiales': 'Parte trasera del muslo. Doblan la rodilla y ayudan a extender la cadera.',
  'Aductores': 'Cara interna del muslo. Juntan las piernas y estabilizan la cadera.',
  'Pantorrillas': 'Gemelos y sóleo, en la parte trasera de la pierna. Te ponen en puntas de pie e impulsan al caminar y correr.',
  'Tibial anterior': 'Parte delantera de la canilla. Levanta la punta del pie y ayuda a frenar al caminar.',
  'Cuello': 'Músculos que sostienen y mueven la cabeza.',
};
function musclesIn(c) {
  const row = (m, main) => `<div class="mus"><b>${esc(m)}${main ? '' : ' <span>apoyo</span>'}</b><p>${esc(MUS[m] || '')}</p></div>`;
  return `${c.p?.length ? `<h4>Principales</h4>${c.p.map(m => row(m, true)).join('')}` : ''}${c.sm?.length ? `<h4>Secundarios: ayudan y estabilizan</h4>${c.sm.map(m => row(m, false)).join('')}` : ''}`;
}
const musclesHtml = (c, open) => { const h = musclesIn(c); return h && `<details class="muscles"${open ? ' open' : ''}><summary>Qué músculos trabajas</summary>${h}</details>`; };
/* ---------- ejercicios similares ---------- */
// Mismo patrón de movimiento y al menos un músculo principal en común; primero los más parecidos
function similar(slug) {
  const e = CB[slug]; if (!e) return [];
  const n = (a, b) => a.filter(x => b.includes(x)).length, J = (a, b) => (a.length || b.length) ? n(a, b) / new Set([...a, ...b]).size : 1;
  const GYM = ['Máquina', 'Polea', 'Barra', 'Mancuerna', 'Banco', 'Kettlebell', 'Disco', 'Landmine', 'Rack de sentadillas', 'Barra de dominadas', 'Barras paralelas'], gym = x => x.eq.some(q => GYM.includes(q)) ? 1 : 0;
  // Puntaje 0 a 10,5: patrón de movimiento, músculos principales y secundarios (cuánto coinciden, no solo si coinciden),
  // equipo, si es a una mano/pierna, nivel, y si es de gimnasio como el original
  const score = x => 3 * J(x.mp, e.mp) + 3 * J(x.p, e.p) + J(x.sm, e.sm) + 1.5 * (n(x.eq, e.eq) ? 1 : 0) + 0.5 * (x.u === e.u) + 0.5 * (x.d === e.d) + (gym(x) === gym(e));
  return CAT.filter(x => x.s !== slug && n(x.mp, e.mp) && n(x.p, e.p)).map(x => [x, score(x)])
    .sort((a, b) => b[1] - a[1] || a[0].n.localeCompare(b[0].n, 'es'))
    .map(([x, sc]) => { x._pct = Math.min(99, Math.round(sc / 10.5 * 100));
      x._why = [J(x.p, e.p) === 1 ? 'mismos músculos' : 'músculos en común', n(x.eq, e.eq) ? 'mismo equipo' : 'otro equipo'].join(' · '); return x; });
}
let simEq = 'Todos';
function simView(r, i) {
  tab('n-rut');
  const e = xs(r)[i], c = C(e), L = similar(e.slug), eqs = ['Todos', ...new Set(L.flatMap(x => x.eq))];
  if (!eqs.includes(simEq)) simEq = 'Todos';
  const res = L.filter(x => simEq === 'Todos' || x.eq.includes(simEq));
  VIEW.html = `${back(`#/ej/${r.id}/${i}`, e.name)}<h1>Similares</h1>
  <p class="lead">Ejercicios que trabajan lo mismo que <b>${esc(e.name)}</b>${c.mp.length ? ` (${esc(c.mp.join(', ').toLowerCase())}, ${esc(c.p.join(', ').toLowerCase())})` : ''}. Están ordenados del más recomendado al menos: los primeros se parecen más. Toca uno para verlo y usarlo.</p>
  ${L.length ? `<div class="seg" role="group" aria-label="Equipo" style="margin-bottom:12px">${eqs.map(x => `<button data-simeq="${esc(x)}" aria-pressed="${simEq === x}">${esc(x)}</button>`).join('')}</div>` : ''}
  <p class="count">${res.length} ejercicios</p>
  ${res.map((x, k) => `<div class="pick rank"><span class="rk${k < 3 ? ' top' : ''}">${k + 1}</span><button class="main" data-go="#/simver/${r.id}/${i}/${x.s}">${thumb(x.s)}<span><b>${esc(x.n)}</b><span class="small">${esc(x.eq.join(', ') || 'Sin equipo')} · ${esc(x._why)}</span><span class="pct"><i style="width:${x._pct}%"></i></span><span class="small">${x._pct}% parecido${k === 0 ? ' · el más recomendado' : ''}</span></span></button></div>`).join('') || '<p class="mute">No encontré ejercicios parecidos en MoveKit.</p>'}`;
  dock(`<button class="secondary" data-go="#/ej/${r.id}/${i}">Volver al ejercicio</button>`);
}
function simFicha(r, i, slug) {
  tab('n-rut');
  const e = xs(r)[i], x = CB[slug]; if (!x || !e) { go(`#/ej/${r.id}/${i}`); return; }
  VIEW.html = `${back(`#/sim/${r.id}/${i}`, 'Similares')}<h1>${esc(x.n)}</h1><p class="lead">En lugar de ${esc(e.name)}</p>
  <div class="media"><video class="mk" data-src="${PREVIEW(slug)}" poster="${POSTER(slug)}" playsinline muted loop preload="none" aria-label="Video de ${esc(x.n)}"></video><div class="mch">${x.p.slice(0, 2).map(m => `<span>${esc(m)}</span>`).join('')}</div><a href="https://movekit.com/exercises/${slug}" target="_blank" rel="noopener">Ver técnica ↗</a></div>
  ${x.desc ? `<p class="desc">${esc(x.desc)}</p>` : ''}
  <div class="facts"><div><span>Equipo</span>${esc(x.eq.join(', ') || '—')}</div><div><span>Nivel</span>${esc(x.d || '—')}${x.u ? ' · unilateral' : ''}</div></div>${musclesHtml(x, true)}`;
  dock(`<button class="primary" data-swapto="${slug}">${I.swap} Usar este ejercicio</button>`);
  watchVideos();
}
// Elegir entre varias opciones: devuelve el índice elegido o null
function optsBox(msg, opts, lines = []) {
  return ask(`<h3>${esc(msg)}</h3>${lines.length ? `<ul class="modl">${lines.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}${opts.map((o, k) => `<button class="f-btn ${k ? 'g' : 'p'}" data-ask="${k}">${esc(o)}</button>`).join('')}<button class="f-btn n" data-ask="x">Cancelar</button>`, msg);
}
// Pregunta en una hoja. Devuelve el número de la opción, o null si se cierra sin elegir
function ask(h, label) {
  return new Promise(res => { const d = sheet(h, 'alertdialog'); d.setAttribute('aria-label', label); onSheetOff = () => res(null); d.querySelector('[data-ask]')?.focus({ preventScroll: true });
    d.addEventListener('click', ev => { const b = ev.target.closest('[data-ask]'); if (!b) return; ev.stopPropagation(); onSheetOff = null; sheetOff(); const k = b.dataset.ask; res(k === 'x' ? null : +k); }); });
}
// Tipo al reemplazar: solo es asistida (el peso es la ayuda) si el nuevo también lo es. Los fondos cuentan, porque se pueden hacer en la máquina asistida.
const ASSISTED = /assisted|^parralel-bar-dips$/;
const kindFor = (e, slug, cardio) => cardio ? 'cardio' : ASSISTED.test(slug) ? 'asistida' : e.kind === 'cardio' || e.kind === 'asistida' ? 'fuerza' : e.kind;
const kgFor = slug => { const l = lastFor(slug, '9999'); const d = l ? okSetsSlug(l, slug).filter(y => y.kg !== '' && y.kg != null) : []; return d.length ? d[d.length - 1].kg : ''; };
function swapToday(r, i, slug) {
  const e = xs(r)[i], x = CB[slug], s = getS(r), cardio = x.mp.includes('Cardio'), kg = kgFor(slug);
  let key = 'x-' + slug, n = 2; while (s.ex[key]) key = `x-${slug}-${n++}`;
  const ids = xs(r).map(y => y.id); ids.splice(i, 1, key);
  s.ex[key] = cardio ? [{ slug, minutes: e.target_min || 15, km: '', ok: false }] : Array.from({ length: isCardio(e) ? 3 : e.sets || 3 }, (_, j) => ({ slug, reps: '', kg: kgSet({ slug, target_kg: kg }, j), seconds: '', ok: false }));
  setDayOrder(s.id, ids); setDaySwap(s.id, e.id, key);
  if (s.done && modR !== r.id) s.done = false; saveSession(s); toast(`Hoy haces ${x.n} en lugar de ${e.name}`);
  go(modR === r.id ? '#/rutina/' + r.id : `#/ej/${r.id}/${Math.max(0, xs(r).findIndex(y => y.id === key))}`);
}
const markAsked = r => localStorage.setItem(ASKED, JSON.stringify({ [sid(today, r.id)]: todayMods(r).sig }));
// La pregunta única. Devuelve false si se arrepiente y quiere volver a la sesión.
async function askMods(r) {
  const M = todayMods(r), id = sid(today, r.id); let ok = {}; try { ok = JSON.parse(localStorage.getItem(ASKED) || '{}'); } catch (e) {}
  if (!M.n || ok[id] === M.sig) return true;
  const again = M.swaps.some(v => R.some(q => q.ex.some(y => y.slug === v.e.slug && y !== v.e)));
  const lines = [...M.added.map(e => 'Agregaste ' + e.name), ...M.swaps.map(v => `Cambiaste ${v.e.name} por ${v.x.name}`), ...M.removed.map(e => 'Quitaste ' + e.name), ...(M.order ? ['Cambiaste el orden'] : [])];
  const k = await optsBox('¿Estos cambios son solo para hoy o para todas las que vienen?', ['Solo para hoy', 'Para todas las que vienen', ...(again ? ['Para todas, y también en tus otras rutinas'] : [])], lines);
  if (k === null) return false;
  r = RB[r.id]; if (!r) return true;
  if (k) keepMods(r, k === 2); else markAsked(r);
  return true;
}
// Pasa los cambios de hoy a la rutina. Todo va por la cola, así que también sirve sin señal. Las series de hoy se conservan.
function keepMods(r, everywhere) {
  const M = todayMods(r), s = getS(r), L = xs(r), to = {}, w = { ...(daySwaps()[s.id] || {}) }, left = {};
  const put = (e, slug, name, kind, kg) => saveExercise(e, { slug, name, kind: kindFor(e, slug, kind === 'cardio'), target_kg: kg === '' || kg == null ? null : +kg, target_min: kind === 'cardio' ? e.target_min ?? 15 : e.target_min, note: '' }, 0);
  const park = (k, slug) => { const a = (s.ex[k] || []).filter(x => x.ok); if (k in s.ex) delete s.ex[k]; if (!a.length) return; let q = 'x-' + slug, n = 2; while (s.ex[q]) q = `x-${slug}-${n++}`; s.ex[q] = a; left[q] = '-'; }; // series hechas antes de quitarlo o cambiarlo
  M.swaps.forEach(({ e, x }) => {
    const old = e.slug, sets = s.ex[x.id]; delete s.ex[x.id]; park(e.id, old); s.ex[e.id] = sets; to[x.id] = e.id;
    const twins = everywhere ? R.flatMap(q => q.ex.filter(y => y.slug === old && y !== e)) : [];
    put(e, x.slug, x.name, x.kind, x.target_kg); twins.forEach(y => put(y, x.slug, x.name, x.kind, x.target_kg)); delete REX[x.id];
  });
  M.removed.forEach(e => { park(e.id, e.slug); clearTimeout(WAIT['ex' + e.id]?.t); delete WAIT['ex' + e.id]; r.ex = r.ex.filter(y => y !== e); delete REX[e.id]; enqueue('exdel:' + e.id, 'DELETE', '/exercises/' + e.id); });
  M.added.forEach((x, i) => {
    const id = 'e' + Date.now().toString(36) + i + Math.random().toString(36).slice(2, 7), cardio = x.kind === 'cardio', a = s.ex[x.id];
    const body = { slug: x.slug, name: x.name, kind: x.kind, sets: cardio ? 1 : a.length, rep_lo: 15, rep_hi: 20, target_kg: num(x.target_kg), target_min: cardio ? num(a[0]?.minutes) ?? 15 : null };
    s.ex[id] = a; delete s.ex[x.id]; delete REX[x.id]; to[x.id] = id;
    const e = { id, routine_id: r.id, position: r.ex.length, note: '', target_km: null, target_sec: null, ...body }; REX[id] = e; r.ex.push(e);
    enqueue('exadd:' + id, 'POST', `/routines/${r.id}/exercises`, { id, ...body });
  });
  // Ejercicios intermedios de un reemplazo doble y extras quitados: quedan ocultos solo si tienen series hechas
  Object.keys(w).filter(k => k.startsWith('x-') && s.ex[k]).forEach(k => { if (s.ex[k].some(x => x.ok)) left[k] = '-'; else { delete s.ex[k]; delete REX[k]; } });
  const o = daySwaps(); o[s.id] = left; localStorage.setItem(SWAP, JSON.stringify(o)); setDayOrder(s.id, null);
  { const q = queue(); delete q['eorder:' + r.id]; setQueue(q); }
  later('ord' + r.id, 20, () => enqueue('eorder:' + r.id, 'PUT', `/routines/${r.id}/order`, { ids: r.ex.map(e => e.id) }));
  const ids = L.map(e => to[e.id] || e.id), at = e => { const i = ids.indexOf(e.id); return i < 0 ? 1e3 : i; };
  r.ex.sort((a, b) => at(a) - at(b)); r.ex.forEach((e, k) => e.position = k); saveSession(s);
}
async function swapTo(r, i, slug) {
  const e = xs(r)[i], x = CB[slug], s = getS(r), cardio = x.mp.includes('Cardio');
  if (liveR() === r || isStarted(s) || modR === r.id) { swapToday(r, i, slug); return; } // en plena sesión no se pregunta: se decide al terminar
  const others = e.extra ? [] : R.flatMap(q => q.ex.filter(y => y.slug === e.slug && y !== e));
  const opts = ['Solo hoy'].concat(e.extra ? [] : ['En ' + r.name + ' desde ahora']).concat(others.length ? [`En todas las rutinas (${others.length + 1})`] : []);
  const k = await optsBox(`¿Dónde reemplazo ${e.name} por ${x.n}?`, opts); if (k === null) return; let target = e.id;
  if (k === 0) {
    swapToday(r, i, slug); markAsked(r); return;
  } else {
    const list = k === 2 ? [e, ...others] : [e], kg = kgFor(slug);
    list.forEach(y => { saveExercise(y, { slug, name: x.n, kind: kindFor(y, slug, cardio), target_kg: kg === '' ? null : +kg, note: '' }, 0);
      const ts = SES[sid(today, y.routine_id)]; if (ts && ts.ex[y.id]) { ts.ex[y.id].forEach((z, j) => { if (!z.ok) { z.slug = slug; if (kg !== '') z.kg = kgSet(y, j); } }); saveSession(ts); } });
    toast(k === 2 ? `Reemplazado en ${list.length} rutinas` : `Reemplazado en ${r.name}`);
  }
  go(`#/ej/${r.id}/${Math.max(0, xs(r).findIndex(y => y.id === target))}`);
}
function history() {
  tab('n-pro'); dock();
  VIEW.html = `${back('#/progreso', 'Rendimiento')}<h1>Cambios recientes</h1><p class="lead">Lo que has guardado y editado, de lo más nuevo a lo más viejo</p><div class="card" id="chg"><span class="mute">Cargando…</span></div>`;
  const L = { 'session.save': 'Guardaste una sesión', 'exercise.update': 'Cambiaste un ejercicio', 'exercise.add': 'Agregaste un ejercicio', 'exercise.remove': 'Quitaste un ejercicio', 'exercise.order': 'Reordenaste ejercicios', 'routine.create': 'Creaste una rutina', 'routine.update': 'Editaste una rutina', 'routine.archive': 'Eliminaste una rutina', 'plan.update': 'Cambiaste el plan semanal', 'session.delete': 'Borraste una sesión', 'food.save': 'Anotaste una comida', 'food.delete': 'Quitaste una comida', 'food.photo': 'Calculaste la foto de un plato', 'menu.add': 'Agregaste una comida a tu lista', 'fact.save': 'Guardaste un dato de tus comidas', 'fact.delete': 'Borraste un dato de tus comidas' };
  api('GET', '/changes?limit=60').then(d => { const el = $('chg'); if (!el) return; el.innerHTML = d.changes.map(c => { let p = {}; try { p = JSON.parse(c.payload || '{}'); } catch (e) {} const ex = REX[c.ref];
    const what = c.kind === 'exercise.update' && ex ? `${ex.name}${'target_kg' in p && p.target_kg != null ? `: ${fmtN(p.target_kg)} kg` : ''}` : c.kind.startsWith('session') ? String(c.ref).replace('_', ' · ') : c.kind === 'plan.update' ? `${DL[+c.ref]} → ${rName(p.routine_id, 'Descanso')}` : RB[c.ref]?.name || ex?.name || '';
    return `<div class="chg"><b>${esc(L[c.kind] || c.kind)}</b>${what ? ' · ' + esc(what) : ''}<br>${esc(new Date(c.at.replace(' ', 'T') + 'Z').toLocaleString('es', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }))}</div>`; }).join('') || '<span class="mute">Sin cambios todavía.</span>'; }).catch(() => { const el = $('chg'); if (el) el.innerHTML = '<span class="mute">Sin conexión.</span>'; });
}
function sessionView(s) {
  const now = fin && fin.id === s.id ? fin : null, r = RB[s.r], v = vol(s), min = sesMin(s), P = prevSes(s), pv = P ? vol(P) : null, D = discos(s), byKg = v.v >= 100, sel = D.find(x => x.k === discOn) || null, live = now && Date.now() - now.t < 1600 && !calm.matches;
  tab(s.date === today && now ? 'n-home' : 'n-pro');
  const tot = sesTot(D, v), dif = pv && byKg ? Math.round(v.v - pv.v) : 0;
  const cmp = !P ? `Tu primera vez con ${esc(rName(s.r, s.name))}` : !byKg ? `La vez anterior fue el ${esc(dMesL(P.date))}` : dif > 0 ? `${kc(dif)} kg más que el ${esc(dMesL(P.date))}` : dif < 0 ? `El ${esc(dMesL(P.date))} fueron ${tons(pv.v)}` : `Lo mismo que el ${esc(dMesL(P.date))}`;
  const up = now && r ? nextUp(r, s) : [], nd = now ? nextDay() : null, rows = D.concat(cardRows(s));
  VIEW.html = `<div class="s-top"><p class="s-e">${now ? 'Terminaste ' : ''}${esc(rName(s.r, s.name))}${now ? '' : `<small>${esc(cap(fmtD(s.date)))}</small>`}</p><div class="s-tt"><b class="num"${live ? ` data-cuenta="${byKg ? v.v / 1000 : ''}"` : ''}>${tot[0]}</b><span>${tot[1]}</span></div><p class="s-cmp${dif > 0 ? ' mej' : ''}">${cmp}</p></div>
  ${D.length ? barra(D, sel, live) + `<p class="s-hud">${sel ? `<b>${esc(sel.name)}</b><br>${esc(sel.txt)}` : 'Cada disco es un ejercicio. Toca uno para verlo.'}</p>` : ''}
  <div class="f-est">${[min ? [`${min} min`, 'de entrenamiento'] : null, [now && r ? (p => p.d === p.t ? String(p.t) : `${p.d} de ${p.t}`)(prog(r, s)) : String(v.n), 'series'], v.min && !/cardio/.test(tot[1]) ? [`${Math.round(v.min)} min`, 'de cardio'] : null, now && now.b ? [now.b > now.a ? `${now.a} a ${now.b}` : String(now.b), 'Índice FIRME', 'ok'] : null].filter(Boolean).slice(0, 4).map(([a, b, c]) => `<span><b class="num${c ? ' ok' : ''}">${a}</b><small>${b}</small></span>`).join('')}</div>
  ${now ? (up.length ? `<div class="s-nx"><h3>La próxima vez sube</h3>${up.slice(0, 3).map(x => `<p><span>${esc(x.e.name)}</span><b>${x.a} a ${x.b} kg</b></p>`).join('')}</div>` : D.length && byKg ? '<div class="s-nx"><h3>La próxima vez</h3><p><span>Mismos pesos: busca el máximo de reps en todas las series.</span></p></div>' : '') : `<h2>Lo que hiciste</h2><div class="card">${rows.map(x => `<div class="hist-ex"><b>${esc(x.name)}</b><span>${esc(x.txt)}</span></div>`).join('') || '<span class="mute">Sin series marcadas.</span>'}${watchOf(s)}</div>${zoneSes(s)}${pulseCard(s)}${outList(routed().filter(w => w.date === s.date), 9)}${r && s.date === today ? `<button class="ghostbtn" style="width:100%;margin-top:12px" data-go="#/rutina/${r.id}">Abrir la sesión de hoy</button>` : ''}`}`;
  dock(now ? `${nd ? `<p class="s-sg">Sigue ${esc(nd.r.name)}, ${nd.t}.</p>` : ''}<button class="f-btn p" data-go="#/">Volver a Firme</button>` : '');
  if (live) countUp();
}

/* ---------- la sesión como barra cargada ---------- */
// fin: la que acabas de terminar { id, t, a, b } con tu Índice FIRME antes y después. discOn: el disco elegido
let fin = null, discOn = null;
// Un disco por ejercicio de fuerza, del que más movió al que menos. Sin kilos (peso corporal) cuentan las repeticiones o los segundos.
function discos(s) {
  const L = Object.entries(s.ex).map(([k, a]) => { const ok = a.filter(x => x.ok && !isCardioSet(x)); if (!ok.length) return null; const e = REX[k], slug = ok[0].slug, tim = ok.every(x => x.seconds && !x.reps);
    return { k, slug, name: e?.name || exName(slug), kg: exKg(ok), reps: ok.reduce((n, x) => n + (+x.reps || 0), 0), sec: tim ? ok.reduce((n, x) => n + (+x.seconds || 0), 0) : 0, txt: tim ? ok.map(x => `${x.seconds} s`).join(', ') : ok.some(x => x.kg !== '' && x.kg != null) ? ok.map(x => `${x.kg === '' || x.kg == null ? '–' : fmtN(x.kg)} × ${x.reps || '?'}`).join(', ') : `${ok.map(x => x.reps || '?').join(', ')} reps` }; }).filter(Boolean);
  const byKg = L.some(x => x.kg); L.forEach(x => { x.v = byKg ? x.kg : x.reps || x.sec; }); return L.sort((a, b) => b.v - a.v);
}
// La respuesta grande de una sesión: toneladas; sin kilos, repeticiones; solo cardio, minutos
const sesTot = (D, v) => { const n = D.reduce((n, x) => n + x.reps, 0); return v.v >= 100 ? [tons(v.v), 'toneladas'] : n ? [nfmt(n), 'repeticiones'] : v.n ? [nfmt(D.reduce((n, x) => n + x.sec, 0)), 'segundos'] : [fmtN(Math.round(v.min)), v.min === 1 ? 'minuto de cardio' : 'minutos de cardio']; };
const cardRows = s => Object.entries(s.ex).flatMap(([k, a]) => a.filter(x => x.ok && isCardioSet(x)).map(x => ({ name: REX[k]?.name || exName(x.slug), txt: cardioTxt(x) })));
// Los más grandes van al centro, uno a cada lado, como se carga una barra
function barra(D, sel, live, mini) {
  const l = [], r = [], mx = Math.max(1, ...D.map(x => x.v)); D.forEach((x, i) => i % 2 ? r.push([x, i]) : l.unshift([x, i]));
  if (mini) { const W = 158, H = 58, w = Math.min(11, (W - 22) / Math.max(1, D.length) - 2.5), g = 2.5, h = x => Math.max(9, x.v / mini * H), cx = W / 2, R = (x, X) => `<rect x="${X.toFixed(1)}" y="${((H - h(x)) / 2).toFixed(1)}" width="${w.toFixed(1)}" height="${h(x).toFixed(1)}" rx="2.5"/>`;
    return `<svg viewBox="0 0 ${W} ${H}" fill="#e9ebee" aria-hidden="true">${[...l].reverse().map(([x], i) => R(x, cx - 11 - (i + 1) * (w + g))).join('')}${r.map(([x], i) => R(x, cx + 11 + g + i * (w + g))).join('')}<rect x="${cx - 11}" y="${H / 2 - 4}" width="22" height="8" fill="var(--rc,var(--acc))"/></svg>`; }
  const p = ([x, i], side) => `<button data-disc="${x.k}" aria-pressed="${sel === x}" aria-label="${esc(x.name)}: ${x.kg ? `${kc(x.kg)} kg` : x.txt}" class="${i < 2 ? 'mx' : side}${live ? ` cae-${side}` : ''}" style="--h:${Math.max(16, x.v / mx * 150).toFixed(0)}px${live ? `;animation-delay:${(.15 + i * .085).toFixed(2)}s` : ''}"><i></i><b class="num">${kc(x.v)}</b></button>`;
  return `<div class="s-hu${D.length > 8 ? ' many' : ''}">${l.map(x => p(x, 'a')).join('')}<s></s>${r.map(x => p(x, 'z')).join('')}</div>`;
}
// La vez anterior de la misma rutina
const prevSes = s => Object.values(SES).filter(o => o.r === s.r && o.date < s.date && isStarted(o)).sort((a, b) => a.date < b.date ? 1 : -1)[0] || null;
// Ejercicios en que llegaste al máximo de reps en todas las series: la próxima vez toca subir (o bajar la ayuda)
function nextUp(r, s) {
  return xs(r).filter(e => !isCardio(e) && !isTime(e)).map(e => { const a = setsFor(s, e).filter(x => x.ok), kg = +a[a.length - 1]?.kg || 0; if (!kg || a.length < e.sets || !a.every(x => +x.reps >= e.rep_hi)) return null;
    const st = kg < 30 ? 2.5 : 5; return { e, a: fmtN(kg), b: fmtN(isAssist(e) ? Math.max(0, kg - st) : kg + st) }; }).filter(Boolean);
}
// Próximo día con rutina, contando desde mañana
function nextDay() { const FC = forecast(), d = Object.keys(FC).filter(x => x > today).sort()[0]; return d ? { d, r: FC[d], t: d === addDays(today, 1) ? 'mañana' : `el ${fmtD(d, { weekday: 'long', day: 'numeric' })}` } : null; }
function countUp() {
  const b = document.querySelector('#view [data-cuenta]'), T1 = b && +b.dataset.cuenta; if (!T1) return; const t0 = performance.now();
  const f = t => { const k = Math.min(1, (t - t0) / 1150), z = 1 - (1 - k) ** 4; if (!b.isConnected) return; b.textContent = tons(T1 * 1000 * z); if (k < 1) requestAnimationFrame(f); }; b.textContent = tons(0); requestAnimationFrame(f);
}
// Terminar: si quedan series pregunta una vez, luego si los cambios de hoy se quedan, y muestra lo que cargaste
async function endSession(r) {
  const s = getS(r), miss = xs(r).filter(e => !exOver(s, e)).reduce((n, e) => n + setsFor(s, e).filter(x => !x.ok).length, 0);
  if (miss && !s.done && !(await choiceBox(`Te ${miss === 1 ? 'queda 1 serie' : `quedan ${miss} series`} sin marcar. Lo que marcaste queda guardado.`, 'Seguir entrenando', 'Terminar igual', null))) return;
  if (!(await askMods(r))) return; const sf = getS(RB[r.id] || r); modR = null; edit = abre = flash = null;
  // El índice sin esta sesión, para mostrar cuánto sumó
  delete SES[sf.id]; const a = pass(() => ixNow().idx); SES[sf.id] = sf; sf.done = true; const b = pass(() => ixNow().idx);
  stopRest(); saveSession(sf); fin = { id: sf.id, t: Date.now(), a, b }; discOn = null; go('#/sesion/' + sf.id);
}

/* ---------- navegación ---------- */
function parse() { return (peekHash ?? location.hash).replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent); }
function route() { const h = hashNow(), nw = !peekHash && h !== shown; if (nw) leave(h); if (!peekHash) shown = h; pass(draw); if (!peekHash) { strip(); restPos(); setsPos(nw); } }
// Al cambiar de pantalla se suelta lo que estaba abierto o elegido en la anterior
function leave(h) {
  edit = null; discOn = null; if (abre?.keep) delete abre.keep; else abre = null; if (flash?.h !== h) flash = null; if (fin && h !== '#/sesion/' + fin.id) fin = null; sheetOff(true);
}
function draw() {
  const [a, b, c, d] = parse();
  // El ejercicio y el cierre ocupan la pantalla completa, sin menú abajo
  if (!peekHash) document.body.dataset.p = a === 'ej' && RB[b] && !isArch(RB[b]) && xs(RB[b])[+c] ? 'ej' : a === 'sesion' && fin && fin.id === b ? 'fin' : '';
  if (!peekHash && a !== 'foto') recStop(true); // salir de la pantalla bota lo que se estaba grabando
  if (!peekHash && a !== 'guia-foto' && G3) { G3.destroy(); G3 = null; }
  if (a === 'rutinas') routines();
  else if (a === 'grupos') groups();
  else if (a === 'grupo' && G.find(g => g.id === b)) group(G.find(g => g.id === b));
  else if (a === 'rutina' && RB[b]) routine(RB[b]);
  else if (a === 'ej' && RB[b] && isArch(RB[b])) routine(RB[b]);
  else if (a === 'ej' && RB[b] && xs(RB[b])[+c]) exercise(RB[b], +c);
  else if (a === 'progreso') progress();
  else if (a === 'plan') plan();
  else if (a === 'config' && RB[b] && c === 'ej' && REX[d]) configExercise(RB[b], REX[d]);
  else if (a === 'config' && RB[b]) configRoutine(RB[b]);
  else if (a === 'config') config();
  else if (a === 'elegir' && RB[b]) { pick.mode = 'rutina'; picker(RB[b]); }
  else if (a === 'hoy' && RB[b]) { pick.mode = 'hoy'; picker(RB[b]); }
  else if (a === 'ficha' && RB[b]) ficha(RB[b], c);
  else if (a === 'sim' && RB[b] && xs(RB[b])[+c]) simView(RB[b], +c);
  else if (a === 'simver' && RB[b] && xs(RB[b])[+c]) simFicha(RB[b], +c, d);
  else if (a === 'historial') history();
  else if (a === 'medidas') profile();
  else if (a === 'salud' && !DEMO && !hOff) healthPage();
  else if (a === 'ruta' && !DEMO && !hOff) routePage(b);
  else if (a === 'zonas' && !DEMO && !hOff) watchPage(b);
  else if (a === 'comer') addFood(foodDate(b));
  else if (a === 'editar' && FOOD.find(f => f.id === b)) editFood(FOOD.find(f => f.id === b));
  else if (a === 'editar') foodPage(foodDay());
  else if (a === 'memoria') factPage();
  else if (a === 'rapido') quickPage(foodDate(b));
  else if (a === 'foto') platePage(foodDate(b));
  else if (a === 'comidas') foodPage(foodDate(b));
  else if (a === 'guia-foto') photoGuide();
  else if (a === 'sesion' && SES[b]) sessionView(SES[b]);
  else home();
}
// Entre ejercicios de una rutina no se acumula historia: el gesto atrás vuelve a la lista o al inicio.
const inEx = h => /^#\/ej\//.test(h || '');
function go(h, how) { track(h, how); if (/^#\/(comer|rapido)/.test(h)) add = { meal: '', q: '', cat: '' }; if (/^#\/foto/.test(h) && !plate?.busy) plate = null; fed = null; 
  // Se dibuja en el acto, sin esperar el aviso del navegador: antes se alcanzaba a ver la pantalla vieja saltando hacia arriba
  if (h !== hashNow()) { if (inEx(h) && inEx(location.hash)) location.replace(h); else location.hash = h; if (hashNow() !== h) return; }
  route(); SC().scrollTo(0, 0); }
const curR = () => { const [a, b] = parse(); return RB[b]; };
const SC = () => document.getElementById('sc') || document.scrollingElement;
// Desliza lo justo para que algo recién abierto no quede tapado por el menú de abajo
function asoma(q) { const e = document.querySelector('#view ' + q), m = document.querySelector('nav.tabs .in'); if (!e || !m) return; const r = e.getBoundingClientRect(), d = Math.min(r.bottom + 14 - m.getBoundingClientRect().top, r.top - $('top').offsetHeight - 10); if (d > 0) SC().scrollBy({ top: d, behavior: calm.matches ? 'auto' : 'smooth' }); }
function rerender() { const y = SC().scrollTop; route(); SC().scrollTop = y; }
function toast(t) { let e = $('toast'); if (e?.getAttribute('role') === 'alertdialog') return; if (!e) { e = document.createElement('div'); e.id = 'toast'; e.setAttribute('role', 'status'); document.body.appendChild(e); } e.textContent = t; e.hidden = false; clearTimeout(T.toast); T.toast = setTimeout(() => { e.hidden = true; }, 3000); }

/* ---------- botones del entrenamiento ---------- */
// Número elegido: escribe el valor y lo pasa a las series de más abajo que aún no están marcadas
function setVal(r, e, j, f, v) {
  const s = getS(r), L = s.ex[e.id], x = L[j]; x[f] = v; x.slug = e.slug; if (['kg', 'reps', 'seconds'].includes(f) && !x.ok) pasaA(L, e, j, f, v); saveSession(s);
}
function trainClick(ev) {
  const at = q => ev.target.closest(q); let b;
  if (at('[data-r30]')) { restMore(); return true; } if (at('[data-rx]')) { stopRest(); return true; }
  if (at('[data-rsheet]')) { restSheet(); return true; }
  if (b = at('[data-rlen]')) { localStorage.setItem('mg-rest', b.dataset.rlen); sheetOff(); if (restOn) startRest(); rerender(); return true; }
  if (at('[data-rgo]')) { sheetOff(); startRest(); rerender(); return true; }
  if (b = at('[data-wpm]')) { const i = b.parentElement.querySelector('input'), v = +i.value.replace(',', '.') || 0, d = +b.dataset.wpm; i.value = dc(Math.max(0, Math.round((v + d * pmStep('kg', v, d)) * 10) / 10)); i.dispatchEvent(new Event('input', { bubbles: true })); navigator.vibrate?.(8); return true; }
  if (at('[data-fin]')) { const r = curR() || liveR(); if (r) endSession(r); return true; }
  if (b = at('[data-num]')) { numK[b.dataset.num] = b.dataset.k; localStorage.setItem('mg-num-' + b.dataset.num, b.dataset.k); rerender(); return true; }
  if (b = at('[data-pday]')) { diaPlan(+b.dataset.pday); return true; }
  if (b = at('[data-disc]')) { discOn = discOn === b.dataset.disc ? null : b.dataset.disc; rerender(); return true; }
  const [p, , c] = parse(), r = curR(), e = p === 'ej' && r ? xs(r)[+c] : null; if (!e) return false; const i = +c, s = getS(r);
  if (at('[data-hecha]')) { serieHecha(r, i); return true; }
  if (b = at('[data-more]')) { moreSheet(r, i); return true; }
  if (b = at('[data-msheet]')) { musSheet(b.dataset.msheet); return true; }
  if (b = at('[data-corr]')) { const k = +b.dataset.corr, y = xs(r)[k], a = y ? setsFor(s, y) : [], j = a.findLastIndex(x => x.ok); if (j < 0) return true; abre = { k: y.id, j, keep: 1 }; flash = null; if (k === i) { delete abre.keep; rerender(); } else go(`#/ej/${r.id}/${k}`); return true; }
  if (b = at('[data-desm]')) { abre = edit = null; markSet(r, e, +b.dataset.desm, false); rerender(); return true; }
  if (b = at('[data-conkg]')) { const j = +b.dataset.conkg; askKg(s, e, j).then(ok => { if (!ok) return; conPeso.add(e.id); edit = { k: e.id, j, f: 'kg', w: 0 }; rerender(); }); return true; }
  if (b = at('[data-serie]')) { abre = { k: e.id, j: +b.dataset.serie }; edit = null; rerender(); return true; }
  if (b = at('[data-pm]')) { if (!edit) return true; const j = +b.dataset.j, f = edit.f, v = valOf(e, setsFor(s, e)[j], f), d = +b.dataset.pm, n = Math.max(0, Math.round((v + d * pmStep(f, v, d)) * 10) / 10); setVal(r, e, j, f, !n && (f !== 'kg' || bodyEx(e)) ? '' : String(n)); rerender(); navigator.vibrate?.(8); return true; }
  // Primer toque: elige el número y salen − y +. Segundo toque: se escribe
  if (b = at('[data-ed]')) { if (at('input:not([readonly])')) return true; const f = b.dataset.ed, j = +b.dataset.j, same = edit && edit.k === e.id && edit.j === j && edit.f === f; if (f === 'kg' && kgHecha(s, e, j)) { askKg(s, e, j).then(ok => { if (ok) { edit = { k: e.id, j, f, w: 0 }; rerender(); } }); return true; } edit = { k: e.id, j, f, w: same ? 1 : 0 }; if (same) document.body.classList.add('kb'); rerender(); if (same) $(`b-${e.id}-${j}-${f}`)?.focus({ preventScroll: true }); return true; }
  if (edit && at('.x-s') && !at('button,label,input,.x-pm')) { edit = null; rerender(); return true; }
  return false;
}
document.addEventListener('focusout', ev => { const t = ev.target; if (t.dataset?.big === undefined) return; setTimeout(() => { if (document.activeElement === t || !edit?.w) return; edit.w = 0; if (parse()[0] === 'ej') rerender(); }, 0); });
// Con muchas series la lista se desliza por dentro: la que toca queda siempre a la vista
function setsPos(nw) {
  const b = document.querySelector('#view .x-ss'), c = b?.querySelector('[data-s=cur]'); if (!c) return;
  const f = () => { if (!c.isConnected || b.scrollHeight < b.clientHeight + 3) return; const y = c.offsetTop - b.offsetTop, top = Math.min(y - 6, Math.max(b.scrollTop, y + c.offsetHeight + 6 - b.clientHeight)); if (Math.abs(top - b.scrollTop) > 3) b.scrollTo({ top, behavior: nw || calm.matches ? 'auto' : 'smooth' }); };
  clearTimeout(T.ss); T.ss = setTimeout(f, nw ? 0 : 390);
}

/* ---------- acciones ---------- */
function addToday(r, slug) {
  const s = getS(r), x = CB[slug]; let k = 'x-' + slug, n = 2; while (s.ex[k]) k = `x-${slug}-${n++}`;
  const cardio = x.mp.includes('Cardio'), lk = kgFor(slug);
  s.ex[k] = cardio ? [{ slug, minutes: 15, km: '', ok: false }] : Array.from({ length: 3 }, (_, j) => ({ slug, reps: '', kg: kgSet({ slug, target_kg: lk }, j), seconds: '', ok: false }));
  if (s.done && modR !== r.id) s.done = false; saveSession(s); toast(`Agregado: ${x.n}`);
  if (modR === r.id) { go('#/rutina/' + r.id); return; }
  go('#/ej/' + r.id + '/' + xs(r).findIndex(e => e.id === k));
}
async function addExercise(r, slug) {
  const x = CB[slug]; const kind = x.mp.includes('Cardio') ? 'cardio' : 'fuerza';
  const body = { slug, name: x.n, kind, sets: 3, rep_lo: 15, rep_hi: 20, target_min: kind === 'cardio' ? 15 : null };
  try { const { id } = await api('POST', `/routines/${r.id}/exercises`, body);
    const e = { id, routine_id: r.id, position: r.ex.length, note: '', target_kg: null, target_km: null, target_sec: null, ...body }; REX[id] = e; r.ex.push(e); cacheState(); toast(`Agregado a ${r.name}: ${x.n}`); return true;
  } catch (err) { toast('No se pudo agregar (¿sin conexión?)'); return false; }
}
async function moveIn(list, id, d, save) { const i = list.findIndex(x => x.id === id), j = i + d; if (i < 0 || j < 0 || j >= list.length) return; [list[i], list[j]] = [list[j], list[i]]; list.forEach((x, k) => x.position = k); cacheState(); rerender(); save(list.map(x => x.id)); }

// Las cabeceras de seguridad del Worker no dejan usar onchange="…" en el HTML: el botón anota aquí qué hace al cambiar.
// Se conecta al tocarlo y en el elemento mismo, porque la pantalla puede volver a dibujarse mientras el usuario elige la foto.
document.addEventListener('click', e => { const i = e.target.closest?.('input[data-ch]'); if (i) i.onchange = () => window['__' + i.dataset.ch]?.(i); }, true);
document.addEventListener('click', async ev => {
  if (Date.now() < noClickUntil) { ev.preventDefault(); ev.stopPropagation(); return; }
  if (ev.target.closest('.f-velo,[data-hoff]')) { sheetOff(); return; }
  if (ev.target.closest('.f-opt')) sheetOff();
  if (trainClick(ev)) return;
  const mo = ev.target.closest('[data-mod]'); if (mo) { modR = mo.dataset.mod; rerender(); SC().scrollTo(0, 0); return; }
  if (ev.target.closest('[data-modok]')) { const r = curR(); if (liveR() !== r && !(await askMods(r))) return; modR = null; if (liveR() !== r && !isStarted(getS(r))) toast('Listo. No cuenta como entrenamiento.'); rerender(); SC().scrollTo(0, 0); return; } // sin sesión en curso, se pregunta aquí mismo
  const mr = ev.target.closest('[data-modrm]'); if (mr) { const r = curR(); if (xs(r).length < 2) { toast('Deja al menos un ejercicio'); return; } removeToday(r, mr.dataset.modrm); rerender(); return; }
  const mk = ev.target.closest('[data-modback]'); if (mk) { restoreToday(curR(), mk.dataset.modback); rerender(); return; }
  if (ev.target.closest('[data-reopen]')) { const s = getS(curR()); s.done = false; saveSession(s); rerender(); return; }
  if (ev.target.closest('[data-unlive]')) { const lr = liveR(); if (lr && !(await askMods(lr))) return; modR = null; stopRest(); localStorage.removeItem('mg-live'); toast('Rutina cerrada. No quedó nada anotado.'); if (mainIdx() < 0) go('#/rutinas'); else rerender(); return; }
  const g = ev.target.closest('[data-go]'); if (g) { ev.preventDefault(); if (g.dataset.modadd && liveR()?.id !== g.dataset.modadd) modR = g.dataset.modadd; // sin sesión en curso, la pregunta sale en Listo
    if (g.dataset.go === '#/progreso') proV = g.dataset.pv || 'resumen'; go(g.dataset.go, g.closest('nav.tabs') ? 'tab' : 'tap'); return; }
  { const d = ev.target.closest('[data-akf]'); if (d) { actF = d.dataset.akf; rerender(); return; } }
  { const d = ev.target.closest('[data-cday]'); if (d) { cdSel = d.dataset.cday; rerender(); return; } }
  { const d = ev.target.closest('[data-cprev]'); if (d) { cdPrev = !!d.dataset.cprev; cdSel = null; rerender(); return; } }
  { const d = ev.target.closest('[data-cuv]'); if (d) { cuV = d.dataset.cuv; rerender(); return; } }
  { const d = ev.target.closest('[data-hday]'); if (d) { heatSel = heatSel === d.dataset.hday ? null : d.dataset.hday; rerender(); return; } }
  { const d = ev.target.closest('#view [data-day]'); if (d) { calSel = calSel === d.dataset.day ? null : d.dataset.day; rerender(); if (calSel) asoma('.dsel'); return; } }
  if (ev.target.closest('[data-cal]')) { calOpen = !calOpen; calSel = null; const n = new Date(); cal.setFullYear(n.getFullYear(), n.getMonth(), 1); rerender(); if (calOpen) asoma('.h-wk'); return; }
  const m = ev.target.closest('[data-m]'); if (m) { cal.setMonth(cal.getMonth() + +m.dataset.m); calSel = null; rerender(); return; }
  const vw = ev.target.closest('[data-pv]:not([data-go])'); if (vw) { proV = vw.dataset.pv; rerender(); SC().scrollTo(0, 0); return; }
  const p = ev.target.closest('[data-pr]'); if (p) { fzR = p.dataset.pr; rerender(); return; }
  const pv = ev.target.closest('[data-phview]'); if (pv) { PH.view = pv.dataset.phview; rerender(); return; }
  const pd = ev.target.closest('[data-phdel]'); if (pd) { if (!(await confirmBox('¿Borrar esta foto? No se puede recuperar.'))) return; try { await api('DELETE', '/photos/' + pd.dataset.phdel); PH.list = PH.list.filter(x => x.id !== pd.dataset.phdel); rerender(); } catch (e) { toast('No se pudo borrar (¿sin conexión?)'); } return; }
  const g3 = ev.target.closest('[data-g3]'); if (g3) { document.querySelectorAll('[data-g3]').forEach(b => b.setAttribute('aria-pressed', b === g3)); if (G3) { if (g3.dataset.g3 === 'cam') G3.phoneView(); else G3.setView(g3.dataset.g3); } return; }
  const ac = ev.target.closest('[data-acc]'); if (ac) { const kg = +ac.dataset.kg; acceptKg(ac.dataset.acc, kg); toast(`Listo: ${fmtN(kg)} kg para la próxima vez`); rerender(); return; }
  const bx = ev.target.closest('[data-bsex]'); if (bx) { saveBody(today, { sexo: +bx.dataset.bsex }); profile(); return; }
  if (ev.target.closest('#bsave')) { const v = {}; document.querySelectorAll('[data-bm]').forEach(i => { const n = num(i.value.replace(',', '.')); const had = (BODY[i.dataset.bm] || []).some(x => x.date === today); if (n !== null) v[i.dataset.bm] = n; else if (had) v[i.dataset.bm] = null; }); if (!Object.keys(v).length) { toast('Escribe al menos una medida'); return; } saveBody(today, v); toast('Medidas guardadas'); profile(); return; }
  const cp = ev.target.closest('[data-copy]'); if (cp) { try { await navigator.clipboard.writeText({ url: HURL, name: 'Authorization', key: 'Bearer ' + hKey }[cp.dataset.copy]); toast('Copiado'); } catch (e) { toast('No se pudo copiar. Inténtalo de nuevo.'); } return; }
  if (ev.target.closest('#hnew')) { if (HL?.link && !(await confirmBox('La clave actual dejará de funcionar y tendrás que pegar la nueva en Health Auto Export.', 'Crear otra', false))) return;
    try { hKey = (await api('POST', '/health/key')).key; await loadHealth(); rerender(); } catch (e) { toast('No se pudo crear la clave (¿sin conexión?)'); } return; }
  if (ev.target.closest('#hsync')) { syFrom = HL?.link?.last_at || ''; return; } // el enlace abre el atajo
  if (ev.target.closest('#hsyhelp')) { syHelp = !syHelp; rerender(); return; }
  if (ev.target.closest('#hsyok')) { localStorage.setItem('mg-atajo', '1'); syHelp = false; rerender(); toast('Listo. Toca Sincronizar ahora'); return; }
  if (ev.target.closest('#hsyredo')) { localStorage.removeItem('mg-atajo'); syHelp = true; rerender(); $('hsyhelp')?.scrollIntoView({ block: 'start' }); return; }
  if (ev.target.closest('#hgoal')) { useCeiling(); return; }
  if (ev.target.closest('#hoff')) { if (!(await confirmBox('FIRME dejará de recibir datos de Apple Health. Lo que ya llegó se conserva.', 'Desconectar'))) return;
    try { await api('DELETE', '/health/key'); hKey = ''; await loadHealth(); rerender(); } catch (e) { toast('No se pudo desconectar (¿sin conexión?)'); } return; }
  if (ev.target.closest('#plgo') || ev.target.closest('[data-replate]')) { plateRead(); return; }
  if (ev.target.closest('#plsend')) { plateTalk(); return; }
  const us = ev.target.closest('[data-pluse]'); if (us) { chatUse(+us.dataset.pluse); return; }
  const vo = ev.target.closest('[data-voz]'); if (vo) { voice(vo.dataset.voz); return; }
  const px = ev.target.closest('[data-plx]'); if (px) { plate.imgs.splice(+px.dataset.plx, 1); plate.stale = !!plate.foods; rerender(); return; }
  const askB = ev.target.closest('[data-ask]'); if (askB) { const askQ = plate.ask[+askB.dataset.ask], askO = askQ.options[+askB.dataset.opt]; askQ.a = askQ.a === askO ? '' : askO; rerender(); return; }
  if (ev.target.closest('#plsave')) { plateSave(); return; }
  const fx = ev.target.closest('[data-fact]'); if (fx) { const x = FACTS.find(y => y.id === fx.dataset.fact); if (!x || !(await confirmBox(`¿Borrar "${x.text}"?`, 'Sí, borrar'))) return; setFact(x.id); rerender(); return; }
  if (ev.target.closest('#factadd')) { const t = factNew.trim(); if (!t) return; document.activeElement?.blur?.(); factNew = ''; const b = $('factnew'); if (b) b.value = ''; setFact(factId(t), t); rerender(); toast('Dato guardado'); return; }
  const pr = ev.target.closest('[data-pldel]'); if (pr) { plate.foods.splice(+pr.dataset.pldel, 1); rerender(); return; }
  const fm = ev.target.closest('[data-fmeal]'); if (fm && parse()[0] === 'foto') { plate.meal = fm.dataset.fmeal; if (document.querySelector('.c-el')) { rerender(); return; } document.querySelectorAll('[data-fmeal]').forEach(b => b.setAttribute('aria-pressed', b === fm)); return; }
  const an = ev.target.closest('[data-anota]'); if (an) { porLista = an.dataset.anota === 'lista'; localStorage.setItem('mg-anota', an.dataset.anota); rerender(); return; }
  if (fm && parse()[0] === 'editar') { if (fed) { fed.meal = fm.dataset.fmeal; rerender(); } return; }
  const fa = ev.target.closest('[data-fedall]'); if (fa) { fed.all = !!fa.dataset.fedall; rerender(); return; }
  if (ev.target.closest('#fedsave')) { fedSave(); return; }
  if (fm) { add.meal = fm.dataset.fmeal; rerender(); return; }
  const qk = ev.target.closest('[data-qk]'); if (qk) { const b = parse()[1], d = foodDate(b); quickSet(d, add.meal, qk.dataset.qk, +qk.dataset.s); rerender(); return; }
  const fc = ev.target.closest('[data-fcat]'); if (fc) { add.cat = fc.dataset.fcat; document.querySelectorAll('[data-fcat]').forEach(b => b.setAttribute('aria-pressed', b === fc)); const b = parse()[1]; foodList(foodDate(b)); return; }
  const fn = ev.target.closest('[data-fn]'); if (fn) { const b = parse()[1], d = foodDate(b), x = MENU.find(y => y.id === fn.dataset.fn); if (!x) return; setPortions(d, add.meal, x, +fn.dataset.n); foodList(d); parse()[0] === 'foto' ? eligeDock(d) : addDock(d, inList(d)); return; }
  const fd = ev.target.closest('[data-fdel]'); if (fd) { const f = FOOD.find(y => y.id === fd.dataset.fdel); if (!f || !(await confirmBox(`¿Quitar "${f.name}" de ${MEALS[f.meal].toLowerCase()}?`, 'Sí, quitar'))) return; foodSeq++; FOOD = FOOD.filter(y => y.id !== f.id); cacheState(); enqueue('food:' + f.id, 'DELETE', '/food/' + f.id); if (parse()[0] === 'editar') go(foodUrl(f.date)); else rerender(); return; }
  const eq = ev.target.closest('[data-eq]'); if (eq) { pick.eq = eq.dataset.eq; pick.n = 60; document.querySelectorAll('[data-eq]').forEach(b => b.setAttribute('aria-pressed', b === eq)); pickList(curR()); return; }
  if (ev.target.closest('#more')) { pick.n += 60; pickList(curR()); return; }
  const ad = ev.target.closest('[data-add]'); if (ad && pick.mode === 'hoy') { addToday(curR(), ad.dataset.add); return; }
  if (ad) { const r = curR(); ad.disabled = true; const ok = await addExercise(r, ad.dataset.add); ad.disabled = false; if (ok) { if (ad.dataset.back) go('#/elegir/' + r.id); else pickList(r); } return; }
  const se = ev.target.closest('[data-simeq]'); if (se) { simEq = se.dataset.simeq; rerender(); return; }
  const sw = ev.target.closest('[data-swapto]'); if (sw) { const [, rb, ic] = parse(); await swapTo(RB[rb], +ic, sw.dataset.swapto); return; }
  const uh = ev.target.closest('[data-unhoy]'); if (uh) { const r = curR(), k = uh.dataset.unhoy, o = rootToday(r, k); if (o === k) { removeToday(r, k); toast('Quitado de la sesión de hoy'); } else { restoreToday(r, o); toast('Vuelve el ejercicio original'); } go('#/rutina/' + r.id); return; }
  const a = ev.target.closest('[data-apply]'); if (a) { const e = REX[a.dataset.apply], s = getS(curR()); setsFor(s, e).forEach((x, j) => { if (!x.ok) x.kg = kgMove(e, j, +a.dataset.kg); }); saveSession(s); rerender(); return; }
  const xe = ev.target.closest('[data-exend],[data-exopen]'); if (xe) { const s = getS(curR()), on = !!xe.dataset.exend; setEnded(s, on ? xe.dataset.exend : xe.dataset.exopen, on); abre = edit = null; rerender(); return; }
  const ib = ev.target.closest('[data-incl]'); if (ib) { const r = curR(), s = getS(r), e = REX[ib.dataset.k], x = s.ex[ib.dataset.k][0]; x.slug = e.slug;
    if (ib.dataset.incl === '0') { x.incline = 0; delete x.inclOn; } else { x.inclOn = true; const lp = lastFor(e.slug), pv = lp ? okSetsSlug(lp, e.slug)[0] : null; if (!(+x.incline > 0)) x.incline = pv && +pv.incline > 0 ? pv.incline : ''; }
    saveSession(s); rerender(); if (x.inclOn && !(+x.incline > 0)) setTimeout(() => $('inc-' + e.id)?.focus(), 50); return; }
  if (ev.target.closest('#infob')) { const b = $('infob'); $('info').classList.toggle('open'); b.setAttribute('aria-expanded', $('info').classList.contains('open')); return; }
  if (ev.target.closest('#bell')) { const r = forecast(1)[today]; toast(r ? `Hoy te toca ${r.name}. ${isStarted(SES[sid(today, r.id)]) ? 'Ya la empezaste.' : '¡A entrenar!'}` : 'Hoy no tienes rutina en tu plan. Puedes descansar o adelantar una.'); return; }
  const rm = ev.target.closest('[data-rmove]'); if (rm) { moveIn(R, rm.dataset.rmove, +rm.dataset.d, ids => enqueue('rorder', 'PUT', '/routines/order', { ids })); return; }
  const em = ev.target.closest('[data-emove]'); if (em) { const r = curR(); moveIn(r.ex, em.dataset.emove, +em.dataset.d, ids => enqueue('eorder:' + r.id, 'PUT', `/routines/${r.id}/order`, { ids })); return; }
  const rc = ev.target.closest('[data-rcolor]'); if (rc) { const r = curR(); r.color = rc.dataset.rcolor; cacheState(); enqueue('r:' + r.id, 'PUT', '/routines/' + r.id, { name: r.name, sub: r.sub, color: r.color }); rerender(); return; }
  const gt = ev.target.closest('[data-gtog]'), ga = gt || ev.target.closest('[data-gact]');
  if (ga) {
    const g = G.find(x => x.id === (gt ? gt.dataset.gtog : ga.dataset.gact)); if (!g) return;
    if (g.id !== GACT) { if (await confirmBox(`¿Activar "${g.name}"? Pasará a ser el grupo que entrenas y el que cuenta en la pantalla Firme, el plan y el Índice FIRME. El grupo actual queda archivado, sin perder nada.`, 'Sí, activar', false)) activateGroup(g); return; }
    const pv = prevGroup(); if (pv && await confirmBox(`¿Desactivar "${g.name}"? Vuelve a quedar activo "${pv.name}". No se pierde nada y puedes activarlo otra vez cuando quieras.`, 'Sí, desactivar', false)) activateGroup(pv); return;
  }
  if (ev.target.closest('#newg')) { const inp = $('gname'), name = (inp?.value || '').trim() || `Grupo ${G.length + 1}`; try { const { id } = await api('POST', '/groups', { name }); G.push({ id, name, position: G.length, active: 0 }); cacheState(); go('#/grupo/' + id); } catch (e) { toast('No se pudo crear (¿sin conexión?)'); } return; }
  if (ev.target.closest('#newr')) { try { const n = R.length + 1; const body = { group_id: GACT, name: `Rutina ${n}`, sub: '', color: COLORS[R.length % COLORS.length] }; const { id } = await api('POST', '/routines', body); const r = { id, position: R.length, ...body, ex: [] }; RALL.push(r); RB[id] = r; setActiveR(); cacheState(); go('#/config/' + id); } catch (e) { toast('No se pudo crear (¿sin conexión?)'); } return; }
  if (ev.target.closest('#delr')) { const r = curR(); if (!(await confirmBox(`¿Eliminar "${r.name}"? Tu historial de entrenamientos se mantiene.`))) return; try { await api('DELETE', '/routines/' + r.id); RALL = RALL.filter(x => x !== r); setActiveR(); delete RB[r.id]; Object.keys(PLAN).forEach(k => { if (PLAN[k] === r.id) delete PLAN[k]; }); cacheState(); go('#/config'); } catch (e) { toast('No se pudo eliminar'); } return; }
  const de = ev.target.closest('#dele'); if (de) { const r = curR(), e = REX[de.dataset.e]; if (!(await confirmBox(`¿Quitar "${e.name}" de ${r.name}?`))) return; try { await api('DELETE', '/exercises/' + e.id); r.ex = r.ex.filter(x => x !== e); delete REX[e.id]; cacheState(); go('#/config/' + r.id); } catch (err) { toast('No se pudo quitar'); } return; }
});
document.addEventListener('input', ev => {
  const t = ev.target, dec = t.inputMode === 'decimal'; if (dec && t.value.includes('.')) t.value = t.value.replace('.', ',');
  const tv = dec ? t.value.replace(',', '.') : t.value;
  if ('big' in t.dataset) { const w = t.previousElementSibling; w.textContent = t.value || '0'; t.closest('.x-fd').classList.toggle('lo', t.value.length > 3); }
  if (t.dataset.f) { const r = curR(), s = getS(r), e = REX[t.dataset.k], x = s.ex[t.dataset.k][t.dataset.j]; x[t.dataset.f] = tv; x.slug = e.slug;
    // KG, reps o segundos: el mismo valor pasa a las series de mas abajo que aun no estan marcadas.
    if (['kg', 'reps', 'seconds'].includes(t.dataset.f)) { const L = s.ex[t.dataset.k], pre = t.dataset.f === 'kg' ? 'k' : 'r'; for (let j = +t.dataset.j + 1; j < L.length; j++) if (!L[j].ok) { L[j][t.dataset.f] = tv; L[j].slug = e.slug; const f = $(pre + '-' + e.id + '-' + j); if (f) f.value = t.value; } }
    saveSession(s); }
  else if (t.dataset.w) { const e = REX[t.dataset.w]; saveExercise(e, { target_kg: num(tv) }, 800); const s = getS(curR()); setsFor(s, e).forEach(x => { if (!x.ok) x.kg = tv; }); saveSession(s); rerender(); }
  else if (t.dataset.gname) { const g = G.find(x => x.id === t.dataset.gname); if (g) { g.name = t.value; cacheState(); later('gn' + g.id, 600, () => g.name.trim() && enqueue('gn:' + g.id, 'PUT', '/groups/' + g.id, { name: g.name.trim() })); } }
  else if (t.dataset.rf) { const r = curR(); r[t.dataset.rf] = t.value; cacheState(); later('r' + r.id, 600, () => enqueue('r:' + r.id, 'PUT', '/routines/' + r.id, { name: r.name || 'Rutina', sub: r.sub, color: r.color })); }
  else if (t.dataset.ef && t.tagName !== 'SELECT') { const [, , , eid] = parse(); const e = REX[eid]; const k = t.dataset.ef; saveExercise(e, { [k]: ['name', 'note'].includes(k) ? t.value : (k === 'sets' ? Math.max(1, Math.min(10, num(t.value) ?? 3)) : num(tv)) }, 700); }
  else if (t.dataset.pl) plateEdit(t);
  else if (t.dataset.fed) fedEdit(t);
  else if (t.id === 'plhint') plateHint(t.value);
  else if (t.id === 'factnew') { factNew = t.value; const b = $('factadd'); if (b) b.disabled = !factNew.trim(); }
  else if (t.id === 'fq') { add.q = t.value; const b = parse()[1]; foodList(foodDate(b)); }
  else if (t.id === 'q') { pick.q = t.value; pick.n = 60; clearTimeout(T.q); T.q = setTimeout(() => pickList(curR()), 120); }
});
document.addEventListener('change', async ev => {
  const ps = ev.target.closest('[data-phsel]'); if (ps) { PH[ps.dataset.phsel] = ps.value; rerender(); return; }
  const t = ev.target;
  if (t.dataset.ef === 'kind') { const [, , , eid] = parse(); const e = REX[eid]; saveExercise(e, { kind: t.value, target_min: t.value === 'cardio' ? (e.target_min ?? 15) : e.target_min, target_sec: t.value === 'tiempo' ? (e.target_sec ?? 30) : e.target_sec }, 0); rerender(); return; }
  if (t.id === 'mus') { pick.mus = t.value; pick.n = 60; pickList(curR()); }
  if (t.dataset.bfix) { const n = num(t.value.replace(',', '.')); saveBody(today, { [t.dataset.bfix]: n }); }
});
// Pregunta con dos opciones: devuelve true (opción principal), false (secundaria) o null (cerrar)
function choiceBox(msg, noLabel, yesLabel, xLabel = 'Volver a la sesión') {
  return ask(`<p class="f-q">${esc(msg)}</p><button class="f-btn p" data-ask="1">${esc(yesLabel)}</button><button class="f-btn g" data-ask="0">${esc(noLabel)}</button>${xLabel ? `<button class="f-btn n" data-ask="x">${esc(xLabel)}</button>` : ''}`, msg).then(k => k === null ? null : !!k);
}
function confirmBox(msg, yes = 'Sí, eliminar', danger = true) {
  return ask(`<p class="f-q">${esc(msg)}</p><div class="f-2"><button class="f-btn g" data-ask="0">Cancelar</button><button class="f-btn ${danger ? 'r' : 'p'}" data-ask="1">${esc(yes)}</button></div>`, msg).then(k => k === 1);
}
/* ---------- descanso ---------- */
// Cuenta contra el reloj, para que no se atrase si el teléfono bloquea la pantalla. En el ejercicio ocupa media pantalla y las dos mitades del logo
// se acercan hasta quedar armadas; en el resto de la app va en la franja de arriba.
let restEnd = 0, restTot = 0, restOn = false, restAt = '', actx;
// Si la app se cierra o se recarga en pleno descanso, al volver la cuenta sigue donde va
try { const [f, t] = JSON.parse(localStorage.getItem('mg-desc') || '[]'); localStorage.removeItem('mg-desc'); if (f > Date.now() + 1500) { restEnd = f; restTot = t; restOn = true; timer = setInterval(() => restTick(), 250); } } catch (e) {}
addEventListener('pagehide', () => { if (restOn) localStorage.setItem('mg-desc', JSON.stringify([restEnd, restTot])); });
const restLeft = () => restOn ? Math.max(0, (restEnd - Date.now()) / 1000) : 0, restQ = () => restTot ? Math.min(1, restLeft() / restTot).toFixed(3) : 0;
function startRest(sec) {
  try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); actx.resume(); } catch (e) {}
  restTot = sec || restSec(); restEnd = Date.now() + restTot * 1000; restOn = true; restAt = ''; clearInterval(timer); timer = setInterval(restTick, 250); restTick(); restPos();
}
function restTick() {
  const l = restLeft(); if (l <= 0) { const seen = document.querySelector('#view .x-rs.on') && !document.hidden; stopRest(); beep(); navigator.vibrate?.([200, 100, 200]); if (!seen) toast('Descanso terminado. A la siguiente serie'); return; }
  const t = mmss(Math.ceil(l)), p = document.querySelector('#view .x-rs.on'); if (t !== restAt) { restAt = t; $('rt').innerHTML = `Descanso <b class="num">${t}</b>`; }
  if (p) { const n = p.querySelector('time'); if (n.textContent !== t) n.textContent = t; p.querySelector('.x-rb').style.setProperty('--q', restQ()); }
}
// La franja roja sale solo cuando el panel grande no está a la vista
function restPos() { $('rest').classList.toggle('on', restOn && !document.querySelector('#view .x-rs.on')); }
function stopRest() { clearInterval(timer); restOn = false; const p = document.querySelector('#view .x-rs.on'); if (p) p.className = 'x-rs bye'; restPos(); }
function restMore() { if (!restOn) return; restEnd += 30000; restTot += 30; restTick(); }
function beep() { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); [0, .25, .5].forEach(t => { const o = actx.createOscillator(), g = actx.createGain(); o.frequency.value = 880; g.gain.setValueAtTime(.25, actx.currentTime + t); g.gain.exponentialRampToValueAtTime(.001, actx.currentTime + t + .18); o.connect(g).connect(actx.destination); o.start(actx.currentTime + t); o.stop(actx.currentTime + t + .2); }); } catch (e) {} }
$('r30').onclick = restMore; $('rx').onclick = () => stopRest();
$('rt').onclick = () => { const r = liveR(); if (r) { abre = null; const h = `#/ej/${r.id}/${nextIdx(r, getS(r))}`; if (h === hashNow()) rerender(); else go(h); } };
addEventListener('hashchange', () => { if (shown === hashNow()) { viaGo = null; return; } // ya se dibujó
  if (viaGo !== hashNow()) { const k = trail.findIndex(t => t.h === hashNow()); if (k >= 0) trail.length = k; else if (levelOf(hashNow()) >= 0) trail = []; } viaGo = null; route(); SC().scrollTo(0, 0); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { settle(); recStop(); } else { const t = ymd(new Date()); if (t !== today) { today = t; rerender(); } flush(); if (!fresh) loadState(); refreshFood(); loadHealth(); setTimeout(warmVideos, 1500); } });

/* ---------- reordenar ejercicios arrastrando (en la pantalla de la rutina) ---------- */
function saveOrder(r, ids) {
  const byId = Object.fromEntries(r.ex.map(e => [e.id, e]));
  r.ex = ids.map(id => byId[id]).filter(Boolean); r.ex.forEach((e, k) => e.position = k);
  cacheState(); enqueue('eorder:' + r.id, 'PUT', `/routines/${r.id}/order`, { ids: r.ex.map(e => e.id) });
}
let drag = null;
document.addEventListener('pointerdown', ev => {
  const g = ev.target.closest('[data-grip]'); if (!g) return;
  ev.preventDefault();
  const row = g.closest('.exwrap'); g.setPointerCapture(ev.pointerId);
  drag = { row, g, y: ev.clientY, moved: false }; row.classList.add('dragging');
});
document.addEventListener('pointermove', ev => {
  if (!drag) return;
  const { row } = drag; let dy = ev.clientY - drag.y;
  const prev = row.previousElementSibling?.classList.contains('exwrap') ? row.previousElementSibling : null;
  const next = row.nextElementSibling?.classList.contains('exwrap') ? row.nextElementSibling : null;
  if (next && dy > next.offsetHeight / 2) { next.after(row); drag.y += next.offsetHeight + 10; dy = ev.clientY - drag.y; drag.moved = true; }
  else if (prev && dy < -prev.offsetHeight / 2) { prev.before(row); drag.y -= prev.offsetHeight + 10; dy = ev.clientY - drag.y; drag.moved = true; }
  row.style.transform = `translateY(${dy}px)`;
});
function endDrag() {
  if (!drag) return; const { row, moved } = drag; drag = null;
  row.classList.remove('dragging'); row.style.transform = '';
  if (moved) { const r = curR(); setDayOrder(sid(today, r.id), [...document.querySelectorAll('.exwrap')].map(x => x.dataset.id)); navigator.vibrate?.(10); rerender(); }
}
document.addEventListener('pointerup', endDrag); document.addEventListener('pointercancel', endDrag);
document.addEventListener('keydown', ev => {
  const g = ev.target.closest?.('[data-grip]'); if (!g || !['ArrowUp', 'ArrowDown'].includes(ev.key)) return;
  ev.preventDefault(); const r = curR(), ids = xs(r).map(e => e.id), i = ids.indexOf(g.dataset.grip), j = i + (ev.key === 'ArrowUp' ? -1 : 1);
  if (j < 0 || j >= ids.length) return; [ids[i], ids[j]] = [ids[j], ids[i]]; setDayOrder(sid(today, r.id), ids); rerender();
  document.querySelector(`[data-grip="${ids[j]}"]`)?.focus();
});

/* ---------- swipe lateral entre las pantallas principales ---------- */
// La pantalla sigue al dedo y la vecina asoma por el lado; al soltar termina de pasar o vuelve a su lugar.
const TABS = [['#/', () => home(), 'n-home'], ['#/rutinas', () => routines(), 'n-rut'], ['#/progreso', () => progress(), 'n-pro'], ['#/comidas', () => foodPage(foodDay()), 'n-com'], ['#/salud', () => healthPage(), 'n-sal']];
let MAIN, MAINF, MAINT;
// Salud es una pestaña más, salvo en la demo o con Apple Health apagado
function setTabs() { const no = DEMO || hOff, T = TABS.filter(t => !no || t[0] !== '#/salud'); MAIN = T.map(t => t[0]); MAINF = T.map(t => t[1]); MAINT = T.map(t => t[2]); const b = $('n-sal'); if (b) { b.hidden = no; b.parentElement.classList.toggle('four', no); } }
setTabs();
const mainIdx = () => { const h = hashNow(), l = /^#\/rutina\//.test(h) && liveR(); return l && h === '#/rutina/' + l.id ? MAIN.indexOf('#/rutinas') : levelOf(h === '#' ? '#/' : h); };
let sw = null;
// Barra de menú: la marca de la pestaña sigue al dedo y al soltar llega con un rebote corto; la barra se mece un poco
// y el ícono salta. Todo es transform con cuadros ya calculados, así no se traba mientras se dibuja la pantalla nueva.
// Posición en pestañas (0 = la primera). En los extremos la marca se aplasta contra el borde en vez de salirse.
const menu = { to: -1, x: 0, bar: 0, run: null, on: -1 };
const spring = (x0, to, v, z, w) => { const d = w * Math.sqrt(1 - z * z), a = x0 - to, b = (v + z * w * a) / d; return t => to + Math.exp(-z * w * t) * (a * Math.cos(d * t) + b * Math.sin(d * t)); };
function pillAt(x, v = 0) {
  const s = Math.min(0.2, Math.abs(v) * 0.025), n = MAIN.length, l = Math.min(n - 0.75, Math.max(-0.04, x - s / 2)), r = Math.max(0.75, Math.min(n + 0.04, x + 1 + s / 2));
  return `translateX(calc(${l.toFixed(4)} * (100% + 4px))) scaleX(${(r - l).toFixed(4)})`;
}
const barAt = b => `translateX(${b.toFixed(2)}px)`;
function menuOn(i) { if (menu.on === i) return; menu.on = i; MAINT.forEach((id, k) => $(id)?.classList.toggle('on', k === i)); }
function menuStop() { if (!menu.run) return; const t = (performance.now() - menu.run.t0) / 1000; if (t < menu.run.T) { menu.x = menu.run.x(t); menu.bar = menu.run.b(t); } menu.run.a.forEach(a => a.cancel()); menu.run = null; }
// Con el dedo: x sigue el arrastre
function menuDrag(x) {
  const p = $('pill'); if (!p || calm.matches || menu.to < 0) return; menuStop();
  menu.x = x; menu.bar = Math.max(-5, Math.min(5, (x - menu.to) * 8)); p.style.transform = pillAt(x); p.parentElement.style.transform = barAt(menu.bar);
  menuOn(Math.max(0, Math.min(MAIN.length - 1, Math.round(x))));
}
// Al soltar o al tocar: v = velocidad del dedo en pestañas por segundo
function menuTo(i, v = 0) {
  const p = $('pill'); if (!p || i < 0) return; const first = menu.to < 0, moved = menu.to !== i;
  if (!moved && !v && (menu.run || (menu.x === i && !menu.bar))) { menuOn(i); return; }
  menuStop(); const x0 = menu.x, b0 = menu.bar, bar = p.parentElement; menu.to = menu.x = i; menu.bar = 0; menuOn(i); p.style.transform = pillAt(i); bar.style.transform = '';
  if (first || calm.matches || !p.animate || $('boot')) return;
  // El rebote mide casi lo mismo si se avanza una pestaña o cuatro
  const D = Math.abs(i - x0), k = Math.log(Math.min(0.2, 0.15 / Math.max(D, 0.01))), z = -k / Math.hypot(Math.PI, k), T = 0.8;
  const x = spring(x0, i, Math.max(-5, Math.min(5, v)), z, 17), b = spring(b0, 0, moved ? Math.sign(i - x0) * 110 : 0, 0.4, 17), P = [], B = [];
  for (let f = 0; f <= 48; f++) { const t = f / 48 * T, e = f === 48; P.push({ transform: e ? pillAt(i) : pillAt(x(t), (x(t + 0.004) - x(t)) / 0.004) }); B.push({ transform: barAt(e ? 0 : b(t)) }); }
  menu.run = { x, b, T, t0: performance.now(), a: [p.animate(P, T * 1000), bar.animate(B, T * 1000)] };
  if (moved) $(MAINT[i])?.querySelector('svg,.lg')?.animate([{ transform: 'none' }, { transform: 'translateY(-4px) scale(1.16)', offset: 0.35 }, { transform: 'translateY(1px) scale(.95)', offset: 0.65 }, { transform: 'none' }], { duration: 460, easing: 'ease-in-out' });
}
// Regla del swipe: en el primer nivel se mueve entre las pestañas del menú; dentro de una subpantalla,
// hacia la derecha vuelve a la anterior. trail = pantallas por las que se bajó hasta aquí, cada una con su altura.
// Si una tarjeta de Firme abre Salud, eso es cambiar de pestaña: el menú marca Salud y el swipe sigue desde ahí.
let trail = [], peekHash = null, shown = null; // shown = la pantalla que se ve
const hashNow = () => location.hash || '#/';
// Pestaña a la que pertenece la lista de una rutina o una pantalla principal; -1 si es otra subpantalla
const tabOf = h => /^#\/rutina\//.test(h) ? MAIN.indexOf('#/rutinas') : levelOf(h);
const levelOf = h => /^#\/comidas(\/|$)/.test(h) ? MAIN.indexOf('#/comidas') : MAIN.indexOf(h === '#/plan' ? '#/rutinas' : h);
// Hacia dónde entra la pantalla: entre pestañas y entre ejercicios según su orden, al bajar desde la derecha y al volver desde la izquierda
function dirOf(cur, h, how) {
  if (h === cur) return 0; const a = mainIdx(), b = /^#\/rutina\//.test(h) && how === 'tab' ? MAIN.indexOf('#/rutinas') : levelOf(h);
  if (inEx(cur) && inEx(h)) return Math.sign(+h.split('/')[3] - +cur.split('/')[3]);
  if (a >= 0 && b >= 0) return Math.sign(b - a);
  return b >= 0 || trail.some(t => t.h === h) || (inEx(cur) && /^#\/rutina\//.test(h)) ? -1 : 1;
}
function track(h, how) {
  const cur = hashNow(); viaGo = h; navDir = dirOf(cur, h, how); if (h !== cur && how === 'tab') calSel = null; if (h === cur) { if (how === 'tab') trail = []; return; }
  const k = trail.findIndex(t => t.h === h), rt = cur.match(/^#\/ej\/([^/]+)/);
  if (how === 'tab' || levelOf(h) >= 0 || h === '#/rutina/' + liveR()?.id) trail = [];
  else if (k >= 0) trail.length = k;
  else if ((inEx(h) && inEx(cur)) || (rt && h === '#/rutina/' + rt[1])) return;
  else trail.push({ h: cur, y: SC().scrollTop });
}
let viaGo = null;
const isSub = () => trail.length > 0 || mainIdx() < 0;
// Al abrir la app directo en una subpantalla no hay recorrido: se vuelve a la pestaña a la que pertenece
function backTo() {
  if (trail.length) return trail[trail.length - 1];
  const [a, b] = parse();
  return { y: 0, h: a === 'ej' ? '#/rutina/' + b : ['comer', 'rapido', 'foto', 'memoria', 'editar'].includes(a) ? '#/comidas' : ['sesion', 'historial'].includes(a) ? '#/progreso' : ['ruta', 'zonas'].includes(a) ? '#/salud' : a === 'guia-foto' ? '#/medidas' : a === 'medidas' ? '#/' : '#/rutinas' };
}
// Con una rutina iniciada, la segunda pestaña es su lista de ejercicios
const tabHash = j => MAIN[j] === '#/rutinas' && liveR() ? '#/rutina/' + liveR().id : MAIN[j];
// Cambia de página en el mismo instante en que termina la animación, sin mostrar la anterior ni un cuadro
// y usando la misma página que asomó con el dedo (el), así nada se vuelve a cargar ni parpadea
function land(h, y = 0, el) {
  if (!y && levelOf(h) >= 0) calSel = null; if (hashNow() !== h) location.hash = h;
  if (el) { const v = $('view'); v.replaceChildren(...el.firstElementChild.childNodes); v._k = pageKey(); }
  route(); SC().scrollTo(0, y);
}
function peekOf(h) {
  const el = document.createElement('div'); el.className = 'peek'; el.setAttribute('aria-hidden', 'true');
  const real = $('view'), tmp = document.createElement('div'); real.id = 'view-real'; tmp.id = 'view'; tmp.className = 'w'; el.appendChild(tmp); el.style.transform = 'translateX(200%)'; document.body.appendChild(el);
  peekHash = h; try { route(); } catch (e) {} peekHash = null; tmp.removeAttribute('id'); real.id = 'view'; return el;
}
// Solo se dibuja la vecina hacia la que va el dedo; la del otro lado, si cambia de dirección
function swPeek(d) {
  if (d > 0 && sw.lh && !sw.L) { sw.L = peekOf(sw.lh); sw.L.scrollTop = sw.back ? sw.back.y : 0; }
  if (d < 0 && sw.rh && !sw.R) sw.R = peekOf(sw.rh);
}
function swSet(dx, anim) {
  const W = innerWidth, v = $('sc'), t = anim ? 'transform .24s cubic-bezier(.2,.8,.2,1)' : 'none';
  v.style.transition = t; v.style.transform = dx ? `translateX(${dx}px)` : '';
  if (sw.L) { sw.L.style.transition = t; sw.L.style.transform = `translateX(${dx - W}px)`; }
  if (sw.R) { sw.R.style.transition = t; sw.R.style.transform = `translateX(${dx + W}px)`; }
}
function swClean() { const v = $('sc'); v.style.transition = v.style.transform = ''; document.querySelectorAll('.peek').forEach(x => x.remove()); }
const slides = el => !!el && el.scrollWidth > el.clientWidth + 2; // un selector más ancho que la pantalla se desliza por dentro
document.addEventListener('touchstart', e => { if (e.touches.length !== 1 || hold || !e.target.closest?.('#sc,nav.tabs') || e.target.closest?.('input,textarea,select,canvas,[data-prof],[data-zn],[data-fc],#toast,.rest,.peek,.grip') || slides(e.target.closest?.('.seg'))) { sw = null; return; } const t = e.touches[0]; sw = { x: t.clientX, y: t.clientY, at: Date.now(), on: false, i: mainIdx(), dx: 0, back: isSub() ? backTo() : null }; }, { passive: true });
document.addEventListener('touchmove', e => {
  if (!sw || hold) return; const t = e.touches[0], dx = t.clientX - sw.x, dy = t.clientY - sw.y;
  if (!sw.on) { if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { sw = null; return; } if (Math.abs(dx) < 12 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    sw.on = true; sw.x0 = dx; sw.mx = menu.to; sw.mt = performance.now(); const sc = SC().scrollTop; sw.lh = sw.back ? sw.back.h : sw.i > 0 ? tabHash(sw.i - 1) : null; sw.rh = !sw.back && sw.i < MAIN.length - 1 ? tabHash(sw.i + 1) : null; sw.dock = $('dock').hidden; $('dock').hidden = true; swPeek(dx); SC().scrollTop = sc; }
  e.preventDefault(); let d = dx - Math.sign(dx) * 12; swPeek(d); if ((d > 0 && !sw.L) || (d < 0 && !sw.R)) d *= 0.25; sw.dx = d; swSet(d, false);
  // Al volver de una subpantalla la marca solo se mueve si la anterior es de otra pestaña
  const h = d > 0 ? sw.lh : sw.rh, to = h ? tabOf(h) : -1, m = menu.to, x = to >= 0 ? m + (to - m) * Math.abs(d) / innerWidth : sw.back ? m : m - d / innerWidth, now = performance.now();
  if (now > sw.mt) sw.v = (x - sw.mx) / (now - sw.mt) * 1000; sw.mx = x; sw.mt = now; menuDrag(x);
}, { passive: false });
function swEnd(ev) {
  if (!sw) return; const s = sw; if (!s.on) { sw = null; return; }
  const W = innerWidth, fast = Math.abs(s.dx) / Math.max(1, Date.now() - s.at) > 0.5, dir = s.dx < 0 ? 1 : -1, ok = ev?.type !== 'touchcancel' && (dir > 0 ? s.R : s.L) && (Math.abs(s.dx) > W * 0.28 || (fast && Math.abs(s.dx) > 40));
  noClickUntil = Date.now() + 350; swSet(ok ? -dir * W : 0, true);
  { const to = ok ? tabOf(dir > 0 ? s.rh : s.lh) : -1; menuTo(to >= 0 ? to : menu.to, performance.now() - s.mt < 80 ? s.v || 0 : 0); }
  setTimeout(() => { sw = null; if (!ok) { swClean(); if (!s.back) return rerender(); $('dock').hidden = s.dock; return watchVideos(); } if (s.back) trail.pop(); land(dir > 0 ? s.rh : s.lh, s.back ? s.back.y : 0, dir > 0 ? s.R : s.L); swClean(); }, 250);
}
// El gesto propio de Safari para volver parte en el borde y chocaba con este: en el borde solo queda el de la app
document.addEventListener('touchstart', e => { const x = e.touches[0].clientX; if (e.touches.length === 1 && e.cancelable && (x < 14 || x > innerWidth - 14)) e.preventDefault(); }, { passive: false });
document.addEventListener('touchend', swEnd); document.addEventListener('touchcancel', swEnd);

/* ---------- arranque ---------- */
// Pantalla de carga con el logo: al abrir la app queda al menos 2,5 s, mientras cargan los datos; máximo 6 s si la red está lenta.
// Con los datos del teléfono ya se puede partir: lo nuevo del servidor entra después, sin salto.
const t0 = +sessionStorage.getItem('mg-t0') || Date.now() - performance.now(); sessionStorage.removeItem('mg-t0');
let bootDone, fresh = false; const bootReady = new Promise(r => bootDone = r);
Promise.all([new Promise(r => setTimeout(r, Math.max(0, 2500 - (Date.now() - t0)))), Promise.race([bootReady, new Promise(r => setTimeout(r, 6000))])])
  .then(() => { const b = $('boot'); if (!b) return; b.classList.add('out'); setTimeout(() => b.remove(), 450); setTimeout(warmVideos, 1500); });
// Trae todo del servidor. Si mientras bajaba marcaste o cambiaste algo, esa copia ya es vieja: se pide de nuevo en vez de pisar lo tuyo.
let loading = null;
const loadState = () => loading ||= (async () => {
  try {
    for (let i = 0; i < 4; i++) {
      settle(); await flush(); const n = edits, st = await api('GET', '/state');
      if (n !== edits) continue;
      // Lo que aún no llega al servidor manda sobre lo descargado
      const own = Object.keys(queue()).filter(k => !/^(food|menu|fact):/.test(k));
      const keep = R.length && own.some(k => !k.startsWith('ses:')); fresh = !keep;
      if (keep) ingestFood(st);
      else { const old = SES; ingest(st); own.forEach(k => { const s = old[k.slice(4)]; if (s) SES[s.id] = s; }); }
      cacheState(); if (!sw && !hold && !drag) rerender(); break;
    }
  } catch (e) { if (!R.length) $('view').innerHTML = '<p class="mute" style="padding-top:40px">No se pudo cargar. Revisa tu conexión y vuelve a abrir la app.</p>'; else showOffline(true); }
  finally { loading = null; bootDone(); }
})();
(async () => {
  try { const c = JSON.parse(localStorage.getItem(CACHE) || 'null'); if (c) { ingest(c); } } catch (e) {}
  fetch('/catalog.json').then(r => r.json()).then(d => { CAT = d.exercises; CAT.forEach(x => CB[x.s] = x); if (R.length && !sw && !hold && !drag) rerender(); }).catch(() => {});
  if (R.length) { route(); bootDone(); }
  if (DEMO) { const bar = document.createElement('div'); bar.className = 'demobar'; bar.textContent = 'Demo con datos de ejemplo. Lo que marques queda solo en este teléfono.'; document.body.prepend(bar); if (R.length) return; }
  await loadState();
})();
// Versión nueva publicada: sw.js la baja entera por detrás. Si llega durante la pantalla de carga se usa al tiro;
// si no, la próxima vez que abras la app o vuelvas a ella después de un rato, nunca en medio de una rutina.
if ('serviceWorker' in navigator) {
  const build = document.querySelector('meta[name=build]')?.content; let stale = false, hidAt = 0;
  const renew = () => { settle(); sessionStorage.setItem('mg-t0', t0); location.reload(); };
  navigator.serviceWorker.register('/sw.js').then(r => r.update()).catch(() => {});
  navigator.serviceWorker.addEventListener('controllerchange', async () => { if (!(await caches.keys()).some(k => k.startsWith('firme-') && k !== 'firme-datos' && k !== 'firme-' + build)) return; const b = $('boot'); if (b && !b.classList.contains('out')) renew(); else stale = true; });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { hidAt = Date.now(); return; }
    if (stale && Date.now() - hidAt > 6e5 && !liveR() && !plate) { location.reload(); return; }
    navigator.serviceWorker.getRegistration().then(r => r?.update()).catch(() => {});
  });
}
loadHealth(); trackOpen(); document.addEventListener('visibilitychange', () => { if (!document.hidden) trackOpen(); });

/* ---------- campos de números: al tocar se selecciona todo; en el peso aparecen − y + ---------- */
const isNumIn = t => t && t.tagName === 'INPUT' && (t.inputMode === 'decimal' || t.inputMode === 'numeric');
const isKgIn = t => t && t.tagName === 'INPUT' && !('big' in t.dataset) && !t.closest('.f-hoja') && ['kg', 'reps', 'seconds'].includes(t.dataset.f || (t.dataset.w ? 'kg' : ''));
const stepOf = (t, v) => t.dataset.f === 'reps' ? [1, 'rep'] : t.dataset.f === 'seconds' ? [5, 's'] : [v < 30 ? 2.5 : 5, 'kg'];
let stepEl = null, stepFor = null;
function selAll(t) { setTimeout(() => { try { t.setSelectionRange(0, t.value.length); } catch (e) { t.select(); } }, 30); }
function placeStep() { if (!stepEl || !stepFor) return; const host = stepFor.closest('.tr, .obj') || stepFor.parentElement; if (stepEl.parentElement !== host) host.appendChild(stepEl);
  // − a la izquierda y + a la derecha del número; el hueco del medio deja ver y tocar el número.
  const tr = stepFor.getBoundingClientRect(), hr = host.getBoundingClientRect(), gap = stepEl.querySelector('span'), bw = stepEl.querySelector('button').offsetWidth;
  gap.style.width = tr.width + 'px'; const h = stepEl.offsetHeight;
  stepEl.style.left = Math.max(0, tr.left - hr.left - bw - 4) + 'px'; stepEl.style.top = (tr.top - hr.top + tr.height / 2 - h / 2) + 'px'; }
function showStep(t) {
  stepFor = t; if (!stepEl) { stepEl = document.createElement('div'); stepEl.id = 'stepper'; stepEl.innerHTML = '<button type="button" data-step="-1" aria-label="Bajar">−</button><span></span><button type="button" data-step="1" aria-label="Subir">+</button>'; document.body.appendChild(stepEl);
    stepEl.addEventListener('pointerdown', e => e.preventDefault()); stepEl.addEventListener('mousedown', e => e.preventDefault());
    stepEl.addEventListener('click', e => { const b = e.target.closest('[data-step]'); if (!b || !stepFor) return; const v = +String(stepFor.value).replace(',', '.') || 0, st = stepOf(stepFor, v)[0], nv = Math.max(0, Math.round((v + st * +b.dataset.step) * 10) / 10);
      stepFor.value = dc(nv); stepFor.dispatchEvent(new Event('input', { bubbles: true })); stepLabel(); selAll(stepFor); navigator.vibrate?.(8); }); }
  stepLabel(); stepEl.hidden = false; placeStep();
}
function stepLabel() { if (!stepEl || !stepFor) return; const v = +String(stepFor.value).replace(',', '.') || 0; const [st, u] = stepOf(stepFor, v); stepEl.querySelector('[data-step="-1"]').setAttribute('aria-label', u === 'kg' ? 'Bajar peso' : 'Bajar'); stepEl.querySelector('[data-step="1"]').setAttribute('aria-label', u === 'kg' ? 'Subir peso' : 'Subir'); }
function stepOn() { return stepFor && !stepEl.hidden && stepFor.isConnected; }
function hideStep() { if (stepEl) stepEl.hidden = true; stepFor = null; }
document.addEventListener('focusin', e => { const t = e.target; if (isNumIn(t)) selAll(t); if (isKgIn(t)) showStep(t); else hideStep(); });
document.addEventListener('focusout', e => { if (isKgIn(e.target)) setTimeout(() => { if (!isKgIn(document.activeElement)) hideStep(); }, 120); });
document.addEventListener('keydown', e => { if (e.key === 'Enter' && isNumIn(e.target)) e.target.blur(); });
// Tocar cualquier otra parte de la pantalla cierra el teclado (iOS no siempre lo hace solo). Deslizar no lo cierra.
{ let tx = 0, ty = 0;
  document.addEventListener('touchstart', e => { const p = e.touches[0]; tx = p.clientX; ty = p.clientY; }, { passive: true });
  document.addEventListener('touchend', e => { const a = document.activeElement, p = e.changedTouches[0]; if (!isTyping(a) || Math.abs(p.clientX - tx) > 10 || Math.abs(p.clientY - ty) > 10) return;
    const t = e.target; if (t === a || (t.closest && (t.closest('#stepper button') || isTyping(t) || t.closest('label')))) return; a.blur(); }, { passive: true });
  document.addEventListener('mousedown', e => { const a = document.activeElement, t = e.target; if (isTyping(a) && t !== a && !(t.closest && (t.closest('#stepper') || isTyping(t) || t.closest('label')))) a.blur(); }); }
// Con el teclado abierto se esconden la barra de menú y Anterior/Siguiente, para que no tapen la tabla.
const isTyping = t => t && (t.tagName === 'TEXTAREA' || (t.tagName === 'INPUT' && !['checkbox', 'radio', 'button', 'file', 'date'].includes(t.type)));
document.addEventListener('focusin', e => { if (isTyping(e.target)) document.body.classList.add('kb'); });
document.addEventListener('focusout', () => setTimeout(() => { if (!isTyping(document.activeElement)) document.body.classList.remove('kb'); }, 120));

// Agitar el iPhone ofrecía "Deshacer escritura" si antes se había escrito algo. No hay ajuste web para apagarlo, pero sin historial
// de escritura iOS no pregunta. Safari borra el historial de toda la página al cerrar un marco: se crea uno vacío y se quita al tiro.
const forgetUndo = () => { const f = document.createElement('iframe'); f.hidden = true; f.title = ''; document.body.appendChild(f); f.remove(); };
let undoT = 0;
document.addEventListener('input', e => { if (isTyping(e.target)) { clearTimeout(undoT); undoT = setTimeout(forgetUndo, 250); } });
document.addEventListener('focusout', e => { if (isTyping(e.target)) { clearTimeout(undoT); undoT = setTimeout(forgetUndo, 0); } });

/* ---------- mover un entrenamiento: mantener presionado un día y arrastrarlo ---------- */
// Nada se selecciona en la app (styles.css). iOS a veces ignora user-select al mantener presionado: aquí se corta también la selección y el menú contextual, salvo donde se escribe
['selectstart', 'contextmenu'].forEach(t => document.addEventListener(t, e => { const n = e.target.nodeType === 3 ? e.target.parentElement : e.target; if (!isTyping(n)) e.preventDefault(); }));
let hold = null, noClickUntil = 0;
function holdStart(el, x, y) {
  holdEnd(true); const from = el.dataset.day;
  hold = { el, from, x, y, on: false, to: null, timer: setTimeout(() => {
    const r = forecast(400)[from]; if (!r) { hold = null; return; }
    hold.on = true; el.classList.add('lift'); navigator.vibrate?.(15);
    const g = document.createElement('div'); g.id = 'ghost'; g.textContent = r.name; g.style.background = r.color; g.style.color = inkOn(r.color); document.body.appendChild(g); hold.g = g; holdMove(x, y);
  }, 450) };
}
function holdMove(x, y, ev) {
  if (!hold) return;
  if (!hold.on) { if (Math.hypot(x - hold.x, y - hold.y) > 10) holdEnd(true); return; }
  ev?.preventDefault();
  hold.g.style.transform = `translate(${x - 40}px, ${y - 52}px)`;
  const t = document.elementFromPoint(x, y)?.closest('[data-day]'), ok = t && t.dataset.day >= today && !doneOn(t.dataset.day).length ? t : null;
  if (hold.tEl && hold.tEl !== ok) hold.tEl.classList.remove('drop');
  if (ok && ok !== hold.el) ok.classList.add('drop');
  hold.tEl = ok; hold.to = ok ? ok.dataset.day : null;
}
function holdEnd(cancel) {
  if (!hold) return; const h = hold; hold = null; clearTimeout(h.timer);
  h.el.classList.remove('lift'); h.tEl?.classList.remove('drop'); h.g?.remove();
  if (h.on) { noClickUntil = Date.now() + 400; if (!cancel && h.to && h.to !== h.from) moveTraining(h.from, h.to); }
}
document.addEventListener('touchstart', e => { const c = e.target.closest?.('[data-fc]'); if (c && e.touches.length === 1) holdStart(c, e.touches[0].clientX, e.touches[0].clientY); }, { passive: true });
document.addEventListener('touchmove', e => { if (hold) holdMove(e.touches[0].clientX, e.touches[0].clientY, e); }, { passive: false });
document.addEventListener('touchend', () => holdEnd(false)); document.addEventListener('touchcancel', () => holdEnd(true));
document.addEventListener('mousedown', e => { const c = e.target.closest?.('[data-fc]'); if (c && e.button === 0) holdStart(c, e.clientX, e.clientY); });
document.addEventListener('mousemove', e => { if (hold) holdMove(e.clientX, e.clientY, e); });
document.addEventListener('mouseup', () => holdEnd(false));
}
