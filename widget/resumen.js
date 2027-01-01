// Resumen abierto para el widget del iPhone (Cloudflare Pages, proyecto aparte de la app).
// Solo lee, y solo responde en una ruta larga y secreta (variable RUTA). Todo lo demás es 404.
// Entrega únicamente: rutina que toca, Índice FIRME, días entrenados de esta semana, último día y racha.
// Las reglas son las mismas de public/app.js (forecast, ixDay, weekStreak): si cambian allá, cambian aquí.
// Se revisa con: node scripts/test-resumen.mjs
const DAY = 864e5, GAP = 2;
const N = s => Math.round(Date.parse(s + 'T00:00Z') / DAY);        // fecha local -> número de día
const F = n => new Date(n * DAY).toISOString().slice(0, 10);       // número de día -> fecha
const WD = n => (n + 4) % 7;                                       // 0 = domingo
const MON = n => n - (WD(n) + 6) % 7;                              // lunes de esa semana

// Igual que en public/app.js.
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
const median = a => { const b = [...a].sort((x, y) => x - y), m = b.length >> 1; return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2; };

export function resumen(st, today) {
  const T = N(today), active = (st.groups.find(g => +g.active) || st.groups[0] || { id: 'g1' }).id;
  const RB = Object.fromEntries(st.routines.map(r => [r.id, { ...r, ex: [] }])), assist = new Set();
  st.exercises.forEach(e => { RB[e.routine_id]?.ex.push(e); if (e.kind === 'asistida') assist.add(e.slug); });
  const R = Object.values(RB).filter(r => (r.group_id || 'g1') === active).sort((a, b) => a.position - b.position);
  const go = new Set(st.plan.filter(p => RB[p.routine_id]).map(p => +p.weekday)), pins = Object.fromEntries(st.days.map(d => [d.date, d.routine_id]));
  const SES = Object.fromEntries(st.sessions.map(s => [s.id, { date: s.date, r: s.routine_id, sets: [], len: {} }]));
  st.sets.forEach(x => { const s = SES[x.session_id]; if (!s) return; s.sets.push(x); s.len[x.re_id] = Math.max(s.len[x.re_id] || 0, x.set_index + 1); });
  const S = Object.values(SES).filter(s => s.sets.some(x => x.ok)).sort((a, b) => a.date < b.date ? -1 : 1);
  const past = S.filter(s => s.date <= today), last = past.length ? past[past.length - 1].date : null;

  // Lo que toca desde un día (forecast), si no se entrena antes de ese día
  const desde = T0 => {
    const lastOf = Object.fromEntries(R.map(r => [r.id, S.filter(s => s.r === r.id).map(s => s.date).pop() || '0'])), next = [];
    let prev = Object.values(lastOf).sort().pop() || '0';
    for (let n = T0; R.length && n < T0 + 21; n++) {
      const ds = F(n), started = n === T0 && R.find(r => lastOf[r.id] === ds);
      if (started) { prev = ds; continue; }
      const pinned = R.find(r => r.id === pins[ds]), old = !!RB[pins[ds]] && !pinned;
      if (!pinned && ((ds in pins && !old) || !go.has(WD(n)) || (prev > '0' && n - N(prev) < GAP))) continue;
      const soon = new Set(Object.entries(pins).filter(([d, id]) => id && d > ds && d <= F(n + 10)).map(([, id]) => id));
      const by = (a, b) => (lastOf[a.id] < lastOf[b.id] ? -1 : lastOf[a.id] > lastOf[b.id] ? 1 : 0);
      const r = pinned || R.filter(x => !soon.has(x.id)).sort((a, b) => by(a, b) || a.position - b.position)[0] || [...R].sort(by)[0];
      next.push({ fecha: ds, rutina: r.name, color: r.color }); lastOf[r.id] = prev = ds;
    }
    const lunes = MON(T0); return next.filter((x, i) => i < 2 || N(x.fecha) < lunes + 7);
  };

  // Días entrenados de esta semana (lunes a domingo), para los puntos del widget
  const A = MON(T), ss = S.filter(s => N(s.date) >= A && N(s.date) < A + 7);

  // Índice FIRME (ixDay e ixNow): últimos 28 días en 4 bloques, lo más nuevo pesa más
  const target = Math.max(1, Math.min(3, go.size || 3)), s0 = S.length ? N(S[0].date) : T;
  const planned = s => RB[s.r] ? Math.max(1, RB[s.r].ex.reduce((n, e) => n + (e.kind === 'cardio' ? 1 : e.sets), 0)) : Object.values(s.len).reduce((a, b) => a + b, 0);
  const H = {};
  S.forEach(s => { const by = {}; s.sets.forEach(x => { if (!x.ok || assist.has(x.slug) || !(x.kg > 0) || !(x.reps > 0)) return; by[x.slug] = Math.max(by[x.slug] || 0, x.kg * (1 + Math.min(x.reps, 30) / 30)); }); Object.entries(by).forEach(([k, rm]) => (H[k] ||= []).push({ date: s.date, rm })); });
  // Kilos movidos de una sesión (vol)
  const cardio = x => x.minutes != null && x.reps == null && x.kg == null, kgOf = s => s.sets.reduce((n, x) => x.ok && !cardio(x) ? n + (+x.reps || 0) * (+x.kg || 0) : n, 0);
  const hx = hxRows(st.health, st.workouts);
  const ixDay = D => indice(carry(IX_CARRY.map((_, j) => {
    const b = D + 1 - 7 * j, a = b - 7, s7 = S.filter(s => N(s.date) >= a && N(s.date) < b), act = Math.max(0, Math.min(7, b - s0));
    const ok = s7.reduce((n, s) => n + s.sets.filter(x => x.ok).length, 0), plan = s7.reduce((n, s) => n + planned(s), 0), cump = plan ? Math.min(1, ok / plan) : 0;
    const sc = []; Object.values(H).forEach(L => { const cur = L.filter(v => N(v.date) >= a && N(v.date) < b), pre = L.filter(v => N(v.date) < a); if (!cur.length || !pre.length) return; const c = Math.max(...cur.map(v => v.rm)), p = Math.max(...pre.slice(-3).map(v => v.rm)); sc.push(c > p * 1.005 ? 1 : c >= p * 0.995 ? 0.6 : 0.2); });
    const prog = !s7.length ? 0 : sc.length ? sc.reduce((x, y) => x + y, 0) / sc.length : null;
    const back = S.filter(s => N(s.date) < a).map(s => [a - 7 * Math.ceil((a - N(s.date)) / 7), kgOf(s)]).filter(([m]) => m >= s0).map(([m, v]) => [F(m), v]), carga = loadScore(back, s7.reduce((n, s) => n + kgOf(s), 0)), gym = {}; s7.forEach(s => { (gym[s.date] ||= []).push(...s.sets.filter(x => x.ok && cardio(x))); });
    return ixBlock({ act, target, days: new Set(s7.map(s => s.date)).size, cump, carga: carga && carga.s, prog, food: foodScore(st.foods, st.goals, F(a), F(b), today), hp: healthParts(hx, F(a), F(b), today, gym) });
  })).V).idx, idx = T - 1 < s0 ? ixDay(T) : Math.max(ixDay(T), ixDay(T - 1));

  // Racha en semanas seguidas (weekStreak)
  const weeks = new Set(S.map(s => MON(N(s.date)))); let racha = 0, w = weeks.has(A) ? A : A - 7; while (weeks.has(w)) { racha++; w -= 7; }

  return { hoy: today, indice: idx, racha, ultimo: last,
    semana: ss.map(s => ({ fecha: s.date, color: RB[s.r]?.color || '#ff5a1f' })), sigue: desde(T),
    // El widget se actualiza dos veces al día: así, si pasa la medianoche sin entrenar, igual sabe qué toca
    dias: [1, 2, 3].map(k => ({ fecha: F(T + k), sigue: desde(T + k) })) };
}

