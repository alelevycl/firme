// Prueba el tiempo por zona de esfuerzo (zoneCalc de public/app.js) con datos inventados: node scripts/test-zonas.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8'), a = src.indexOf('const zoneLims'), b = src.indexOf('\nconst ZN', a);
const { zoneLims, zoneCalc } = new Function(src.slice(a, b) + '; return { zoneLims, zoneCalc };')();
const L = zoneLims(60, 190), line = (V, step = 10) => V.map((v, i) => ({ t: 1e12 + i * step * 1e3, v }));
assert.deepEqual(L, [138, 151, 164, 177]);
// Los bordes: 137 es zona 1 y 138 zona 2; 176 es zona 4 y 177 zona 5
assert.deepEqual(zoneCalc(line([137, 137.4, 138, 150, 151, 163, 164, 176, 177, 185]), L), [20, 20, 20, 20, 20]);
// Un dato perdido se completa con el anterior; una pausa larga no suma; un tramo repetido no cuenta dos veces
const P = line(Array(12).fill(100)); assert.equal(zoneCalc(P.filter((_, i) => i !== 5), L)[0], 120);
assert.equal(zoneCalc([...P, ...P.map(p => ({ ...p, t: p.t + 36e5 }))], L)[0], 240); assert.equal(zoneCalc([...P, P[11]], L)[0], 120);
// Por minuto también sirve; con muy pocos datos no hay nada que mostrar
assert.equal(zoneCalc(line(Array(8).fill(155), 60), L)[2], 480); assert.equal(zoneCalc(line([100, 100]), L), null); assert.equal(zoneCalc([], L), null);
console.log('zonas: todo bien');
