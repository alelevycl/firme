-- Cambios puntuales al plan: al mover un entrenamiento manteniendo presionado un día del calendario.
-- routine_id = rutina fijada ese día; '' = ese día se descansa aunque el plan diga entrenar.
CREATE TABLE IF NOT EXISTS day_overrides (date TEXT PRIMARY KEY, routine_id TEXT NOT NULL);
