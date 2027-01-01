// Prueba la ruta de una salida larga: node scripts/test-rutas.mjs [horas]. También exporta el trekking inventado para probar la pantalla.
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { parseHealth } from '../src/salud-datos.js';
const loc = t => new Date(t - 3 * 36e5).toISOString().slice(0, 19).replace('T', ' ') + ' -0300';
// Sube 700 m en la primera mitad y baja en la segunda, con temblor de GPS, un salto falso y una pausa de 10 minutos en la cumbre
export function trek(hours = 5, id = 'T1', t0 = Date.parse('2026-02-01T12:00:00Z')) {
  const N = hours * 3600, route = [], heartRateData = [], stepCount = [], walkingAndRunningDistance = [], activeEnergy = []; let g = 1; const rnd = () => (g = g * 16807 % 2147483647) / 2147483647 - 0.5;
  let lat = -41.35, lon = -72.42, hr = 100;
  for (let s = 0; s < N; s++) {
    const f = s / N, rest = Math.abs(s - N / 2) < 300, k = Math.min(1, (f < 0.5 ? f : 1 - f) / (0.5 - 300 / N)), alt = 1500 + 700 * k + 40 * Math.sin(k * 18) + rnd() * 2, dir = f < 0.5 ? 1 : -1, a = 0.9 + Math.sin(k * 14) * 0.9;
    if (!rest) { lat += dir * Math.sin(a) * 1.0 / 111320; lon += dir * Math.cos(a) * 1.0 / 83500; }
    route.push({ latitude: lat + rnd() * 2e-5, longitude: lon + rnd() * 2e-5, altitude: alt, course: 45.123456, courseAccuracy: 12.5, horizontalAccuracy: 4.7, verticalAccuracy: 3.1, timestamp: loc(t0 + s * 1000), speed: 1.02345, speedAccuracy: 0.51 });
    hr += ((rest ? 95 : dir > 0 ? 142 + 14 * Math.cos(k * 18) : 112) - hr) * 0.01;
    if (s % 5 === 0) { const v = Math.round(hr + rnd() * 6); heartRateData.push({ date: loc(t0 + s * 1000), Min: v, Avg: v, Max: v, units: 'count/min', source: 'Apple Watch' }); }
    if (s % 3 === 0) for (const [L, q, u] of [[activeEnergy, 0.3, 'kcal'], [stepCount, 5, 'count'], [walkingAndRunningDistance, 0.003, 'km']]) L.push({ date: loc(t0 + s * 1000), qty: q + rnd() / 100, units: u, source: 'Apple Watch' });
  }
  route.splice(500, 0, { ...route[500], latitude: -41.0 }); route.push({ latitude: 'x' }, null, { ...route[9], horizontalAccuracy: 400, latitude: -38 });
  return { data: { workouts: [{ id, name: 'Senderismo', start: loc(t0), end: loc(t0 + N * 1000), duration: N, activeEnergyBurned: { qty: 1840, units: 'kcal' }, distance: { qty: 17.1, units: 'km' }, heartRate: { avg: { qty: 128 }, max: { qty: 163 } }, temperature: { qty: 68, units: 'degF' }, humidity: { qty: 31, units: '%' }, estimatedEffortScore: { qty: 7, units: 'appleEffortScore' }, route, heartRateData, stepCount, walkingAndRunningDistance, activeEnergy }] } };
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const h = +process.argv[2] || 5, text = JSON.stringify(trek(h)), a = performance.now(), body = JSON.parse(text), r = parseHealth(body), ms = performance.now() - a, x = r.routes[0], P = JSON.parse(x.points);
  console.log(`${h} h: envío de ${(text.length / 1e6).toFixed(1)} MB, ${Math.round(ms)} ms, ruta de ${Math.round(x.points.length / 1000)} KB,`, { up: x.up, down: x.down, alt_min: x.alt_min, alt_max: x.alt_max, moving: x.moving, km: P.at(-1)[4] / 1000 });
  assert.ok(P.length <= 1500 && P.every(p => p[1] < -41.2 && p.every(Number.isFinite))); // sin el salto ni los puntos imprecisos
  assert.ok(Math.abs(x.alt_max - 2170) < 5 && Math.abs(x.alt_min - 1500) < 10); assert.ok(x.up > 650 && x.up < 1000 && Math.abs(x.up - x.down) < 30);
  assert.ok(Math.abs(P.at(-1)[4] - h * 3600 + 600) < h * 3600 * 0.05); assert.ok(Math.abs(x.moving - (h * 60 - 10)) < 3);
  assert.equal(x.temp, 20); assert.equal(x.effort, 7); assert.ok(!/41\.|72\./.test(x.mini));
  body.data.workouts[0].elevationUp = { qty: 1000, units: 'ft' }; body.data.workouts[0].elevationDown = { qty: 300, units: 'm' }; const y = parseHealth(body).routes[0]; assert.equal(y.up, 305); assert.equal(y.down, 300);
  delete body.data.workouts[0].route; assert.deepEqual(parseHealth(body).routes, []); console.log('rutas: todo bien');
}
