import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Queue } from 'bullmq';
import { Db } from '../../common/db';
import { AiTutorService } from '../ai-tutor/ai-tutor.service';

export interface AnswerInput {
  attemptId: string;
  questionId: string;
  optionId: string;
  timeSpentMs?: number;
}

@Injectable()
export class AttemptsService {
  constructor(
    private readonly db: Db,
    private readonly aiTutor: AiTutorService,
    private readonly gamificationQueue: Queue,
  ) {}

  async start(userId: string, examId: string) {
    const exam = await this.db.exams.findPublished(examId);
    if (!exam) throw new NotFoundException('Examen no encontrado');
    if (exam.isPremium) await this.assertActiveSubscription(userId);

    // En EXAMEN_REAL el deadline es server-side: el cliente puede pintar el
    // temporizador, pero la verdad vive en deadline_at.
    const deadlineAt =
      exam.mode === 'EXAMEN_REAL' && exam.durationMin
        ? new Date(Date.now() + exam.durationMin * 60_000)
        : null;

    return this.db.attempts.create({ userId, examId, mode: exam.mode, deadlineAt });
  }

  async answer(userId: string, input: AnswerInput) {
    const attempt = await this.findOwned(userId, input.attemptId);
    if (attempt.status !== 'IN_PROGRESS')
      throw new BadRequestException('El intento ya fue enviado');
    if (attempt.deadlineAt && attempt.deadlineAt < new Date()) {
      await this.db.attempts.expire(attempt.id);
      throw new BadRequestException('Tiempo agotado');
    }

    const option = await this.db.questions.findOption(input.questionId, input.optionId);
    if (!option) throw new NotFoundException('Opción inválida');

    const answer = await this.db.answers.upsert({
      attemptId: attempt.id,
      questionId: input.questionId,
      optionId: input.optionId,
      isCorrect: option.isCorrect,
      timeSpentMs: input.timeSpentMs ?? null,
    });

    // XP, rachas y logros se procesan fuera de la transacción del intento.
    await this.gamificationQueue.add('answer-recorded', {
      userId,
      questionId: input.questionId,
      isCorrect: option.isCorrect,
    });

    // Modo EXAMEN_REAL: sin feedback hasta enviar (réplica del día del examen).
    if (attempt.mode === 'EXAMEN_REAL') {
      return { answer, correctOptionId: null, staticExplanation: null, legalBasis: null,
               aiExplanation: null, xpEarned: 0, unlockedAchievements: [] };
    }

    const question = await this.db.questions.findWithExplanation(input.questionId);
    // Cache-first: si la explicación IA para esta (pregunta, opción) existe,
    // vuelve inline; si no, null y el cliente se suscribe al stream.
    const aiExplanation = await this.aiTutor.getCachedOrEnqueue(
      input.questionId,
      input.optionId,
    );

    return {
      answer,
      correctOptionId: question.correctOptionId,
      staticExplanation: question.explanation,
      legalBasis: question.legalBasis,
      aiExplanation,
      xpEarned: option.isCorrect ? 10 : 2,
      unlockedAchievements: [], // los resuelve el worker; llegan por notificación
    };
  }

  async submit(userId: string, attemptId: string) {
    const attempt = await this.findOwned(userId, attemptId);
    if (attempt.status !== 'IN_PROGRESS')
      throw new BadRequestException('El intento ya fue enviado');

    const scored = await this.db.attempts.score(attemptId); // calcula score + per_competencia en SQL
    await this.gamificationQueue.add('attempt-submitted', { userId, attemptId });
    return scored;
  }

  async findOwned(userId: string, attemptId: string) {
    const attempt = await this.db.attempts.findById(attemptId);
    if (!attempt) throw new NotFoundException('Intento no encontrado');
    if (attempt.userId !== userId) throw new ForbiddenException();
    return attempt;
  }

  private async assertActiveSubscription(userId: string) {
    const active = await this.db.subscriptions.hasActive(userId);
    if (!active) throw new ForbiddenException('Requiere suscripción activa');
  }
}
