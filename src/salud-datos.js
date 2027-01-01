// Convierte el JSON de Health Auto Export (versión 2) a filas por día. Formato:
// https://help.healthyapps.dev/en/health-auto-export/export-format
export async function sha256(s) {
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, '0')).join('');
}

// Nombre de la métrica: [clave en FIRME, máximo creíble en un día, se suma]
const M = {
  active_energy: ['activa', 15000, 1], active_energy_burned: ['activa', 15000, 1],
  basal_energy_burned: ['reposo', 10000, 1], resting_energy: ['reposo', 10000, 1], basal_energy: ['reposo', 10000, 1],
  step_count: ['pasos', 200000, 1], steps: ['pasos', 200000, 1],
  weight_body_mass: ['peso', 400, 0], body_mass: ['peso', 400, 0], weight: ['peso', 400, 0],
  time_in_daylight: ['luz', 1440, 1], flights_climbed: ['pisos', 1000, 1], apple_stand_hour: ['pie', 24, 1], // minutos de luz de día, pisos subidos y horas del día en que se paró
  body_fat_percentage: ['grasa', 75, 0], lean_body_mass: ['magra', 300, 0], // de la pesa de la casa: % de grasa y kilos sin grasa
  resting_heart_rate: ['pulso', 250, 0],
  walking_heart_rate_average: ['caminar', 250, 0], // pulso promedio al caminar
  heart_rate_variability: ['vfc', 400, 0], vo2_max: ['vo2', 100, 0], blood_oxygen_saturation: ['oxigeno', 100, 0],
  breathing_disturbances: ['alterac', 200, 0], respiratory_rate: ['respira', 80, 0], apple_sleeping_wrist_temperature: ['muneca', 45, 0], // alteraciones por hora, respiraciones por minuto y °C, al dormir
  // variabilidad del pulso (SDNN, ms) VO2 máx (ml/kg/min) y oxígeno en la sangre (%)
};
const n = v => typeof v === 'number' && isFinite(v) ? v : typeof v === 'string' && v.trim() && isFinite(+v) ? +v : null;
const round = (v, k = 100) => v === null ? null : Math.round(v * k) / k;
const conv = (v, u) => { u = String(u || '').toLowerCase(); return v === null ? null : u === 'kj' ? v / 4.184 : u === 'lb' || u === 'lbs' ? v * 0.45359237 : u === 'st' ? v * 6.35029318 : u === 'mi' ? v * 1.609344 : u === 'm' ? v / 1000 : u === 'degf' || u === '°f' ? (v - 32) / 1.8 : v; };
const q = o => o && typeof o === 'object' ? conv(n(o.qty), o.units) : n(o);
// "2026-12-25 14:30:00 -0300" (o con AM/PM): se usa la hora local del teléfono, sin convertir
function when(s) {
  const m = /^(\d{4}-\d{2}-\d{2})[ T](\d{1,2}):(\d{2})(?::(\d{2}))?(?:[\s\u202f]*([ap])\.?[\s\u00a0]*m)?/i.exec(String(s || '')); if (!m) return null;
  let h = +m[2]; if (m[5]) h = h % 12 + (m[5].toLowerCase() === 'p' ? 12 : 0);
  return { date: m[1], hm: `${String(h).padStart(2, '0')}:${m[3]}`, exact: m[3] === '00' && (m[4] || '00') === '00' };
}

// El mismo texto, pero como instante UTC en milisegundos. Sin zona horaria no se puede cruzar con las series: null
function instant(s) {
  const w = when(s), z = /([+-])(\d{2}):?(\d{2})\s*$/.exec(String(s || '')); if (!w || !z) return null;
  const sec = /\d{1,2}:\d{2}:(\d{2})/.exec(s), t = Date.parse(`${w.date}T${w.hm}:${sec ? sec[1] : '00'}Z`);
  return isNaN(t) ? null : t - (z[1] === '-' ? -1 : 1) * (+z[2] * 60 + +z[3]) * 6e4;
}
// Pulso y calorías de un entrenamiento en tramos de 10 s: por segundo serían miles de filas. Incluye los 2 minutos de recuperación del final.
const TRAMO = 1e4, arr = v => Array.isArray(v) ? v : [];
function pulseOf(id, x) {
  const B = new Map(), at = s => { const t = instant(s); if (t === null) return null; const k = Math.floor(t / TRAMO) * TRAMO; if (!B.has(k)) B.set(k, { s: 0, n: 0, max: null, kcal: null }); return B.get(k); };
  for (const p of [...arr(x.heartRateData), ...arr(x.heartRateRecovery)]) {
    const avg = n(p?.Avg) ?? n(p?.qty), hi = n(p?.Max) ?? avg; if (avg === null || avg < 25 || avg > 250 || hi > 250) continue;
    const b = at(p.date); if (b) { b.s += avg; b.n++; b.max = Math.max(b.max ?? 0, hi); }
  }
  for (const p of arr(x.activeEnergy)) { const v = conv(n(p?.qty), p?.units); if (v === null || v < 0) continue; const b = at(p.date); if (b) b.kcal = (b.kcal || 0) + v; }
  return [...B].sort((a, b) => a[0] - b[0]).map(([t, b]) => ({ id, at: new Date(t).toISOString(), avg: b.n ? round(b.s / b.n, 10) : null, max: round(b.max, 10), kcal: round(b.kcal, 1000) }));
}

