// Prueba la lectura del JSON de Health Auto Export: node scripts/test-salud.mjs
import assert from 'node:assert/strict';
import { parseHealth } from '../src/salud-datos.js';
const day = (d, qty) => ({ date: `${d} 00:00:00 -0300`, qty }), met = (name, units, data) => ({ name, units, data });
const get = (r, d, k) => r.daily.find(x => x.date === d && x.key === k)?.value;

let r = parseHealth({ data: { metrics: [
  met('active_energy', 'kJ', [day('2026-12-24', 2510.4), day('2026-12-25', 418.4)]), met('basal_energy_burned', 'kcal', [day('2026-12-24', 1800)]),
  met('step_count', 'count', [{ date: '2026-12-24 9:00:00 AM -0300', qty: 100 }, { date: '2026-12-24 1:00:00 PM -0300', qty: 250 }]),
  met('weight_body_mass', 'lb', [{ date: '2026-12-24 08:12:00 -0300', qty: 180 }]), met('resting_heart_rate', 'count/min', [day('2026-12-24', 58)]), met('walking_heart_rate_average', 'count/min', [day('2026-12-24', 98)]), met('heart_rate', 'count/min', [{ ...day('2026-12-24'), Min: 61.99, Avg: 79, Max: 120 }, { ...day('2026-12-25'), Avg: 80 }]),
  met('sleep_analysis', 'hr', [{ date: '2026-12-24 00:00:00 -0300', totalSleep: 7.25, awake: 0.5, asleep: 0, core: 4, deep: 1.25, rem: 2, sleepStart: '2026-12-23 11:30:00 PM -0300', sleepEnd: '2026-12-24 07:15:00 -0300' }]),
  met('breathing_disturbances', 'count', [day('2026-12-24', 2.5), day('2026-12-25', 0)]), met('respiratory_rate', 'count/min', [day('2026-12-24', 15.5)]), met('apple_sleeping_wrist_temperature', 'degF', [day('2026-12-24', 98.6)]),
  met('constructor', 'x', []), met('blood_oxygen_saturation', '%', [day('2026-12-24', 97.25)]), met('vo2_max', 'ml/(kg·min)', [day('2026-12-24', 40.25)]), met('heart_rate_variability', 'ms', [day('2026-12-24', 45.5)]), met('heart_rate_variability_rmssd', 'ms', [day('2026-12-24', 25)]) ] } });
assert.equal(r.error, undefined);
assert.equal(get(r, '2026-12-24', 'activa'), 600); assert.equal(get(r, '2026-12-25', 'activa'), 100); assert.equal(get(r, '2026-12-24', 'reposo'), 1800);
assert.equal(get(r, '2026-12-24', 'pasos'), 350); assert.equal(get(r, '2026-12-24', 'peso'), 81.65); assert.equal(get(r, '2026-12-24', 'pulso'), 58); assert.equal(get(r, '2026-12-24', 'caminar'), 98); assert.equal(get(r, '2026-12-24', 'pmin'), 61.99); assert.equal(get(r, '2026-12-24', 'pmax'), 120); assert.equal(get(r, '2026-12-25', 'pmin'), undefined);
assert.equal(get(r, '2026-12-24', 'sueno'), 7.25); assert.equal(get(r, '2026-12-24', 'profundo'), 1.25);
assert.equal(get(r, '2026-12-24', 'alterac'), 2.5); assert.equal(get(r, '2026-12-25', 'alterac'), 0); assert.equal(get(r, '2026-12-24', 'respira'), 15.5); assert.equal(get(r, '2026-12-24', 'muneca'), 37); assert.equal(get(r, '2026-12-24', 'despierto'), 0.5);
assert.deepEqual(r.unknown, ['constructor', 'heart_rate_variability_rmssd']);
assert.equal(get(r, '2026-12-24', 'vo2'), 40.25); assert.equal(get(r, '2026-12-24', 'oxigeno'), 97.25); assert.equal(get(r, '2026-12-24', 'vfc'), 45.5); assert.equal(get(r, '2026-12-24', 'dormir'), -0.5); assert.equal(get(r, '2026-12-24', 'despertar'), 7.25);
r = parseHealth({ data: { metrics: [met('sleep_analysis', 'hr', [{ date: '2026-12-24 00:00:00 -0300', totalSleep: 5 }, { date: '2026-12-25 00:00:00 -0300', totalSleep: 1, sleepStart: '2026-12-25 15:00:00 -0300', sleepEnd: '2026-12-25 16:00:00 -0300' }])] } });
assert.equal(get(r, '2026-12-24', 'dormir'), undefined); assert.equal(get(r, '2026-12-25', 'dormir'), undefined);

