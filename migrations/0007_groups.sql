-- Grupos de rutinas: uno activo, los demás archivados para consulta. Solo agrega; no borra nada.
CREATE TABLE IF NOT EXISTS routine_groups (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  position INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
INSERT OR IGNORE INTO routine_groups (id, name, position, active) VALUES ('g1', 'Mis rutinas', 0, 1);
ALTER TABLE routines ADD COLUMN group_id TEXT NOT NULL DEFAULT 'g1';
