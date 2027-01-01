-- Hora (UTC, ISO) en que el usuario marcó cada serie. Vacía en las series anteriores.
ALTER TABLE set_logs ADD COLUMN done_at TEXT;
-- Pulso y calorías dentro de cada entrenamiento del reloj, en tramos de 10 segundos (o de un minuto, según lo que mande el iPhone).
CREATE TABLE IF NOT EXISTS health_pulse (
  workout_id TEXT NOT NULL,
  at TEXT NOT NULL,                   -- UTC ISO, inicio del tramo: se cruza con set_logs.done_at
  avg REAL,
  max REAL,
  kcal REAL,
  PRIMARY KEY (workout_id, at)
);
