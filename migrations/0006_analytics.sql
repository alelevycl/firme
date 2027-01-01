-- Cada vez que se abre la app (para cruzar con la constancia)
CREATE TABLE IF NOT EXISTS app_opens (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  day TEXT NOT NULL,                -- fecha local del teléfono, YYYY-MM-DD
  at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS app_opens_day ON app_opens(day);

-- Medidas personales con fecha: peso, cintura, % grasa, estatura, año de nacimiento, sexo...
CREATE TABLE IF NOT EXISTS body_metrics (
  date TEXT NOT NULL,
  key TEXT NOT NULL,
  value REAL NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (date, key)
);