// Datos crudos: se rechazan
assert.match(parseHealth({ data: { metrics: [met('step_count', 'count', [{ date: '2026-12-24 09:01:10 -0300', qty: 10 }, { date: '2026-12-24 09:02:00 -0300', qty: 10 }])] } }).error, /Resumir datos/);
assert.match(parseHealth({ data: { metrics: [met('sleep_analysis', 'hr', [{ date: '2026-12-24 01:00:00 -0300', value: 'Core', qty: 1 }])] } }).error, /Resumir datos/);
for (const bad of [null, [], {}, { data: 3 }, { data: { metrics: 'x' } }]) assert.ok(parseHealth(bad).error);
assert.equal(parseHealth({ data: { metrics: [null, { name: 'step_count' }], workouts: [null, {}] } }).error, undefined);

r = parseHealth({ data: { workouts: [{ id: 'A1', name: 'Caminata', start: '2026-12-24 7:05:00 p. m. -0300', duration: 1830, activeEnergyBurned: { qty: 200, units: 'kcal' }, distance: { qty: 2, units: 'mi' }, heartRate: { avg: { qty: 120.4 }, max: { qty: 150 } } }] } });
assert.deepEqual(r.workouts, [{ id: 'A1', date: '2026-12-24', name: 'Caminata', start: '2026-12-24 19:05', minutes: 30.5, kcal: 200, km: 3.22, hr_avg: 120, hr_max: 150 }]);
assert.deepEqual(r.pulse, []); // sin métricas del entrenamiento todo sigue igual

// Pulso dentro del entrenamiento: tramos de 10 s, en UTC
const hr = (t, v, M) => ({ date: `2026-12-29 ${t} -0300`, Min: v, Avg: v, Max: M ?? v, units: 'count/min' });
r = parseHealth({ data: { workouts: [{ id: 'F1', name: 'Fuerza', start: '2026-12-29 12:58:00 -0300', duration: 60, heartRateData: [hr('13:01:30', 120), hr('13:01:34', 130, 133), hr('13:01:41', 128), hr('13:01:42', 999), { Avg: 90 }, { date: '2026-12-29 13:01:50', Avg: 90 }],
  heartRateRecovery: [hr('1:02:05 p. m.', 110)], activeEnergy: [{ date: '2026-12-29 13:01:31 -0300', qty: 0.1, units: 'kcal' }, { date: '2026-12-29 13:01:35 -0300', qty: 0.4184, units: 'kJ' }] }] } });
assert.deepEqual(r.pulse, [{ id: 'F1', at: '2026-12-29T16:01:30.000Z', avg: 125, max: 133, kcal: 0.2 }, { id: 'F1', at: '2026-12-29T16:01:40.000Z', avg: 128, max: 128, kcal: null }, { id: 'F1', at: '2026-12-29T16:02:00.000Z', avg: 110, max: 110, kcal: null }]);
// Pesa: grasa y masa magra. Lo que FIRME no usa se anota sin el valor
r = parseHealth({ data: { metrics: [met('body_fat_percentage', '%', [day('2026-12-29', 0.21), { date: '2026-12-30 07:20:00 -0300', qty: 22 }]), met('lean_body_mass', 'lb', [day('2026-12-30', 120)]), met('body_mass_index', 'count', [day('2026-12-30', 22)]), met('vacia', '', [])] } });
assert.equal(get(r, '2026-12-30', 'grasa'), 22); assert.equal(get(r, '2026-12-29', 'grasa'), 21); assert.equal(get(r, '2026-12-30', 'magra'), 54.43);
assert.deepEqual(r.unknown, ['body_mass_index', 'vacia']); assert.deepEqual(r.extra, [{ name: 'body_mass_index', info: 'count · 1 · 2026-12-30' }]);
r = parseHealth({ data: { metrics: [met('time_in_daylight', 'min', [day('2026-12-29', 41.5)]), met('flights_climbed', 'count', [day('2026-12-29', 6), day('2026-12-30', 1)]), met('apple_stand_hour', 'count', [day('2026-12-29', 11), day('2026-12-30', 90)])] } });
assert.equal(get(r, '2026-12-29', 'luz'), 41.5); assert.equal(get(r, '2026-12-29', 'pisos'), 6); assert.equal(get(r, '2026-12-29', 'pie'), 11); assert.equal(get(r, '2026-12-30', 'pie'), undefined); assert.deepEqual(r.unknown, []);
console.log('salud: todo bien');
