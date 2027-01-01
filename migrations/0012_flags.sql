-- Interruptores de la app. salud = 'off' apaga todo lo de Apple Health sin publicar nada (ver scripts/salud-*.sql).
CREATE TABLE IF NOT EXISTS app_flags (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
