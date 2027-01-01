-- Rutinas que arma el usuario en el configurador
CREATE TABLE routines (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  sub TEXT NOT NULL DEFAULT '',
  color TEXT NOT NULL DEFAULT '#ff5a1f',
  position INTEGER NOT NULL DEFAULT 0,
  archived INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Ejercicios dentro de cada rutina. slug = id del ejercicio en MoveKit.
-- kind: fuerza (series x reps x kg), asistida (kg = ayuda), cardio (minutos y km), tiempo (series x segundos)
CREATE TABLE routine_exercises (
  id TEXT PRIMARY KEY,
  routine_id TEXT NOT NULL REFERENCES routines(id) ON DELETE CASCADE,
  position INTEGER NOT NULL DEFAULT 0,
  slug TEXT NOT NULL,
  name TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'fuerza',
  sets INTEGER NOT NULL DEFAULT 3,
  rep_lo INTEGER NOT NULL DEFAULT 15,
  rep_hi INTEGER NOT NULL DEFAULT 20,
  target_kg REAL,
  target_min REAL,
  target_km REAL,
  target_sec INTEGER,
  note TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX re_routine ON routine_exercises(routine_id, position);

-- Plan semanal: weekday 0 = domingo ... 6 = sábado
CREATE TABLE plan (
  weekday INTEGER PRIMARY KEY,
  routine_id TEXT REFERENCES routines(id) ON DELETE SET NULL
);

-- Una sesión = una rutina hecha en un día
CREATE TABLE sessions (
  id TEXT PRIMARY KEY,            -- YYYY-MM-DD_<routine_id>
  date TEXT NOT NULL,
  routine_id TEXT NOT NULL,
  routine_name TEXT NOT NULL DEFAULT '',
  done INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX sessions_date ON sessions(date);

-- Cada serie registrada (también cardio: minutes / km)
CREATE TABLE set_logs (
  session_id TEXT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  re_id TEXT NOT NULL,
  slug TEXT NOT NULL,
  set_index INTEGER NOT NULL,
  reps INTEGER,
  kg REAL,
  minutes REAL,
  km REAL,
  seconds INTEGER,
  ok INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (session_id, re_id, set_index)
);
CREATE INDEX set_logs_slug ON set_logs(slug);

-- Historial de cada cambio que hace la app (auditoría)
CREATE TABLE changes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  at TEXT NOT NULL DEFAULT (datetime('now')),
  kind TEXT NOT NULL,
  ref TEXT,
  payload TEXT
);
CREATE INDEX changes_at ON changes(at);
