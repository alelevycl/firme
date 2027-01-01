-- Lo que el usuario dice, pesa o corrige de sus comidas, para que Claude lo use la próxima vez.
-- Solo datos del usuario: nunca una estimación anterior de Claude.
CREATE TABLE IF NOT EXISTS food_facts (
  id TEXT PRIMARY KEY,
  text TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
