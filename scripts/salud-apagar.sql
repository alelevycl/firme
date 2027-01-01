-- Apaga Apple Health: FIRME deja de recibir datos y las pantallas vuelven a como estaban. Se conserva lo guardado.
INSERT INTO app_flags (key, value) VALUES ('salud', 'off') ON CONFLICT(key) DO UPDATE SET value = 'off', updated_at = datetime('now');
