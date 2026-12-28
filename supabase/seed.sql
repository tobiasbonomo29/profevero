-- Datos iniciales: planes (precios de ejemplo, editables desde el panel) y cápsulas de muestra.
-- Correr una vez en el SQL Editor de Supabase, después de la migración.
insert into public.plans (audience, name, level, price_ars, description, features, active, sort_order) values
('empresa', 'Empresas', null, 60000, 'Todo el catálogo para tu equipo, con cápsulas nuevas cada semana.',
  array['Un usuario para toda la empresa','10 cápsulas nuevas por semana','Tu logo en el portal','Reporte mensual de pausas'], true, 1),
('particular', 'Particular · Inicial', 'inicial', 10000, 'Para empezar a moverte de a poco.',
  array['Cápsulas de nivel inicial','Acceso desde el celular o la compu'], false, 2),
('particular', 'Particular · Intermedio', 'intermedio', 14000, 'Para quienes ya se mueven y quieren sumar intensidad.',
  array['Cápsulas de nivel inicial e intermedio','Novedades cada semana','Acceso desde el celular o la compu'], true, 3),
('particular', 'Particular · Avanzado', 'avanzado', 18000, 'El pack completo, con las rutinas más desafiantes.',
  array['Todas las cápsulas, de todos los niveles','Novedades cada semana','Acceso desde el celular o la compu'], true, 4);

-- Cápsulas de muestra con un video público. Reemplazalas desde el panel o el Estudio IA.
insert into public.capsules (title, category, duration_minutes, description, steps, video_path) values
('Cuello liviano en 3 minutos', 'cuello-hombros', 3, 'Para soltar la tensión que se acumula en el cuello después de horas mirando la pantalla.',
  array['Sentate derecho, con los pies apoyados en el piso.','Llevá la oreja derecha hacia el hombro, sin subir el hombro. Respirá 3 veces.','Repetí del lado izquierdo.','Bajá el mentón hacia el pecho y quedate 3 respiraciones.','Hacé 5 círculos lentos con los hombros hacia atrás.'],
  'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4'),
('Hombros fuera de las orejas', 'cuello-hombros', 4, 'Movilidad de hombros para cuando sentís que estás todo el día encogido frente a la compu.',
  array['Subí los hombros hacia las orejas inhalando.','Soltalos de golpe al exhalar. Repetí 5 veces.','Entrelazá las manos detrás de la espalda y abrí el pecho.','Cruzá un brazo por delante del cuerpo y sostenelo con el otro 20 segundos.','Cambiá de lado.'],
  'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4'),
('Espalda despierta en la silla', 'espalda', 5, 'Una secuencia corta para mover la columna sin levantarte del escritorio.',
  array['Sentate en el borde de la silla.','Inhalá arqueando la espalda y mirando apenas hacia arriba.','Exhalá redondeando la espalda. Repetí 6 veces.','Girá el tronco hacia la derecha apoyando la mano en el respaldo. 3 respiraciones.','Repetí hacia la izquierda.'],
  'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4'),
('Rotaciones para la zona lumbar', 'espalda', 4, 'Para aliviar la zona baja de la espalda cuando pasás mucho tiempo sentado.',
  array['Parate con los pies al ancho de la cadera.','Manos en la cintura, hacé círculos lentos con la cadera. 5 por lado.','Llevá las manos a la zona lumbar y extendé suavemente hacia atrás.','Flexioná el tronco hacia adelante con las rodillas sueltas.','Subí despacio, vértebra por vértebra.'],
  'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4'),
('Bombeo de tobillos', 'piernas', 3, 'Activa la circulación de las piernas. Ideal si notás pesadez al final del día.',
  array['Sentado, estirá una pierna hacia adelante.','Llevá la punta del pie hacia vos y después hacia adelante. 15 veces.','Hacé 10 círculos con el tobillo para cada lado.','Cambiá de pierna.'],
  'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4'),
('Levantate y caminá: retorno venoso', 'piernas', 5, 'Una pausa de pie para activar las piernas y volver con más energía.',
  array['Parate al lado de la silla.','Subí y bajá en puntas de pie 20 veces.','Marchá en el lugar levantando las rodillas durante 1 minuto.','Hacé 10 sentadillas cortas usando la silla de referencia.','Terminá caminando un minuto por la oficina.'],
  'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4'),
('Manos que teclean', 'manos', 3, 'Estiramientos de manos y muñecas para quienes usan mucho el teclado y el mouse.',
  array['Estirá un brazo con la palma hacia arriba y llevá los dedos hacia abajo. 20 segundos.','Ahora con la palma hacia abajo. 20 segundos.','Abrí y cerrá las manos con fuerza 10 veces.','Hacé círculos con las muñecas para ambos lados.','Cambiá de brazo.'],
  'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4'),
('Respiración 4-6 para bajar un cambio', 'cuello-hombros', 4, 'Una pausa para calmar la cabeza entre reuniones o antes de una tarea difícil.',
  array['Sentate cómodo y apoyá las manos sobre las piernas.','Cerrá los ojos o bajá la mirada.','Inhalá por la nariz contando 4.','Exhalá por la boca contando 6.','Repetí durante 3 minutos.'],
  'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4');
