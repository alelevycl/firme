-- Rutinas de ejemplo, sin pesos. Cámbialas en la app.
INSERT INTO routines (id,name,sub,color,position) VALUES ('dia-a','Piernas','Cuádriceps, glúteos e isquios','#ff5a1f',0);
INSERT INTO routine_exercises (id,routine_id,position,slug,name,kind,target_min,target_sec) VALUES ('dia-a-1','dia-a',0,'machine-leg-press','Prensa de piernas','fuerza',NULL,NULL);
INSERT INTO routine_exercises (id,routine_id,position,slug,name,kind,target_min,target_sec) VALUES ('dia-a-2','dia-a',1,'machine-leg-extension','Extensión de piernas','fuerza',NULL,NULL);
INSERT INTO routine_exercises (id,routine_id,position,slug,name,kind,target_min,target_sec) VALUES ('dia-a-3','dia-a',2,'seated-leg-curl','Curl de piernas sentado','fuerza',NULL,NULL);
INSERT INTO routine_exercises (id,routine_id,position,slug,name,kind,target_min,target_sec) VALUES ('dia-a-4','dia-a',3,'front-plank','Plancha','tiempo',NULL,30);
INSERT INTO routines (id,name,sub,color,position) VALUES ('dia-b','Empuje','Pecho, hombros y tríceps','#3b82f6',1);
INSERT INTO routine_exercises (id,routine_id,position,slug,name,kind,target_min,target_sec) VALUES ('dia-b-1','dia-b',0,'incline-treadmill-walk','Caminadora','cardio',15,NULL);
INSERT INTO routine_exercises (id,routine_id,position,slug,name,kind,target_min,target_sec) VALUES ('dia-b-2','dia-b',1,'machine-chest-press','Press de pecho en máquina','fuerza',NULL,NULL);
INSERT INTO routine_exercises (id,routine_id,position,slug,name,kind,target_min,target_sec) VALUES ('dia-b-3','dia-b',2,'dumbbell-lateral-raise','Elevaciones laterales','fuerza',NULL,NULL);
INSERT INTO routine_exercises (id,routine_id,position,slug,name,kind,target_min,target_sec) VALUES ('dia-b-4','dia-b',3,'cable-bar-pushdown','Tríceps en polea','fuerza',NULL,NULL);
INSERT INTO routines (id,name,sub,color,position) VALUES ('dia-c','Tirón','Espalda y bíceps','#f3f4f6',2);
INSERT INTO routine_exercises (id,routine_id,position,slug,name,kind,target_min,target_sec) VALUES ('dia-c-1','dia-c',0,'incline-treadmill-walk','Caminadora','cardio',15,NULL);
INSERT INTO routine_exercises (id,routine_id,position,slug,name,kind,target_min,target_sec) VALUES ('dia-c-2','dia-c',1,'lat-pulldown','Jalón al pecho','fuerza',NULL,NULL);
INSERT INTO routine_exercises (id,routine_id,position,slug,name,kind,target_min,target_sec) VALUES ('dia-c-3','dia-c',2,'machine-seated-cable-row','Remo sentado en polea','fuerza',NULL,NULL);
INSERT INTO routine_exercises (id,routine_id,position,slug,name,kind,target_min,target_sec) VALUES ('dia-c-4','dia-c',3,'dumbbell-curl','Curl de bíceps con mancuernas','fuerza',NULL,NULL);
INSERT INTO plan (weekday,routine_id) VALUES (1,'dia-a');
INSERT INTO plan (weekday,routine_id) VALUES (3,'dia-b');
INSERT INTO plan (weekday,routine_id) VALUES (5,'dia-c');
