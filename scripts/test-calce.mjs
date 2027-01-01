// Prueba el calce de series con las subidas del pulso (setFit y setRuns de public/app.js) con datos inventados: node scripts/test-calce.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8'), a = src.indexOf('function pulsePeaks'), b = src.indexOf('\nconst ZD', a);
const { setFit, setRuns } = new Function(src.slice(a, b) + '; return { setFit, setRuns };')();
// Un esfuerzo cada 2 minutos, desde el segundo 100; el pulso sube a 150 y baja a 110
const T = 1e12, top = [100, 220, 340, 460, 580, 700], P = Array.from({ length: 80 }, (_, i) => ({ t: T + i * 1e4, v: 110 + 40 * Math.max(...top.map(s => Math.exp(-(((i * 10 - s) / 22) ** 2)))) }));
const S = d => top.map((s, i) => ({ k: i < 3 ? 'a' : 'b', t: T + (s + d[i % d.length]) * 1e3 })), sec = L => L.map(t => t === null ? null : (t - T) / 1e3);
assert.deepEqual(sec(setFit(P, S([5]))), top); // a tiempo
assert.deepEqual(sec(setFit(P, S([5, 90, 5, 80]))), top); // algunas tarde, al empezar la siguiente
assert.deepEqual(sec(setFit(P, S([95]))), top); // todas tarde
const R = setRuns(P, S([5, 90, 95])); assert.deepEqual(R.map(r => [r.k, r.n, (r.a - T) / 1e3, (r.b - T) / 1e3]), [['a', 3, 50, 350], ['b', 3, 410, 710]]);
// Pulso plano: ninguna serie calza. Con marcas separadas queda el tramo; marcadas todas juntas, no se inventa nada
const F = P.map(p => ({ ...p, v: 110 })); assert.ok(setFit(F, S([5])).every(x => x === null)); assert.equal(setRuns(F, S([5])).length, 2); assert.equal(setRuns(F, S([5]))[0].T.length, 0);
assert.equal(setRuns(F, [700, 703, 706].map(s => ({ k: 'a', t: T + s * 1e3 }))).length, 0); assert.deepEqual(setRuns(P, []), []);
console.log('calce: todo bien');
