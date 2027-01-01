// Compara widget/resumen.js con las funciones reales de public/app.js en estados inventados al azar.
import fs from 'node:fs';
import vm from 'node:vm';
const { resumen } = await import('data:text/javascript;base64,' + fs.readFileSync(new URL('../widget/resumen.js', import.meta.url)).toString('base64'));
const src = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8').split('\n');
const names = ['pad', 'ymd', 'pd', 'sid', 'isCardio', 'isTime', 'isAssist', 'isStarted', 'isCardioSet', 'lastDate', 'monOf', 'GAP', 'canGo', 'e1rm', 'started', 'plannedSets', 'MIN_N', 'IX_CARRY', 'addDays', 'dayN', 'ixStart', 'ixNow', 'IXW', 'median', 'wOut', 'clamp01', 'IX_CARDIO', 'vol', 'cardioSets', 'crossed', 'eff', 'groupBy', 'sKind', 'wKind', 'wFit', 'dayCardio'];
const fns = ['ingest', 'setActiveR', 'forecast', 'weekStreak', 'strengthHist', 'foodScore', 'hxRows', 'cross', 'loadScore', 'healthParts', 'indice', 'ixBlock', 'carry', 'ixDay'];
const take = i => { let out = src[i]; for (let j = i; !ok(out);) out += '\n' + src[++j]; return out; };
const ok = s => { try { new vm.Script(s); return true; } catch { return false; } };
const parts = [...new Set([...names.map(n => src.findIndex(l => new RegExp('^const (' + n + '|.*[,;] ?' + n + ') =').test(l) || new RegExp('^const ' + n + '\\b').test(l))), ...fns.map(n => src.findIndex(l => l.startsWith('function ' + n + '(')))])];
if (parts.includes(-1)) throw new Error('falta una función de app.js');
const code = `let R=[],RALL=[],G=[],GACT='g1',RB={},REX={},PLAN={},DAYS={},SES={},OPENS={},BODY={},FOOD=[],GOALS=[],HX=[];const ingestFood=s=>{FOOD=s.foods;GOALS=s.goals;HX=hxRows(s.health,s.workouts)};let today=NOW;const kcalSession=()=>0;const once=(k,f)=>f();
${parts.map(take).join('\n')}
ingest(ST);const w=ixNow();({fc:Object.entries(forecast(21)).map(([d,r])=>[d,r.name]),idx:w.idx,fn:w.n.cal,sn:w.n.sueno,racha:weekStreak()})`;
const rnd = n => Math.floor(Math.random() * n), day = n => new Date(n * 864e5).toISOString().slice(0, 10);
let bad = 0, conComida = 0, conSueno = 0; const TOTAL = 400;
for (let t = 0; t < TOTAL; t++) {
  const T = 20800 + rnd(400), now = day(T), rid = ['a', 'b', 'c', 'z'];
  const st = { groups: [{ id: 'g1', active: 1, position: 0 }, { id: 'g2', active: 0, position: 1 }],
    routines: rid.map((id, i) => ({ id, name: 'R' + id, color: '#00000' + i, position: i, group_id: id === 'z' ? 'g2' : 'g1' })),
    exercises: rid.flatMap(r => [0, 1, 2].map(i => ({ id: r + i, routine_id: r, slug: 's' + r + i, position: i, kind: ['cardio', 'asistida', 'fuerza'][i], sets: 3 }))),
    plan: [0, 1, 2, 3, 4, 5, 6].filter(() => rnd(3)).map(weekday => ({ weekday, routine_id: 'a' })), sessions: [], sets: [], days: [], foods: [], health: [], workouts: [], goals: rnd(6) ? [{ date: day(T - 20), kcal: 2000, protein: 120, spend: rnd(4) ? 2400 : null }, { date: day(T - rnd(6)), kcal: 1900, protein: rnd(2) ? 120 : null }] : [] };
  for (let n = T - 31; n <= T; n++) if (rnd(4)) for (let k = 0; k < 1 + rnd(4); k++) st.foods.push({ date: day(n), kcal: 300 + rnd(700), protein: rnd(60) });
  if (rnd(4)) for (let n = T - 60; n <= T; n++) { const H = (key, value) => { if (rnd(5)) st.health.push({ date: day(n), key, value }); };
    H('sueno', 3 + Math.random() * 6); H('dormir', -1 + Math.random() * 4); H('pulso', 60 + rnd(14)); H('pasos', 1000 + rnd(11000));
    if (n > T - 31 && !rnd(3)) st.workouts.push({ date: day(n), name: ['Interior Caminar', 'Aire Libre Caminar', 'Interior Correr', 'Aire Libre Ciclismo', 'Entrenamiento de fuerza'][rnd(5)], start: day(n) + ' ' + (10 + rnd(10)) + ':00', minutes: 10 + rnd(50) }); }
  for (let n = T - [45, 45, 20, 8, 3][rnd(5)]; n <= T; n++) if (!rnd(3)) { const r = rid[rnd(8) ? rnd(3) : 3], id = day(n) + '_' + r; st.sessions.push({ id, date: day(n), routine_id: r });
    for (let e = 0; e < 3; e++) for (let k = 0; k < (e ? 3 : 1); k++) if (rnd(6)) st.sets.push({ session_id: id, re_id: r + e, slug: e ? 's' + r + e : { a: 'incline-treadmill-walk', b: 'cycling-warmup', c: 'running-cooldown', z: 'elliptical' }[r], set_index: k, reps: e ? 12 + rnd(9) : null, kg: e ? 20 + rnd(5) * 5 : null, minutes: e ? null : 10 + rnd(30), done_at: rnd(3) ? day(n) + 'T' + (10 + rnd(10)) + ':00:00Z' : null, ok: rnd(4) ? 1 : 0 }); }
  for (let n = T - 3; n < T + 12; n++) if (!rnd(8)) st.days.push({ date: day(n), routine_id: ['a', 'b', 'c', ''][rnd(4)] });
  const at = d => { class D extends Date { constructor(...a) { a.length ? super(...a) : super(d + 'T12:00'); } } return vm.runInNewContext(code, { ST: JSON.parse(JSON.stringify(st)), NOW: d, Date: D }); };
  const app = at(now), w = resumen(st, now); if (app.fn >= 3) conComida++; if (app.sn >= 3) conSueno++;
  if (JSON.stringify(w).match(/kcal|protein|food|comida|sleep|sueno|pulso|pasos|cardio|health/)) { bad++; console.log('el resumen muestra comidas o datos de salud'); }
  const trained = st.sets.some(x => x.ok && x.session_id.startsWith(now) && !x.session_id.endsWith('z'));
  const fc = app.fc.filter(([d]) => !(trained && d === now)), mine = w.sigue.map(x => [x.fecha, x.rutina]);
  const want = fc.slice(0, mine.length); if (mine.length < Math.min(2, fc.length) || JSON.stringify(want) !== JSON.stringify(mine) || app.idx !== w.indice || app.racha !== w.racha) { if (!bad++) console.log(now, trained, fc, mine, app.idx, w.indice, app.racha, w.racha); }
  // Los días siguientes, sin entrenar
  w.dias.forEach(x => { const f = at(x.fecha).fc, m = x.sigue.map(y => [y.fecha, y.rutina]); if (JSON.stringify(f.slice(0, m.length)) !== JSON.stringify(m) || m.length < Math.min(2, f.length)) { if (!bad++) console.log(now, x.fecha, f, m); } });
}
console.log(bad ? `${bad} de ${TOTAL} distintos` : `${TOTAL} estados: igual que la app (${conComida} con comida y ${conSueno} con sueño en el índice)`); process.exitCode = bad ? 1 : 0;
