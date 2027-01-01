// Comida por foto, audio o texto: Claude estima los alimentos, sus gramos, calorías y macros (readPlate).
// Usa la clave de API del usuario, guardada como secreto ANTHROPIC_API_KEY del Worker. El audio se pasa antes a texto con Workers AI (hear).
// Ni las fotos ni los audios se guardan en la app.
import Anthropic from '@anthropic-ai/sdk';

const MODEL = 'claude-opus-5-6';
const USD = { input: 4 / 1e6, output: 20 / 1e6, write: 5 / 1e6, read: 0.2 / 1e6 }; // precio por token del modelo (write y read: caché)
export const CATS = ['Platos', 'Carnes, pescados y huevos', 'Panes y cereales', 'Lácteos', 'Frutas y verduras', 'Dulces y snacks', 'Bebidas', 'Otros'];

const number = description => ({ type: 'number', description });
const FOODS = {
  type: 'array', description: 'Alimentos que se ven o que la persona cuenta. Vacío si no hay comida.',
  items: {
    type: 'object', additionalProperties: false, required: ['name', 'basis', 'grams', 'kcal', 'protein', 'carbs', 'fat', 'cat', 'sure', 'menu_id'],
    properties: {
      name: { type: 'string', description: 'Nombre corto en español de Chile' },
      basis: { type: 'string', description: 'La cuenta que haces antes de dar los números, en una o dos frases: tamaño en cm y con qué lo comparaste, y gramos y kcal de cada parte. Ej.: "Mide 12 cm, como la mano. Tortilla de trigo de 15 cm 30 g 90 kcal, huevo 40 g 65 kcal, lechuga 10 g 2 kcal"' },
      grams: number('Gramos comestibles en total según esa cuenta, o ml si es bebida'),
      kcal: number('Calorías de esos gramos: la suma de las partes'), protein: number('Gramos de proteína'), carbs: number('Gramos de carbohidratos'), fat: number('Gramos de grasa'),
      cat: { type: 'string', enum: CATS },
      sure: { type: 'boolean', description: 'false si dudas de qué alimento es o de su cantidad, si una parte queda tapada o fuera de la foto, si no se sabe con qué está preparado y eso cambia mucho el total, o si la persona lo nombra sin decir cuánto. true si la persona dijo qué es y cuánto, o se lee la etiqueta' },
      menu_id: { type: ['string', 'null'], description: 'id de la lista de la persona si es la misma comida; si no, null' },
    },
  },
};
// Datos que el usuario cuenta y sirven para otra vez. Se guardan solo si el usuario los deja marcados al guardar la comida
const LEARN = {
  type: 'array', description: 'Datos que la persona dijo en esta comida y que sirven para calcular mejor otras. Casi siempre vacío',
  items: {
    type: 'object', additionalProperties: false, required: ['text', 'replaces'],
    properties: { text: { type: 'string', description: 'El dato en una frase corta que se entienda sola. Ej.: "Tu bol azul lleno de arroz pesa 180 g"' }, replaces: { type: ['string', 'null'], description: 'id del dato guardado que este corrige; si no, null' } },
  },
};
const SCHEMA = {
  type: 'object', additionalProperties: false, required: ['foods', 'note', 'questions', 'learn'],
  properties: {
    foods: FOODS, learn: LEARN,
    note: { type: 'string', description: 'Una frase corta con lo que más podría cambiar el resultado. Vacía si no hay nada que avisar.' },
    questions: {
      type: 'array', description: 'Todas las preguntas cuya respuesta cambiaría el total en 30 kcal o más, de la más a la menos importante. Vacío si con lo que hay basta o si ya hay una estimación anterior',
      items: {
        type: 'object', additionalProperties: false, required: ['q', 'options'],
        properties: { q: { type: 'string', description: 'Pregunta corta y concreta, de tú' }, options: { type: 'array', items: { type: 'string' }, description: 'De 2 a 4 respuestas posibles, de una a cuatro palabras cada una' } },
      },
    },
  },
};
const RULES = `Eres nutricionista, con experiencia en estimar porciones a partir de fotos y en la composición de las comidas que se comen en Chile. Estimas las calorías de una comida a partir de fotos, de lo que la persona cuenta o de las dos cosas, para el registro diario de una persona que vive en Chile y quiere bajar de peso. Un total realista le sirve más que uno optimista o uno exagerado: un número inflado le hace perder la confianza en el registro.

Cómo estimar:
- Reconoce cada alimento por separado cuando se distinga (carne, arroz, ensalada). Un guiso o plato mezclado va como un solo alimento, y también un sándwich, un wrap o una empanada, pero calculado por partes: masa o pan, relleno y salsa.
- Primero mide y después cuenta. Saca el tamaño en centímetros con las referencias de la foto: manos (un pulgar mide unos 2 cm de ancho y la palma unos 9), mondadientes (unos 6,5 cm), cubiertos (unos 20 cm), diámetro del plato, vasos, envases, servilletas. De ahí saca los gramos de cada parte, considerando la altura y lo que queda tapado. Solo si es un plato servido sin ninguna referencia, supón que mide 26 cm.
- Una foto de cerca hace ver grande lo chico. Lo de cóctel, evento o servido en miniatura es chico: un mini wrap o mini sándwich entero suele pesar entre 50 y 90 g. No uses el peso de la porción normal de restaurante.
- Pesos que ayudan: tortilla de 15 cm, 25 a 30 g (trigo unas 90 kcal, maíz unas 65); de 20 cm, 45 g (unas 140 kcal); de 25 cm, 65 g (unas 200 kcal). Un huevo sin cáscara, 50 g (72 kcal). Una hoja de lechuga, 5 a 10 g.
- Da el valor más probable, no el más alto del rango. Antes de responder, revisa que gramos y calorías calcen con el tamaño real y con las calorías por 100 g de ese alimento.
- Usa valores de composición del alimento ya cocido o tal como se sirve, no crudo.
- Incluye el aceite, la mantequilla o el aliño que esa preparación lleva casi siempre, en cantidad normal y dentro del alimento que los lleva. No supongas queso, salsas ni rellenos que no se ven ni te contaron.
- Si se lee la etiqueta de un envase, usa sus valores.
- Si hay varias fotos, son de la misma comida: el mismo plato desde otro ángulo o cerca, u otros platos. No cuentes dos veces el mismo alimento.
- No cuentes platos de otras personas ni comida del fondo.
- Usa los nombres que se usan en Chile: palta, porotos, marraqueta, choclo, zapallo, betarraga.
- Lo que la persona cuenta manda sobre lo que tú ves: si dice que mide 15 cm, que es chico o qué lleva adentro, calcula con eso. Suma también lo que menciona y no aparece en las fotos.
- Lo que cuenta suele venir de un audio pasado a texto: puede traer palabras mal transcritas, muletillas o correcciones sobre la marcha. Interprétalo con sentido común y, si se corrige, vale lo último que dijo.
- Sin fotos, anota todo lo que dice que comió y nada que no haya dicho. Si no dice cuánto, usa la porción habitual en Chile.
- Lo que ya sabes de la persona son datos que ella dio o corrigió otras veces. Úsalos cuando calcen con esta comida: el peso de su bol, su receta, la marca que compra. Una porción suya sirve de referencia, pero si en la foto o en lo que cuenta la cantidad es otra, manda la de ahora. No preguntes lo que ya sabes.
- En learn anota solo lo que la persona dijo en esta comida y se repetirá: cuánto pesa o mide algo suyo, una receta de la casa, la marca o la etiqueta de algo que come seguido, su porción de siempre. Nunca tus estimaciones, ni algo de una sola vez, ni lo que ya sabes.
- No agregues margen por precaución, tampoco cuando dudes: da el valor más probable y marca sure en false.`;
const SYSTEM = `${RULES}
- Pregunta solo lo que no se sabe por las fotos ni por lo que contó, y la persona sí sabe: cuánto comió, con cuánto aceite se hizo, qué salsa lleva, si comió todo, el tamaño del plato. Estima igual con lo más probable, sin esperar la respuesta. No preguntes lo que ya te dijo.
- Solo puedes preguntar una vez: haz de inmediato todas las preguntas que necesites, sobre todos los alimentos, sin guardarte ninguna. Una pregunta por dato, sin repetir. Si ya hay una estimación anterior, no preguntes más y cierra el cálculo con lo que sabes.`;

