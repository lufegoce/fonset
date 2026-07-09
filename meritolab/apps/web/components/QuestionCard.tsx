'use client';

/**
 * Tarjeta de pregunta interactiva — el corazón de la UX.
 *
 * Flujo (modo PRACTICA):
 *  1. El usuario toca una opción → mutation answerQuestion.
 *  2. Feedback inmediato: la opción se pinta correcta/incorrecta, aparece la
 *     explicación editorial con el artículo legal citado.
 *  3. Si la explicación del tutor IA está cacheada llega inline; si no, se
 *     abre la subscription y los tokens aparecen en streaming.
 *
 * En modo EXAMEN_REAL el feedback se suprime (llega al enviar el intento).
 */
import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useAnswerQuestion, useAiExplanationStream } from '@/lib/hooks/attempts';
import type { AnswerFeedback, Question } from '@meritolab/shared';

interface Props {
  attemptId: string;
  question: Question;
  mode: 'PRACTICA' | 'EXAMEN_REAL' | 'MICROLEARNING' | 'DIAGNOSTICO';
  position: number;
  total: number;
  onNext: () => void;
}

export function QuestionCard({ attemptId, question, mode, position, total, onNext }: Props) {
  const [selected, setSelected] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<AnswerFeedback | null>(null);
  const [startedAt] = useState(() => Date.now());
  const answerQuestion = useAnswerQuestion();

  // Streaming del tutor IA solo cuando hubo cache-miss.
  const aiStream = useAiExplanationStream({
    questionId: question.id,
    optionId: selected,
    enabled: !!feedback && !feedback.aiExplanation && mode !== 'EXAMEN_REAL',
  });
  const aiText = feedback?.aiExplanation?.content ?? aiStream.text;

  const showFeedback = feedback !== null && mode !== 'EXAMEN_REAL';

  async function handleSelect(optionId: string) {
    if (selected) return; // una sola respuesta por pregunta
    setSelected(optionId);
    const fb = await answerQuestion({
      attemptId,
      questionId: question.id,
      optionId,
      timeSpentMs: Date.now() - startedAt,
    });
    setFeedback(fb);
  }

  function optionStyle(optionId: string): string {
    if (!showFeedback) {
      return selected === optionId
        ? 'border-primary-500 bg-primary-50 dark:bg-primary-950'
        : 'border-neutral-200 dark:border-neutral-700 hover:border-primary-300';
    }
    if (optionId === feedback!.correctOptionId)
      return 'border-success-500 bg-success-50 dark:bg-success-950';
    if (optionId === selected) return 'border-danger-500 bg-danger-50 dark:bg-danger-950';
    return 'border-neutral-200 dark:border-neutral-700 opacity-60';
  }

  return (
    <article className="mx-auto w-full max-w-2xl px-4" aria-labelledby="question-body">
      <header className="mb-4 flex items-center justify-between text-sm text-neutral-500">
        <span>
          Pregunta {position} de {total}
        </span>
        {mode === 'EXAMEN_REAL' && <ExamTimerSlot />}
      </header>

      {question.contextText && (
        <p className="mb-3 rounded-lg bg-neutral-100 p-3 text-sm dark:bg-neutral-800">
          {question.contextText}
        </p>
      )}
      <h2 id="question-body" className="mb-6 text-lg font-semibold leading-snug">
        {question.body}
      </h2>

      <div role="radiogroup" aria-label="Opciones de respuesta" className="flex flex-col gap-3">
        {question.options.map((opt) => (
          <motion.button
            key={opt.id}
            role="radio"
            aria-checked={selected === opt.id}
            disabled={!!selected}
            onClick={() => handleSelect(opt.id)}
            whileTap={{ scale: 0.98 }}
            className={`flex items-start gap-3 rounded-xl border-2 p-4 text-left transition-colors ${optionStyle(opt.id)}`}
          >
            <span className="font-bold">{opt.label}.</span>
            <span>{opt.body}</span>
          </motion.button>
        ))}
      </div>

      <AnimatePresence>
        {showFeedback && (
          <motion.section
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="mt-6 rounded-2xl border border-neutral-200 p-5 dark:border-neutral-700"
            aria-live="polite"
          >
            <h3 className="mb-2 font-semibold">
              {selected === feedback!.correctOptionId ? '✅ ¡Correcto!' : '❌ Incorrecto'}
              <span className="ml-2 text-sm font-normal text-neutral-500">
                +{feedback!.xpEarned} XP
              </span>
            </h3>

            <p className="mb-3 text-sm leading-relaxed">{feedback!.staticExplanation}</p>

            <LegalBasisChips basis={feedback!.legalBasis} />

            <div className="mt-4 border-t border-neutral-200 pt-3 dark:border-neutral-700">
              <h4 className="mb-1 text-sm font-semibold text-primary-600">🤖 Tutor IA</h4>
              {aiText ? (
                <p className="whitespace-pre-wrap text-sm leading-relaxed">
                  {aiText}
                  {aiStream.streaming && <span className="animate-pulse">▍</span>}
                </p>
              ) : (
                <p className="text-sm text-neutral-400">Generando explicación…</p>
              )}
            </div>

            <button
              onClick={onNext}
              className="mt-5 w-full rounded-xl bg-primary-600 py-3 font-semibold text-white hover:bg-primary-700"
            >
              Siguiente pregunta
            </button>
          </motion.section>
        )}
      </AnimatePresence>
    </article>
  );
}

function LegalBasisChips({ basis }: { basis: Array<{ norma: string; articulo: string }> }) {
  if (!basis?.length) return null;
  return (
    <ul className="flex flex-wrap gap-2" aria-label="Fundamento legal">
      {basis.map((b) => (
        <li
          key={`${b.norma}-${b.articulo}`}
          className="rounded-full bg-primary-100 px-3 py-1 text-xs font-medium text-primary-800 dark:bg-primary-900 dark:text-primary-200"
        >
          {b.norma} — art. {b.articulo}
        </li>
      ))}
    </ul>
  );
}

/** El temporizador real vive en el layout del modo examen (deadline server-side). */
function ExamTimerSlot() {
  return <span data-slot="exam-timer" />;
}
