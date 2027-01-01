-- Archivos de la interfaz (public/) que sirve el Worker. Se cargan con scripts/publish-static.py
CREATE TABLE IF NOT EXISTS static_files (
  path TEXT PRIMARY KEY,
  body TEXT NOT NULL,
  sha TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
