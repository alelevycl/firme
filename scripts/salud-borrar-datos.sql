-- Borra los datos de Apple Health. NO SE PUEDE DESHACER: solo con el sí del usuario, y después de salud-apagar.sql.
-- Los pesos que entraron desde Salud salen de Tus medidas; los que el usuario escribió se conservan (salvo que sean idénticos al de Salud ese día).
DELETE FROM body_metrics WHERE key = 'peso' AND EXISTS (SELECT 1 FROM health_daily h WHERE h.key = 'peso' AND h.date = body_metrics.date AND h.value = body_metrics.value);
DELETE FROM health_daily;
DELETE FROM health_workouts;
DELETE FROM health_pulse;
DELETE FROM health_routes;
DELETE FROM health_link;
DELETE FROM app_flags WHERE key LIKE 'sinusar:%';
