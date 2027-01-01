-- Fotos de progreso (frente y perfil). Privadas: solo se sirven detrás del login de la app.
CREATE TABLE IF NOT EXISTS body_photos (
  id TEXT PRIMARY KEY,
  date TEXT NOT NULL,
  view TEXT NOT NULL,
  mime TEXT NOT NULL DEFAULT 'image/jpeg',
  data BLOB NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS body_photos_date ON body_photos(date);
