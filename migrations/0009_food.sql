-- Registro de comidas. El usuario cuenta en el chat qué comió y Claude lo anota aquí con calorías y macros estimados.
CREATE TABLE IF NOT EXISTS food_logs (
  id TEXT PRIMARY KEY,
  date TEXT NOT NULL,                 -- día en que se comió, hora de Chile, YYYY-MM-DD
  meal TEXT NOT NULL CHECK (meal IN ('desayuno', 'almuerzo', 'once', 'cena', 'snack')),
  name TEXT NOT NULL,                 -- "Marraqueta con palta"
  qty TEXT NOT NULL DEFAULT '',       -- porción en palabras: "1 unidad, 100 g"
  kcal REAL NOT NULL,
  protein REAL,                       -- gramos
  carbs REAL,
  fat REAL,
  position INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS food_logs_date ON food_logs(date);

-- Techo diario de calorías. Rige desde su fecha hasta la siguiente, así el historial conserva el techo de cada época.
CREATE TABLE IF NOT EXISTS food_goals (
  date TEXT PRIMARY KEY,
  kcal REAL NOT NULL,                 -- techo diario
  protein REAL,                       -- meta de proteína en gramos
  spend REAL,                         -- gasto diario estimado (basal por actividad)
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
