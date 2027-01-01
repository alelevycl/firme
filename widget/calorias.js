// Link abierto con los números del widget de calorías del iPhone (Cloudflare Pages, proyecto firme-calorias, aparte de la app).
// Quien consiga la dirección ve estos números.
// Solo lee, y solo responde en una ruta larga y secreta (variable RUTA). Todo lo demás es 404.
// Entrega únicamente totales por día: techo, comido, gastado y meta. Nunca nombres, qué se comió, peso ni otros datos de salud.
// Las reglas son las de Comidas en public/app.js (foodWeek, fullSpend, goalAt, isNight): si cambian allá, cambian aquí.
// Se revisa con: node scripts/test-calorias.mjs
const add = (d, n) => new Date(Date.parse(d + 'T00:00Z') + n * 864e5).toISOString().slice(0, 10);
const median = a => { const b = [...a].sort((x, y) => x - y), m = b.length >> 1; return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2; };

// now: { date, hour, year } en la hora del teléfono
export function calorias(st, now) {
  const D = {}, eat = {}, body = {};
  st.health.forEach(x => (D[x.date] ||= {})[x.key] = +x.value);
  st.foods.forEach(f => { eat[f.date] = (eat[f.date] || 0) + (+f.kcal || 0); });
  [...st.body].sort((a, b) => a.date < b.date ? -1 : 1).forEach(b => { body[b.key] = +b.value; });
  const { peso: w, estatura: h, sexo: sx } = body, a = body.nacimiento ? now.year - body.nacimiento : null;
  const tmb = w && h && a && sx ? 10 * w + 6.25 * h - 5 * a + (sx === 1 ? 5 : -161) : 0;
  const goalAt = d => st.goals.filter(g => g.date <= d).pop() || st.goals[0] || null;
  const spent = x => x && x.activa && x.reposo ? x.activa + x.reposo : 0;
  const rest = Object.keys(D).filter(d => d < now.date && D[d].reposo).map(d => D[d].reposo), m = rest.length ? median(rest) : 0;
  // Un día cerrado cuenta solo si el gasto llegó completo; si no, se usa el gasto estimado
  const full = d => { const x = D[d]; return spent(x) && x.reposo >= 0.9 * m && x.reposo >= 0.75 * (tmb || 1500) ? spent(x) : 0; };
  // Lo que se anota antes de dormir es del día anterior: hasta las 5 sigue siendo ayer, salvo que ya haya llegado el sueño de hoy
  const hoy = now.hour < 5 && !D[now.date]?.sueno ? add(now.date, -1) : now.date, g = goalAt(hoy);
  if (!g) return { fecha: hoy, techo: 0, comiste: 0, gastaste: 0, meta: 0, dias: [] };
  let meta = 0; const dias = [];
  for (let i = 6; i > 0; i--) {
    const d = add(hoy, -i), k = eat[d], s = full(d) || goalAt(d).spend; if (!k || !s) continue;
    const y = goalAt(d); if (y.spend > y.kcal) meta += y.spend - y.kcal;
    dias.push({ fecha: d, comiste: Math.round(k), gastaste: Math.round(s), dif: Math.round(k - s) });
  }
  return { fecha: hoy, techo: Math.round(g.kcal), comiste: Math.round(eat[hoy] || 0), gastaste: Math.round(spent(D[hoy])), meta: Math.round(meta), dias };
}

const H = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow', 'Referrer-Policy': 'no-referrer' };
const no = () => new Response('{}', { status: 404, headers: H });
const clock = tz => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).map(x => [x.type, x.value])); return { date: p.year + '-' + p.month + '-' + p.day, hour: +p.hour, year: +p.year }; };
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method !== 'GET' || !env.RUTA || env.RUTA.length < 32 || url.pathname !== '/' + env.RUTA) return no();
    let now; try { now = clock(url.searchParams.get('zona') || 'America/Santiago'); } catch { now = clock('America/Santiago'); }
    try {
      const q = s => env.DB.prepare(s), [foods, goals, health, body] = (await env.DB.batch([
        q("SELECT date, kcal FROM food_logs WHERE date >= date('now', '-10 days')"),
        q('SELECT date, kcal, spend FROM food_goals ORDER BY date'),
        // Si el usuario apaga Apple Health, no se lee nada del reloj
        q("SELECT date, key, value FROM health_daily WHERE key IN ('activa', 'reposo', 'sueno') AND NOT EXISTS (SELECT 1 FROM app_flags WHERE key = 'salud' AND value = 'off')"),
        q("SELECT date, key, value FROM body_metrics WHERE key IN ('peso', 'estatura', 'nacimiento', 'sexo')"),
      ])).map(r => r.results);
      return new Response(JSON.stringify(calorias({ foods, goals, health, body }, now)), { headers: H });
    } catch { return new Response('{}', { status: 503, headers: H }); }
  },
};
