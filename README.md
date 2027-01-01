# FIRME

App personal de entrenamiento para el teléfono: rutinas, series, pesos, cardio, salidas con mapa, comidas, peso, sueño, historial y progreso. Es de una sola persona: cada quien instala la suya, con su propia cuenta y sus propios datos.

Este repositorio trae solo el código. No incluye datos de nadie, y las rutinas que aparecen al instalar son de ejemplo.

## Cómo está armada

| Pieza | Dónde |
| --- | --- |
| Interfaz (HTML, CSS, JS sin frameworks) | `public/` |
| API, ingreso y catálogo de ejercicios | `src/worker.js` (Cloudflare Worker) |
| Comidas por foto, audio o texto, con Claude | `src/plate.js` |
| Apple Health (opcional) | `src/salud.js` (otro Worker) |
| Base de datos | Cloudflare D1 (`migrations/`) |
| Resúmenes para widgets de iPhone (opcional) | `widget/` |
| Datos de ejercicios de MoveKit | `movekit/database/` |

## Probarla en tu computador

Necesitas Node.js y Python 3.

```sh
npm install
printf 'LOCAL_DEV=1\n' > .dev.vars   # solo en local: salta el ingreso
npx wrangler d1 migrations apply mi-gimnasio --local
python3 scripts/publish-static.py
npx wrangler d1 execute mi-gimnasio --local --file dist/static.sql
npx wrangler dev
```

El audio de las comidas usa Workers AI, que siempre corre en Cloudflare: si `wrangler dev` pide iniciar sesión, usa `npx wrangler login` o quita el bloque `ai` de `wrangler.jsonc`.

## Instalarla en tu cuenta de Cloudflare

1. `npx wrangler login`
2. `npx wrangler d1 create mi-gimnasio` y copia el `database_id` en `wrangler.jsonc`, donde dice `TU-DATABASE-ID`.
3. `npm run migrate` crea las tablas y `npm run static` sube la interfaz.
4. `npm run deploy` publica el Worker. Todavía no deja entrar a nadie.
5. En Cloudflare Zero Trust, crea una aplicación de Access para la dirección del Worker, con una regla que permita solo tu correo. Copia la dirección de tu equipo y el "Application Audience (AUD) Tag" en `ACCESS_TEAM` y `ACCESS_AUD` de `wrangler.jsonc`, y repite `npm run deploy`.
6. En el iPhone, abre la dirección en Safari y elige Compartir, *Agregar a inicio*.

Para publicar cambios: `npm run migrate` (base de datos), `npm run static` (`public/`) y `npm run deploy` (`src/`). Primero la interfaz y después el Worker.

## Actualizarla

Con tu instalación andando, y con tus cambios de configuración guardados en un commit:

```sh
git pull
npm install
npm run migrate   # agrega lo que falte en la base; no borra tus datos
npm run static
npm run deploy
```

Si usas Apple Health, publica también su Worker con `npx wrangler deploy -c wrangler.salud.jsonc`.

## Opcionales

**Comidas con Claude.** Carga tu propia clave de API con `npx wrangler secret put ANTHROPIC_API_KEY`. Cada consulta se cobra a tu cuenta. Sin la clave, el resto de la app funciona igual.

**Techo de calorías.** La pestaña Comidas necesita un techo diario. Pon el tuyo así (los números son un ejemplo):

```sh
npx wrangler d1 execute mi-gimnasio --remote --command "INSERT INTO food_goals (date, kcal, protein, spend) VALUES ('2026-01-01', 2000, 120, 2400)"
```

**Apple Health.** Usa la app de iPhone Health Auto Export y un Worker aparte que solo recibe datos.

1. Pon tu `database_id` en `wrangler.salud.jsonc` y publica con `npx wrangler deploy -c wrangler.salud.jsonc`.
2. En `public/app.js`, cambia `TU-SUBDOMINIO` en `HURL` por tu subdominio de workers.dev y repite `npm run static`.
3. Crea la clave de envío en la app, en Salud. Se muestra una sola vez.

