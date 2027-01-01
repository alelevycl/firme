-- Ruta de cada salida del reloj: una fila por entrenamiento. Es información privada (muestra por dónde se mueve el usuario): nunca en la demo ni en el widget.
CREATE TABLE IF NOT EXISTS health_routes (
  workout_id TEXT PRIMARY KEY,
  start TEXT NOT NULL,                -- UTC ISO del primer punto: se cruza con health_pulse.at
  up REAL, down REAL,                 -- metros subidos y bajados
  alt_min REAL, alt_max REAL,         -- metros sobre el nivel del mar
  moving REAL,                        -- minutos en movimiento
  temp REAL, humidity REAL,           -- °C y %, según el reloj
  effort REAL,                        -- esfuerzo de Apple, 1 a 10
  mini TEXT NOT NULL,                 -- silueta para las listas: [[x,y],...] de 0 a 100, sin coordenadas
  points TEXT NOT NULL,               -- [[segundos, latitud, longitud, altura m, distancia m],...], máximo 1500
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
