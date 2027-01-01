-- Lista de comidas del usuario: lo que cuenta en el chat queda aquí por categoría, para elegirlo después en la app.
CREATE TABLE IF NOT EXISTS food_menu (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  cat TEXT NOT NULL CHECK (cat IN ('Platos', 'Carnes, pescados y huevos', 'Panes y cereales', 'Lácteos', 'Frutas y verduras', 'Dulces y snacks', 'Bebidas', 'Otros')),
  qty TEXT NOT NULL DEFAULT '',       -- a qué equivale una porción: "1 plato, 350 g"
  kcal REAL NOT NULL,                 -- por porción, igual que los macros
  protein REAL,
  carbs REAL,
  fat REAL,
  archived INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
-- De qué comida de la lista salió el registro y cuántas porciones fueron
ALTER TABLE food_logs ADD COLUMN menu_id TEXT;
ALTER TABLE food_logs ADD COLUMN portions REAL NOT NULL DEFAULT 1;
