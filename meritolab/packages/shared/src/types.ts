/**
 * Tipos compartidos web ⇄ api. Espejo del esquema GraphQL; en CI se validan
 * contra el SDL con graphql-codegen para que no diverjan.
 */
export type ExamMode = 'PRACTICA' | 'EXAMEN_REAL' | 'MICROLEARNING' | 'DIAGNOSTICO';
export type AttemptStatus = 'IN_PROGRESS' | 'SUBMITTED' | 'EXPIRED' | 'ABANDONED';

export interface QuestionOption {
  id: string;
  label: string;
  body: string;
}

export interface Question {
  id: string;
  body: string;
  contextText: string | null;
  difficulty: 'BASICA' | 'MEDIA' | 'ALTA';
  options: QuestionOption[];
}

export interface LegalRef {
  norma: string;
  articulo: string;
  tema?: string;
  url?: string;
}

export interface AiExplanation {
  id: string;
  content: string;
  model: string;
}

export interface AnswerFeedback {
  answer: { id: string; isCorrect: boolean };
  correctOptionId: string;
  staticExplanation: string;
  legalBasis: LegalRef[];
  aiExplanation: AiExplanation | null;
  xpEarned: number;
  unlockedAchievements: Array<{ slug: string; name: string; icon: string }>;
}