const H = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow', 'Referrer-Policy': 'no-referrer' };
const no = () => new Response('{}', { status: 404, headers: H });
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method !== 'GET' || !env.RUTA || env.RUTA.length < 32 || url.pathname !== '/' + env.RUTA) return no();
    let today; const day = tz => new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
    try { today = day(url.searchParams.get('zona') || 'America/Santiago'); } catch { today = day('America/Santiago'); }
    try {
      const q = s => env.DB.prepare(s), [routines, exercises, plan, sessions, sets, days, groups, foods, goals, health, workouts] = (await env.DB.batch([
        q('SELECT id, name, color, position, group_id FROM routines WHERE archived = 0 ORDER BY position, created_at'),
        q('SELECT routine_id, slug, kind, sets FROM routine_exercises'),
        q('SELECT weekday, routine_id FROM plan'),
        q('SELECT id, date, routine_id FROM sessions ORDER BY date'),
        q('SELECT session_id, re_id, slug, set_index, reps, kg, minutes, ok, done_at FROM set_logs'),
        q("SELECT date, routine_id FROM day_overrides WHERE date >= date('now', '-7 days')"),
        q('SELECT id, active FROM routine_groups ORDER BY position, created_at'),
        // Las comidas solo entran al cálculo del índice: nunca salen en la respuesta
        q("SELECT date, kcal, protein FROM food_logs WHERE date >= date('now', '-31 days') ORDER BY date, position, created_at"),
        q('SELECT date, kcal, protein, spend FROM food_goals ORDER BY date'),
        // Los datos del reloj, igual: solo cuentan en el índice, y no se leen si Apple Health está apagado
        q("SELECT date, key, value FROM health_daily WHERE key IN ('sueno', 'dormir', 'pulso', 'pasos') AND date >= date('now', '-60 days') AND NOT EXISTS (SELECT 1 FROM app_flags WHERE key = 'salud' AND value = 'off')"),
        q("SELECT date, name, start, minutes FROM health_workouts WHERE date >= date('now', '-31 days') AND NOT EXISTS (SELECT 1 FROM app_flags WHERE key = 'salud' AND value = 'off')"),
      ])).map(r => r.results);
      return new Response(JSON.stringify(resumen({ routines, exercises, plan, sessions, sets, days, groups, foods, goals, health, workouts }, today)), { headers: H });
    } catch { return new Response('{}', { status: 503, headers: H }); }
  },
};
