// Prueba el cruce de series y pulso (pulseCalc de public/app.js) con datos inventados: node scripts/test-pulso.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8'), a = src.indexOf('function pulseCalc'), b = src.indexOf('\nconst PULSE', a);
const pulseCalc = new Function(src.slice(a, b) + '; return pulseCalc;')();
const T = 1e12, at = s => T + s * 1e3, line = (n, step, f) => Array.from({ length: n }, (_, i) => ({ t: at(i * step), v: f(i * step), m: f(i * step) + 1 }));
// Series marcadas a los 100, 160 (pausa corta) y 340 s; el pulso sube a 150 en cada una y baja a 140 y a 100
const f = s => s >= 80 && s <= 110 || s >= 140 && s <= 170 || s >= 320 && s <= 350 ? 150 : s > 110 && s < 140 ? 140 : 100, S = [100, 160, 340].map(s => ({ k: 'a', t: at(s) }));
let r = pulseCalc(line(40, 10, f), S);
assert.deepEqual(r.rows, [{ k: 'a', hi: 151, lo: 120 }]); assert.equal(r.fine, true); assert.deepEqual(r.tip, { k: 'a', lo: 140, sec: 60 });
// Sin pausa corta no hay consejo; una sola serie no tiene descanso que medir
assert.equal(pulseCalc(line(40, 10, f), [S[1], S[2]]).tip, null); assert.equal(pulseCalc(line(40, 10, f), [S[2]]).rows[0].lo, null);
// Marcadas todas juntas, fuera del entrenamiento, sin series o sin pulso: nada que mostrar
assert.equal(pulseCalc(line(40, 10, f), [100, 105, 110].map(s => ({ k: 'a', t: at(s) }))), null);
assert.equal(pulseCalc(line(40, 10, f), [{ k: 'a', t: at(9000) }]), null); assert.equal(pulseCalc(line(40, 10, f), []), null); assert.equal(pulseCalc([], S), null);
// Por minuto: promedio y máximo, sin bajada ni consejo
r = pulseCalc(line(8, 60, s => 100 + s / 10), [{ k: 'a', t: at(130) }, { k: 'a', t: at(250) }]);
assert.equal(r.fine, false); assert.equal(r.tip, null); assert.ok(r.rows[0].lo > 100 && r.rows[0].hi > r.rows[0].lo);
console.log('pulso: todo bien');
