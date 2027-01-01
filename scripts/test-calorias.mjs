// Compara widget/calorias.js con las funciones reales de Comidas en public/app.js, en estados inventados al azar.
import fs from 'node:fs';
import vm from 'node:vm';
const { calorias } = await import('data:text/javascript;base64,' + fs.readFileSync(new URL('../widget/calorias.js', import.meta.url)).toString('base64'));
const src = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8').split('\n');
const ok = s => { try { new vm.Script(s); return true; } catch { return false; } };
const take = i => { let out = src[i]; for (let j = i; !ok(out);) out += '\n' + src[++j]; return out; };
const names = ['pad', 'ymd', 'pd', 'median', 'spent', 'fullSpend', 'goalAt', 'foodSum', 'addDays', 'isNight', 'foodDay', 'bLast', 'scaleFat', 'ageNow'];
const at = names.map(n => src.findIndex(l => new RegExp('^const (' + n + '|.*[,;] ?' + n + ') =').test(l))); at.push(src.findIndex(l => l.startsWith('function bodyCalc(')));
if (at.includes(-1)) throw new Error('falta una función de app.js: ' + names[at.indexOf(-1)]);
// La función que arma los 14 días de Comidas, tal como está en la app
const week = src.findIndex(l => l.startsWith('function foodDays14(')); if (week < 0) throw new Error('cambió foodDays14 en app.js');
at.push(week);
const code = `const once=(k,f)=>f();const foodOn=d=>FOOD.filter(f=>f.date===d);
${[...new Set(at)].map(take).join('\n')}
const D0=foodDay();const real=today;today=D0;const days=foodDays14();today=real;const X=days.slice(7).filter(x=>x.dif!==null&&x.d<D0);
({fecha:D0,techo:goalAt(D0).kcal,comiste:foodSum(foodOn(D0)).kcal,gastaste:spent(HL?.D[D0]),meta:X.reduce((a,x)=>a+x.m,0),dias:X.map(x=>[x.d,x.v,x.dif])})`;
const rnd = n => Math.floor(Math.random() * n), day = n => new Date(n * 864e5).toISOString().slice(0, 10);
let bad = 0, noche = 0, conReloj = 0; const TOTAL = 1000;
for (let t = 0; t < TOTAL; t++) {
  const T = 20800 + rnd(400), date = day(T), hour = rnd(3) ? 5 + rnd(19) : rnd(5), st = { foods: [], health: [], body: [], goals: [{ date: day(T - 20), kcal: 2000, spend: rnd(5) ? 2400 : null }, { date: day(T - rnd(8)), kcal: 1900, spend: rnd(3) ? 2500 : 1800 }] };
  for (let n = T - 9; n <= T; n++) if (rnd(5)) for (let k = 0; k < 1 + rnd(4); k++) st.foods.push({ date: day(n), kcal: 300 + rnd(700) });
  if (rnd(4)) for (let n = T - 30; n <= T; n++) { if (rnd(8)) st.health.push({ date: day(n), key: 'reposo', value: rnd(6) ? 1900 + rnd(200) : rnd(1900) }); if (rnd(8)) st.health.push({ date: day(n), key: 'activa', value: 200 + rnd(800) }); if (rnd(3)) st.health.push({ date: day(n), key: 'sueno', value: 6 }); }
  if (rnd(3)) st.body.push({ date: day(T - 9), key: 'peso', value: 71 }, { date: day(T - 2), key: 'peso', value: 70 }, { date: day(T - 9), key: 'estatura', value: 170 }, { date: day(T - 9), key: 'nacimiento', value: 1990 }, { date: day(T - 9), key: 'sexo', value: 1 });
  const D = {}; st.health.forEach(x => (D[x.date] ||= {})[x.key] = x.value);
  const BODY = {}; st.body.forEach(b => (BODY[b.key] ||= []).push({ date: b.date, v: b.value }));
  const iso = `${date}T${String(hour).padStart(2, '0')}:30`; class Now extends Date { constructor(...a) { a.length ? super(...a) : super(iso); } }
  const app = JSON.parse(JSON.stringify(vm.runInNewContext(code.replace('let today', 'today'), { FOOD: st.foods, GOALS: st.goals, BODY, HL: st.health.length ? { D } : null, today: date, Date: Now })));
  const w = calorias(st, { date, hour, year: +date.slice(0, 4) }), mine = { ...w, dias: w.dias.map(x => [x.fecha, x.comiste, x.dif]) };
  if (app.fecha !== date) noche++; if (st.health.length) conReloj++;
  if (Object.keys(w).join() !== 'fecha,techo,comiste,gastaste,meta,dias' || w.dias.some(x => Object.keys(x).join() !== 'fecha,comiste,gastaste,dif')) { bad++; console.log('el link muestra algo más que los totales'); }
  if (JSON.stringify(app) !== JSON.stringify(mine) && !bad++) console.log(iso, app, mine);
}
console.log(bad ? `${bad} de ${TOTAL} distintos` : `${TOTAL} estados: igual que la app (${conReloj} con datos del reloj, ${noche} pasada la medianoche)`); process.exitCode = bad ? 1 : 0;