// Ruta: el GPS del reloj da un punto por segundo. Se botan los puntos imprecisos, se suaviza la altura y quedan hasta 1500 puntos.
const RUTA = 1500, mts = o => { const v = n(o?.qty ?? o), u = String(o?.units || 'm').toLowerCase(); return v === null || v < 0 ? null : u === 'ft' ? v * 0.3048 : u === 'km' ? v * 1000 : u === 'mi' ? v * 1609.344 : v; };
function meters(a, b) { const k = Math.PI / 180, x = (b.lon - a.lon) * k * Math.cos((a.lat + b.lat) / 2 * k), y = (b.lat - a.lat) * k; return Math.hypot(x, y) * 6371000; }
function routeOf(id, x) {
  const G = []; for (const p of arr(x.route)) {
    const lat = n(p?.latitude), lon = n(p?.longitude), acc = n(p?.horizontalAccuracy), va = n(p?.verticalAccuracy), t = instant(p?.timestamp);
    if (t === null || lat === null || lon === null || Math.abs(lat) > 85 || Math.abs(lon) > 180 || (acc !== null && (acc < 0 || acc > 50))) continue;
    G.push({ t, lat, lon, alt: va !== null && (va < 0 || va > 50) ? null : n(p.altitude) });
  }
  G.sort((a, b) => a.t - b.t); if (G.length < 10) return null;
  // Altura: promedio de los 15 segundos antes y después, porque salta un par de metros aunque estés quieto
  let i = 0, j = 0, s = 0, c = 0; const add = (p, k) => { if (p.alt !== null) { s += k * p.alt; c += k; } };
  for (const p of G) { while (j < G.length && G[j].t <= p.t + 15e3) add(G[j++], 1); while (G[i].t < p.t - 15e3) add(G[i++], -1); p.h = c ? s / c : null; }
  // Se avanza de a 8 metros o más: así el temblor del GPS al estar parado no suma distancia. Un salto imposible (más de 40 m/s) se bota.
  const K = [{ ...G[0], d: 0 }]; let moving = 0;
  for (const p of G.slice(1)) { const a = K[K.length - 1], m = meters(a, p), sec = (p.t - a.t) / 1000; if (sec <= 0 || m < 8 || m / sec > 40) continue; K.push({ ...p, d: a.d + m }); if (m / sec > 0.3) moving += sec; }
  if (K.length < 5) return null;
  // Desnivel: una subida o bajada cuenta desde 4 metros. Si Apple manda el suyo, vale el de Apple, que usa el altímetro del reloj.
  let up = 0, down = 0, ref = null; const H = G.filter(p => p.h !== null).map(p => p.h), A = K.filter(p => p.h !== null).map(p => p.h);
  for (const h of A) { if (ref === null) ref = h; else if (h - ref >= 4) { up += h - ref; ref = h; } else if (ref - h >= 4) { down += ref - h; ref = h; } }
  const pick = (L, m) => L.length <= m ? L : Array.from({ length: m }, (_, k) => L[Math.round(k * (L.length - 1) / (m - 1))]), r1 = v => round(v, 10);
  const la = K.map(p => p.lat), lo = K.map(p => p.lon), mm = (L, f) => L.reduce((a, b) => f(a, b)), y0 = mm(la, Math.max), y1 = mm(la, Math.min), x0 = mm(lo, Math.min), x1 = mm(lo, Math.max), cs = Math.cos((y0 + y1) / 2 * Math.PI / 180), z = Math.max((x1 - x0) * cs, y0 - y1) || 1;
  const px = (100 - (x1 - x0) * cs / z * 100) / 2, py = (100 - (y0 - y1) / z * 100) / 2, deg = String(x.temperature?.units || '').toLowerCase(), T = n(x.temperature?.qty), ef = n(x.effortScore?.qty ?? x.effortScore) ?? n(x.estimatedEffortScore?.qty ?? x.estimatedEffortScore), hu = n(x.humidity?.qty ?? x.humidity);
  return { id, start: new Date(K[0].t).toISOString(), up: round(mts(x.elevationUp) ?? (A.length ? up : null), 1), down: round(mts(x.elevationDown) ?? (A.length ? down : null), 1),
    alt_min: H.length ? round(mm(H, Math.min), 1) : null, alt_max: H.length ? round(mm(H, Math.max), 1) : null, moving: r1(moving / 60), temp: T === null ? null : r1(/f/.test(deg) ? (T - 32) / 1.8 : T), humidity: hu === null ? null : round(hu, 1), effort: ef !== null && ef >= 1 && ef <= 10 ? r1(ef) : null,
    mini: JSON.stringify(pick(K, 60).map(p => [Math.round(px + (p.lon - x0) * cs / z * 100), Math.round(py + (y0 - p.lat) / z * 100)])),
    points: JSON.stringify(pick(K, RUTA).map(p => [Math.round((p.t - K[0].t) / 1000), round(p.lat, 1e5), round(p.lon, 1e5), r1(p.h), Math.round(p.d)])) };
}