// Conversación sobre una comida ya calculada. Un cambio se propone; se aplica solo si el usuario lo acepta en la app.
const CHAT_SCHEMA = {
  type: 'object', additionalProperties: false, required: ['reply', 'change', 'foods', 'learn'],
  properties: {
    reply: { type: 'string', description: 'Tu respuesta, en texto simple' },
    change: { type: 'boolean', description: 'true si la estimación vigente debe cambiar por lo que se habló' },
    foods: { ...FOODS, description: 'Si change es true, la lista completa y corregida, también con los alimentos que no cambian. Si es false, vacía' },
    learn: LEARN,
  },
};
const CHAT = `${RULES}

Ahora conversas con esa persona sobre una comida que ya estimaste y que todavía no guarda:
- Responde lo que pregunta, de tú, en español de Chile, en una a cuatro frases. Texto simple: sin listas, sin negritas, sin títulos.
- Explica con números, a partir de la cuenta que viene en la estimación vigente: gramos, calorías por 100 g, aceite que supusiste. Di qué es dato y qué es suposición tuya.
- Si te da un dato nuevo o corrige algo, pon change en true y manda la lista completa corregida. Conserva igual lo que no cambia, también lo que la persona editó. Pon sure en true en lo que ahora sabes. En reply di qué cambia, sin decir que ya quedó aplicado: la persona lo acepta con un botón.
- Si solo pregunta, supone un caso (y si hubiera comido la mitad) o duda sin dar un dato, deja change en false y contesta. Si al revisar ves que te equivocaste, reconócelo y propón el cambio. Si tu cálculo está bien, mantenlo y di por qué.
- Si pregunta por su día, usa los totales del día que recibes. No los inventes si no están.
- Si pregunta algo que no tiene que ver con comida, dilo en una frase y vuelve a esta comida.`;

