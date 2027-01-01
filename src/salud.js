// firme-salud: única puerta abierta para los datos de Apple Health. Worker aparte, fuera de Cloudflare Access,
// porque Health Auto Export no puede entrar con código por correo. Solo recibe (POST /datos) y exige la clave
// que el usuario crea en la app (#/salud). No devuelve ningún dato guardado.
import { parseHealth, sha256 } from './salud-datos.js';

const MAX = 25e6; // un trekking de 8 horas con ruta y métricas por segundo pesa unos 15 MB
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });

export default {
  async fetch(request, env) {
    if (new URL(request.url).pathname !== '/datos' || request.method !== 'POST') return json({ error: 'no encontrado' }, 404);
    const DB = env.DB;
    const key = (request.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '').trim();
    if (!/^firme_[0-9a-f]{48}$/.test(key)) return json({ error: 'falta la clave o no es válida' }, 401); // sin consultar la base
    const link = await DB.prepare("SELECT key_hash FROM health_link WHERE id = 1 AND NOT EXISTS (SELECT 1 FROM app_flags WHERE key = 'salud' AND value = 'off')").first();
    if (!link || link.key_hash !== await sha256(key)) return json({ error: 'clave no válida' }, 401);
    const note = (ok, txt) => DB.prepare("UPDATE health_link SET last_at = datetime('now'), last_ok = ?, last_note = ? WHERE id = 1").bind(ok ? 1 : 0, txt.slice(0, 300));
    const fail = async (msg, status) => { await note(false, msg).run(); return json({ error: msg }, status); };
    try {
      const text = +request.headers.get('Content-Length') > MAX ? null : await request.text();
      if (text === null || text.length > MAX) return await fail('El envío es muy grande. En las métricas del entrenamiento, agrupa por Minutos en vez de Segundos y vuelve a enviar.', 413);
      let body; try { body = JSON.parse(text); } catch (e) { return await fail('El formato de exportación tiene que ser JSON.', 400); }
      const { daily, workouts, pulse, routes, unknown, extra, error } = parseHealth(body);
      if (error) return await fail(error, 422);
      await DB.batch([...statements(DB, daily, workouts, pulse, routes),
        // Qué más manda el iPhone que FIRME no usa: solo el nombre, la unidad, cuántas filas y la última fecha. Nunca el valor.
        ...(extra.length ? [DB.prepare("INSERT INTO app_flags (key, value) SELECT 'sinusar:' || json_extract(j.value, '$.name'), json_extract(j.value, '$.info') FROM json_each(?) j WHERE true ON CONFLICT(key) DO UPDATE SET value = excluded.value").bind(JSON.stringify(extra.slice(0, 150)))] : []),
        note(true, `${daily.length} datos y ${workouts.length} entrenamientos${pulse.length ? ' con pulso' : ''}${routes.length ? ` y ${routes.length} con ruta` : ''}${unknown.length ? `. Sin usar: ${unknown.join(', ')}` : ''}`)]);
      return json({ ok: true, datos: daily.length, entrenamientos: workouts.length });
    } catch (e) {
      console.error(e); return json({ error: 'no se pudo guardar' }, 500);
    }
  },
};

// Lo que se acumula en el día, y el pulso máximo, nunca baja: un envío parcial no borra uno completo. El pulso mínimo nunca sube.
const ACUM = "('activa', 'reposo', 'pasos', 'sueno', 'profundo', 'rem', 'nucleo', 'despierto', 'pmax', 'luz', 'pisos', 'pie')";
// Una sentencia por tabla, con las filas en JSON: así una carga de varios meses no choca con el límite de consultas de D1.
function statements(DB, daily, workouts, pulse, routes) {
  const P = JSON.stringify(pulse), D = JSON.stringify(daily), W = JSON.stringify(workouts), f = k => `json_extract(j.value, '$.${k}')`;
  return [
    // El peso entra también a Tus medidas, salvo que el usuario haya escrito otro ese día. Va antes, porque compara con el último recibido.
    DB.prepare(`INSERT INTO body_metrics (date, key, value) SELECT ${f('date')}, 'peso', ${f('value')} FROM json_each(?) j WHERE ${f('key')} = 'peso'
      ON CONFLICT(date, key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')
      WHERE body_metrics.value = (SELECT h.value FROM health_daily h WHERE h.date = excluded.date AND h.key = 'peso')`).bind(D),
    DB.prepare(`INSERT INTO health_daily (date, key, value) SELECT ${f('date')}, ${f('key')}, ${f('value')} FROM json_each(?) j WHERE true ON CONFLICT(date, key) DO UPDATE SET
      value = CASE WHEN excluded.key IN ${ACUM} THEN MAX(health_daily.value, excluded.value) WHEN excluded.key = 'pmin' THEN MIN(health_daily.value, excluded.value) ELSE excluded.value END, updated_at = datetime('now')`).bind(D),
    DB.prepare(`INSERT INTO health_workouts (id, date, name, start, minutes, kcal, km, hr_avg, hr_max)
      SELECT ${['id', 'date', 'name', 'start', 'minutes', 'kcal', 'km', 'hr_avg', 'hr_max'].map(f).join(', ')} FROM json_each(?) j WHERE true
      ON CONFLICT(id) DO UPDATE SET name = excluded.name, minutes = excluded.minutes, kcal = excluded.kcal, km = excluded.km, hr_avg = excluded.hr_avg, hr_max = excluded.hr_max, updated_at = datetime('now')`).bind(W),
    // El detalle llega entero en cada envío: reemplaza al anterior de ese entrenamiento. Un envío sin detalle no borra nada.
    ...(pulse.length ? [DB.prepare("DELETE FROM health_pulse WHERE workout_id IN (SELECT json_extract(j.value, '$.id') FROM json_each(?) j)").bind(P),
      DB.prepare(`INSERT INTO health_pulse (workout_id, at, avg, max, kcal) SELECT ${['id', 'at', 'avg', 'max', 'kcal'].map(f).join(', ')} FROM json_each(?) j`).bind(P)] : []),
    // Un envío sin ruta no borra la que ya estaba. Una por sentencia: cada ruta pesa hasta 60 KB.
    ...routes.map(r => DB.prepare(`INSERT INTO health_routes (workout_id, start, up, down, alt_min, alt_max, moving, temp, humidity, effort, mini, points) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(workout_id) DO UPDATE SET start = excluded.start, up = excluded.up, down = excluded.down, alt_min = excluded.alt_min, alt_max = excluded.alt_max, moving = excluded.moving, temp = excluded.temp, humidity = excluded.humidity, effort = excluded.effort, mini = excluded.mini, points = excluded.points, updated_at = datetime('now')`)
      .bind(r.id, r.start, r.up, r.down, r.alt_min, r.alt_max, r.moving, r.temp, r.humidity, r.effort, r.mini, r.points)),
  ];
}
