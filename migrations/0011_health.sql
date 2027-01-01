-- Datos de Apple Health que envía Health Auto Export desde el iPhone del usuario (los recibe src/salud.js).
CREATE TABLE IF NOT EXISTS health_daily (
  date TEXT NOT NULL,                 -- día local del teléfono, YYYY-MM-DD
  key TEXT NOT NULL,                  -- activa, reposo (kcal), pasos, peso (kg), pulso (reposo, lpm), sueno, profundo, rem, nucleo (horas)
  value REAL NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (date, key)
);
CREATE TABLE IF NOT EXISTS health_workouts (
  id TEXT PRIMARY KEY,
  date TEXT NOT NULL,
  name TEXT NOT NULL,
  start TEXT NOT NULL,                -- hora local del teléfono, YYYY-MM-DD HH:MM
  minutes REAL,
  kcal REAL,
  km REAL,
  hr_avg REAL,
  hr_max REAL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS health_workouts_date ON health_workouts(date);
-- Una sola fila: la huella (SHA-256) de la clave de envío y cómo salió el último envío. La clave misma no se guarda.
CREATE TABLE IF NOT EXISTS health_link (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  key_hash TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  last_at TEXT,
  last_ok INTEGER,
  last_note TEXT
);