const MAX_PICS = 4;
export class PlateError extends Error { constructor(message, status = 502) { super(message); this.status = status; } }

// Fotos válidas, como bloques para Claude
function pictures(images) {
  const pics = images.map(x => /^data:image\/jpeg;base64,([A-Za-z0-9+/]+=*)$/.exec(x || '')?.[1]);
  if (pics.length > MAX_PICS) throw new PlateError(`Puedes mandar hasta ${MAX_PICS} fotos.`, 400);
  if (pics.some(x => !x || x.length > 2e6)) throw new PlateError('La foto no es válida.', 400);
  return pics.map(data => ({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data } }));
}
// Sin porciones ni calorías: al verlas, Claude copiaba las de la lista en vez de medir la foto
const menuText = menu => menu.length ? `Comidas que la persona ya tiene en su lista (id | nombre). Sirven solo para reconocer la misma comida en menu_id; el tamaño y las calorías calcúlalos de nuevo:\n${menu.map(x => `${x.id} | ${x.name}`).join('\n')}` : '';
const factText = facts => facts.length ? `Lo que ya sabes de esta persona (id | dato):\n${facts.map(x => `${x.id} | ${x.text}`).join('\n')}` : '';
// La estimación que está en pantalla. Un texto suelto viene de una versión anterior de la app
const nowText = foods => Array.isArray(foods) ? foods.map(f => `${f.name}: ${f.grams} g, ${f.kcal} kcal, ${Math.round(f.protein)} g de proteína${f.hand ? ' (corregido a mano por la persona)' : ''}${f.basis ? `. Cuenta: ${f.basis}` : ''}`).join('\n') : String(foods || '').slice(0, 4000);
// Pregunta a Claude y devuelve { out, usage }. out es null si no contestó algo que sirva.
async function ask(env, { system, schema, effort, messages }) {
  if (!env.ANTHROPIC_API_KEY) throw new PlateError('Falta conectar tu clave de Claude.', 503);
  const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY, baseURL: env.ANTHROPIC_BASE_URL || undefined, maxRetries: 1, timeout: 120_000 });
  let res;
  try {
    res = await client.beta.messages.create({
      model: MODEL, max_tokens: 16000, system,
      betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default',
      output_config: { effort, format: { type: 'json_schema', schema } }, messages,
    });
  } catch (e) {
    console.error('plate', e?.status, e?.message);
    // Nunca se responde 401 ni 403: la app los lee como sesión vencida y se recarga
    if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) throw new PlateError('Claude no aceptó tu clave. Revisa que esté bien copiada y activa.');
    if (e instanceof Anthropic.RateLimitError) throw new PlateError('Claude está recibiendo muchas consultas. Prueba en un minuto.');
    if (e?.status === 402 || (e instanceof Anthropic.BadRequestError && /credit balance|billing|usage limit/i.test(e.message))) throw new PlateError('Se acabó el crédito de API de tu cuenta de Claude. Vuelve a funcionar cuando se renueve o cargues saldo.');
    if (e instanceof Anthropic.APIConnectionError) throw new PlateError('Claude no respondió. Prueba de nuevo.');
    throw new PlateError('Claude no pudo responder. Prueba de nuevo.');
  }
  const u = res.usage, write = u.cache_creation_input_tokens || 0, read = u.cache_read_input_tokens || 0;
  const usd = u.input_tokens * USD.input + write * USD.write + read * USD.read + u.output_tokens * USD.output;
  const usage = { model: res.model, input: u.input_tokens + write + read, output: u.output_tokens, usd: Math.round(usd * 1e4) / 1e4 };
  let out = null;
  if (res.stop_reason === 'end_turn') { try { out = JSON.parse(res.content.filter(b => b.type === 'text').pop().text); } catch (e) { console.error('plate json', e.message); } }
  return { out, usage };
}
function cleanFoods(list, menu, now) {
  const n = v => Math.max(0, Math.round((+v || 0) * 10) / 10), ids = new Set(menu.map(x => x.id));
  return (list || []).slice(0, 20).map(f => ({
    name: String(f.name || '').trim().slice(0, 80), basis: String(f.basis || '').trim().slice(0, 400), grams: Math.round(n(f.grams)), kcal: Math.round(n(f.kcal)), protein: n(f.protein), carbs: n(f.carbs), fat: n(f.fat),
    cat: CATS.includes(f.cat) ? f.cat : 'Otros', sure: f.sure !== false, menu_id: ids.has(f.menu_id) ? f.menu_id : null,
  })).filter(f => f.name && f.grams > 0)
    .map(f => (Array.isArray(now) && now.find(x => x.name === f.name && Math.round(x.grams) === f.grams && x.kcal === f.kcal)) || f); // lo que no cambió vuelve igual, con su marca de corregido a mano
}
// Los alimentos que manda la app, revisados: así se sabe qué corrigió el usuario a mano
export function sentFoods(v) {
  if (!Array.isArray(v)) return String(v || '');
  const n = x => Math.max(0, Math.round((+x || 0) * 10) / 10);
  return v.slice(0, 40).map(f => ({ name: String(f?.name || '').trim().slice(0, 80), grams: n(f?.grams), kcal: Math.round(n(f?.kcal)), protein: n(f?.protein), carbs: n(f?.carbs), fat: n(f?.fat), basis: String(f?.basis || '').slice(0, 900), cat: CATS.includes(f?.cat) ? f.cat : 'Otros', sure: f?.sure !== false, menu_id: f?.menu_id ? String(f.menu_id).slice(0, 40) : null, ...(f?.hand ? { hand: true } : {}) })).filter(f => f.name && f.grams > 0);
}
const cleanLearn = (list, facts) => { const ids = new Set(facts.map(x => x.id)); return (list || []).slice(0, 5).map(x => ({ text: String(x.text || '').trim().slice(0, 200), replaces: ids.has(x.replaces) ? x.replaces : null })).filter(x => x.text); };