function clock(s, day) { const w = when(s); return w && (Date.parse(w.date) - Date.parse(day)) / 36e5 + +w.hm.slice(0, 2) + w.hm.slice(3) / 60; }

export function parseHealth(body) {
  const data = body?.data, D = {}, unknown = [], out = { daily: [], workouts: [], pulse: [], routes: [], unknown, extra: [] };
  if (!data || typeof data !== 'object' || !(Array.isArray(data.metrics) || Array.isArray(data.workouts))) return { ...out, error: 'El envío no trae métricas ni entrenamientos en el formato esperado.' };
  const raw = { ...out, error: 'Activa "Resumir datos" y elige Día en "Agrupación temporal". Sin eso los pasos del iPhone y del reloj se contarían dos veces.' };
  for (const m of data.metrics || []) {
    const name = String(m?.name || '').toLowerCase(), L = Array.isArray(m?.data) ? m.data : [];
    if (name === 'sleep_analysis') {
      for (const x of L) {
        const w = when(x?.date); if (!w) continue; if ('value' in x) return raw;
        const st = { profundo: n(x.deep), rem: n(x.rem), nucleo: n(x.core) };
        const total = n(x.totalSleep) || (n(x.asleep) || 0) + (st.profundo || 0) + (st.rem || 0) + (st.nucleo || 0);
        for (const [k, v] of Object.entries({ sueno: total, ...st })) if (v > 0 && v <= 24) D[w.date + ' ' + k] = v;
        const aw = n(x.awake); if (total > 0 && aw !== null && aw >= 0 && aw <= 12) D[w.date + ' despierto'] = aw; // horas despierto entre que se durmió y se levantó
        // Horario, en horas desde la medianoche del día en que despierta: 23:30 de la noche anterior es -0,5
        const a = clock(x.sleepStart, w.date), b = clock(x.sleepEnd, w.date);
        if (total > 0 && a !== null && b !== null && a >= -6 && a <= 10 && b > a && b <= 18) { D[w.date + ' dormir'] = a; D[w.date + ' despertar'] = b; }
      }
      continue;
    }
    if (name === 'heart_rate') { // solo el mínimo y el máximo del día
      for (const x of L) {
        const w = when(x?.date), lo = n(x?.Min), hi = n(x?.Max); if (!w || lo === null || hi === null || lo < 25 || hi > 250 || hi < lo) continue;
        const a = w.date + ' pmin', b = w.date + ' pmax'; D[a] = Math.min(D[a] ?? lo, lo); D[b] = Math.max(D[b] ?? hi, hi);
      }
      continue;
    }
    const def = Object.hasOwn(M, name) ? M[name] : null;
    if (!def) { if (name) { unknown.push(name.slice(0, 40)); const F = L.map(x => when(x?.date)?.date).filter(Boolean).sort(); if (F.length) out.extra.push({ name: name.slice(0, 40), info: `${String(m.units || '').slice(0, 20)} · ${F.length} · ${F[F.length - 1]}` }); } continue; }
    const [key, max, sum] = def, pts = {};
    for (const x of L) { const w = when(x?.date), v = conv(n(x?.qty) ?? n(x?.Avg), m.units); if (w && (v > 0 || (v === 0 && key === 'alterac'))) (pts[w.date] ||= []).push({ v, exact: w.exact, hm: w.hm }); }
    for (const [date, P] of Object.entries(pts)) {
      if (sum && P.length > 1 && P.some(p => !p.exact)) return raw;
      const v = sum ? P.reduce((a, p) => a + p.v, 0) : P.reduce((a, p) => p.hm >= a.hm ? p : a).v;
      const u = key === 'grasa' && v <= 1 ? v * 100 : v; // por si el porcentaje llega como fracción (0,2)
      if (u <= max) D[date + ' ' + key] = u;
    }
  }
  out.daily = Object.entries(D).map(([k, v]) => ({ date: k.slice(0, 10), key: k.slice(11), value: round(v) }));
  const W = new Map(), P = new Map(), Z = new Map();
  for (const x of data.workouts || []) {
    const s = when(x?.start); if (!s) continue;
    const name = String(x.name || 'Entrenamiento').slice(0, 80), hr = x.heartRate || {}, dur = n(x.duration);
    const id = String(x.id || `${s.date} ${s.hm} ${name}`).slice(0, 120);
    P.set(id, pulseOf(id, x)); const ru = routeOf(id, x); if (ru) Z.set(id, ru);
    W.set(id, { id, date: s.date, name, start: `${s.date} ${s.hm}`, minutes: round(dur === null ? null : dur / 60, 10), kcal: round(q(x.activeEnergyBurned), 1), km: round(q(x.distance)),
      hr_avg: round(q(hr.avg) ?? q(x.avgHeartRate), 1), hr_max: round(q(hr.max) ?? q(x.maxHeartRate), 1) });
  }
  out.workouts = [...W.values()]; out.pulse = [...P.values()].flat(); out.routes = [...Z.values()];
  return out;
}
