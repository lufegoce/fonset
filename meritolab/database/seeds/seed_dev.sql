-- MeritoLab — Seed de desarrollo: convocatoria demo, planes, logros base
-- y la pregunta de ejemplo del brief (acción de nulidad vs acto general).

BEGIN;

INSERT INTO convocatorias (id, slug, name, entity, exam_date) VALUES
  ('11111111-1111-1111-1111-111111111111', 'cnsc-territorial-2026',
   'Convocatoria Territorial 2026', 'CNSC', '2026-11-15');

INSERT INTO competencias (id, convocatoria_id, slug, name, weight_pct) VALUES
  ('22222222-2222-2222-2222-222222222221', '11111111-1111-1111-1111-111111111111', 'funcionales', 'Competencias Funcionales', 55),
  ('22222222-2222-2222-2222-222222222222', '11111111-1111-1111-1111-111111111111', 'comportamentales', 'Competencias Comportamentales', 25),
  ('22222222-2222-2222-2222-222222222223', '11111111-1111-1111-1111-111111111111', 'integridad', 'Prueba de Integridad', 20);

INSERT INTO temas (id, competencia_id, name, legal_refs) VALUES
  ('33333333-3333-3333-3333-333333333331', '22222222-2222-2222-2222-222222222221',
   'Medios de control contencioso-administrativos', '{"Ley 1437 de 2011 (CPACA) arts. 135-148"}');

-- Pregunta de ejemplo del brief
INSERT INTO questions (id, tema_id, status, difficulty, body, explanation, legal_basis) VALUES
  ('44444444-4444-4444-4444-444444444441', '33333333-3333-3333-3333-333333333331',
   'PUBLISHED', 'MEDIA',
   '¿Cuál de las siguientes acciones procede directamente contra un acto administrativo de carácter general expedido por un Ministerio?',
   'Contra los actos administrativos de carácter general procede el **medio de control de nulidad simple** (art. 137, Ley 1437 de 2011 — CPACA). No requiere demostrar un interés particular: cualquier persona puede ejercerlo en defensa de la legalidad abstracta. La nulidad y restablecimiento del derecho (art. 138) procede contra actos particulares que lesionan un derecho subjetivo.',
   '[{"norma":"Ley 1437 de 2011 (CPACA)","articulo":"137","tema":"Nulidad simple"},{"norma":"Ley 1437 de 2011 (CPACA)","articulo":"138","tema":"Nulidad y restablecimiento"}]');

INSERT INTO question_options (question_id, label, body, is_correct, rationale) VALUES
  ('44444444-4444-4444-4444-444444444441', 'A', 'Acción de nulidad simple', true,
   'Correcta: el art. 137 del CPACA establece la nulidad simple como el medio de control procedente contra actos de carácter general.'),
  ('44444444-4444-4444-4444-444444444441', 'B', 'Acción de nulidad y restablecimiento del derecho', false,
   'Procede contra actos particulares y concretos que vulneran un derecho subjetivo (art. 138 CPACA), no contra actos generales.'),
  ('44444444-4444-4444-4444-444444444441', 'C', 'Acción de tutela', false,
   'La tutela (art. 86 C.P.) protege derechos fundamentales ante amenaza o vulneración; es subsidiaria y no es el medio directo contra actos generales.'),
  ('44444444-4444-4444-4444-444444444441', 'D', 'Acción de cumplimiento', false,
   'La acción de cumplimiento (Ley 393 de 1997) busca hacer efectivas normas o actos administrativos, no anularlos.');

INSERT INTO plans (slug, name, interval, price_cop, features) VALUES
  ('semanal',  'Plan Semanal',  'WEEKLY',   1490000, '["Simulacros ilimitados","Tutor IA","Estadísticas"]'),
  ('mensual',  'Plan Mensual',  'MONTHLY',  3990000, '["Todo lo del semanal","Modo Examen Real","Predicción de aprobación","Comunidad premium"]');

INSERT INTO achievements (slug, name, description, kind, icon, xp_reward, criteria) VALUES
  ('racha-7',        'Semana de fuego',   'Practica 7 días seguidos',                'STREAK',    '🔥', 100, '{"metric":"current_streak_days","gte":7}'),
  ('racha-30',       'Imparable',         'Practica 30 días seguidos',               'STREAK',    '⚡', 500, '{"metric":"current_streak_days","gte":30}'),
  ('centurion',      'Centurión',         'Responde 100 preguntas',                  'VOLUME',    '💯', 150, '{"metric":"questions_answered","gte":100}'),
  ('francotirador',  'Francotirador',     '90% de acierto en un simulacro completo', 'PRECISION', '🎯', 300, '{"metric":"attempt_score_pct","gte":90}'),
  ('mentor',         'Mentor',            '10 respuestas aceptadas en el foro',      'COMMUNITY', '🤝', 400, '{"metric":"accepted_replies","gte":10}');

COMMIT;