export async function readPlate(env, { images, hint, previous, menu, facts }) {
  const pics = pictures(images);
  if (!pics.length && !hint) throw new PlateError('Falta una foto o contar qué comiste.', 400);
  const text = [
    menuText(menu), factText(facts),
    previous.length && `Tu estimación anterior, con los cambios que hizo la persona:\n${nowText(previous)}`,
    hint && `Lo que la persona dice de esta comida:\n${hint}`,
    pics.length > 1 ? `Estima la comida de estas ${pics.length} fotos.` : pics.length ? 'Estima lo que hay en la foto.' : 'No hay foto. Estima la comida con lo que cuenta la persona.',
  ].filter(Boolean).join('\n\n');
  const { out, usage } = await ask(env, { system: SYSTEM, schema: SCHEMA, effort: 'high', messages: [{ role: 'user', content: [...pics, { type: 'text', text }] }] });
  if (!out) return { error: pics.length ? 'Claude no pudo estimar esta foto. Prueba con otra.' : 'Claude no pudo estimar esta comida. Cuéntala de otra forma.', usage };
  // El usuario: todas las preguntas juntas la primera vez, y ninguna más al volver a calcular
  const questions = (previous.length ? [] : out.questions || []).slice(0, 20).map(x => ({ q: String(x.q || '').trim().slice(0, 140), options: (x.options || []).slice(0, 4).map(o => String(o).trim().slice(0, 40)).filter(Boolean) })).filter(x => x.q && x.options.length > 1);
  return { foods: cleanFoods(out.foods, menu, previous), note: String(out.note || '').slice(0, 240), questions, learn: cleanLearn(out.learn, facts), usage };
}