En Health Auto Export hacen falta dos automatizaciones, Métricas de salud y Entrenamientos; la app muestra en Salud qué marcar en cada una. Para ver tu pulso durante las pesas y tus zonas de esfuerzo, en la de Entrenamientos enciende las métricas del entrenamiento y elige Segundos en su agrupación. Si el reloj grabó un cardio, sus datos reemplazan a lo que marcaste en la app y nunca se suman los dos.

`scripts/salud-apagar.sql` lo apaga, `scripts/salud-encender.sql` lo vuelve a encender y `scripts/salud-borrar-datos.sql` borra esos datos para siempre.

**Salidas con mapa.** Necesita Apple Health. Graba la caminata o el trekking con el reloj y enciende "Incluir datos de ruta" en la automatización de Entrenamientos: la salida aparece con su mapa, el cerro en 3D, la altura y tu esfuerzo en cada subida. Los mapas vienen de OpenStreetMap, la altura de Terrain Tiles (AWS) y la foto satelital de Esri World Imagery. Todo pasa por tu Worker, así que esos servicios no ven tu teléfono. Deja sus créditos a la vista y no descargues zonas completas. Una ruta muestra dónde vives y por dónde te mueves: no la compartas ni la subas a un repositorio.

**Grasa y masa magra.** Si tu pesa las envía a Apple Health, llegan solas junto con el peso. Si además te mediste en una máquina de composición corporal, puedes guardar el resultado en la base de datos y queda plegado en Tus medidas, como referencia. Las claves son `bc_grasa`, `bc_visceral`, `bc_musculo`, `bc_libre`, `bc_agua`, `bc_basal`, `bc_peso` y `bc_imc`; con `_lo` y `_hi` al final va el rango ideal. Los números son un ejemplo:

```sh
npx wrangler d1 execute mi-gimnasio --remote --command "INSERT INTO body_metrics (date, key, value) VALUES ('2026-01-15', 'bc_grasa', 20), ('2026-01-15', 'bc_grasa_lo', 10), ('2026-01-15', 'bc_grasa_hi', 20)"
```

**Demo sin ingreso.** `wrangler.demo.jsonc` publica la misma app con datos inventados y su propia base. La interfaz reconoce la demo porque la dirección empieza con `mi-gimnasio-demo.`

**Widget.** `widget/resumen.js` entrega un resumen de solo lectura en una ruta secreta (variable `RUTA`). Repite las reglas de `public/app.js`: si cambias unas, cambia las otras. `widget/calorias.js` hace lo mismo con los totales de calorías del día. Quien consiga esas direcciones ve los números, así que no las compartas.

## Seguridad

- Entra solo quien permita tu regla de Cloudflare Access, y el Worker revisa además la firma del ingreso. Sin `ACCESS_TEAM` y `ACCESS_AUD` no entra nadie.
- Nunca subas claves al repositorio. `.dev.vars` y `.env` ya están en `.gitignore`.
- La app solo carga lo que está en `SECURITY`, en `src/worker.js`. Un dominio nuevo se anota ahí.
- No se puede usar `onclick=` ni `onchange=` en el HTML, porque esas cabeceras lo bloquean.

## Pruebas

```sh
node scripts/test-salud.mjs
node scripts/test-resumen.mjs
node scripts/test-pulso.mjs
node scripts/test-calorias.mjs
node scripts/test-calce.mjs
node scripts/test-rutas.mjs
node scripts/test-zonas.mjs
```

## MoveKit

Exercise data by [MoveKit](https://movekit.com), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). `movekit/database/` es una copia sin cambios de [movekit-dev/exercise-database](https://github.com/movekit-dev/exercise-database) (commit cbc2d87), con sus licencias y avisos.

Los videos e imágenes no están en este repositorio y no tienen licencia abierta. La app muestra las vistas previas con marca de agua directamente desde MoveKit, que las ofrece solo para desarrollo y evaluación. Para usarlas en serio, guardarlas o quitarles la marca de agua hace falta una licencia: https://movekit.com/license. El código admite figuras recortadas con luz propia (`LUZ` y `OWN_VIDEOS` en `public/app.js`), pero no vienen incluidas porque son videos de MoveKit modificados.