// Conversación: chat son los mensajes { me, t } en orden y el último es de la persona; foods, la estimación vigente; day, los totales del día.
// Lo que no cambia (fotos, lista, relato) va primero y con caché, para que cada mensaje cueste menos.
export async function talk(env, { images, hint, foods, chat, day, menu, facts }) {
  const turns = chat.slice(-40).map(x => ({ me: !!x?.me, t: String(x?.t || '').trim().slice(0, 4000) })).filter(x => x.t);
  while (turns.length && !turns[0].me) turns.shift();
  if (!turns.length || !turns.at(-1).me) throw new PlateError('Falta tu mensaje.', 400);
  const pics = pictures(images);
  const context = [menuText(menu), factText(facts), hint && `Lo que la persona dijo de esta comida:\n${hint}`, pics.length ? 'Las fotos son de esta comida.' : 'De esta comida no hay foto.'].filter(Boolean).join('\n\n');
  const messages = [];
  turns.forEach((x, i) => {
    const role = x.me ? 'user' : 'assistant', last = i === turns.length - 1;
    const t = last ? `Estimación vigente:\n${nowText(foods) || 'Ningún alimento'}\n\n${day}\n\nMensaje de la persona:\n${x.t}` : x.t;
    if (messages.at(-1)?.role === role) messages.at(-1).content.push({ type: 'text', text: t }); else messages.push({ role, content: [{ type: 'text', text: t }] });
  });
  messages[0].content.unshift(...pics, { type: 'text', text: context, cache_control: { type: 'ephemeral' } });
  const { out, usage } = await ask(env, { system: CHAT, schema: CHAT_SCHEMA, effort: 'medium', messages });
  const reply = String(out?.reply || '').trim().slice(0, 2000);
  if (!reply) return { error: 'Claude no pudo responder. Pregúntalo de otra forma.', usage };
  const list = out.change ? cleanFoods(out.foods, menu, foods) : [];
  return { reply, foods: list.length ? list : null, learn: cleanLearn(out.learn, facts), usage };
}

// Audio a texto con Whisper en Workers AI. Las palabras de ejemplo ayudan a que escriba bien las comidas chilenas.
const WORDS = 'Lo que comí hoy: porotos, palta, marraqueta, choclo, zapallo, betarraga, yogurt, cazuela, gramos.';
export async function hear(env, data) {
  if (!env.AI) throw new PlateError('El audio no está disponible. Escribe lo que comiste.', 503);
  const audio = /^data:(?:audio|video)\/[^,]*;base64,([A-Za-z0-9+/]+=*)$/.exec(data || '')?.[1];
  if (!audio || audio.length > 8e6) throw new PlateError('El audio no es válido o es muy largo.', 400);
  let res;
  try { res = await env.AI.run('@cf/openai/whisper-large-v3-turbo', { audio, language: 'es', vad_filter: true, initial_prompt: WORDS }); }
  catch (e) { console.error('audio', e?.message); throw new PlateError('No pude pasar el audio a texto. Prueba de nuevo.'); }
  return { text: String(res?.text || '').trim().slice(0, 4000), seconds: Math.round(res?.transcription_info?.duration || 0) };
}
