import { Injectable, Logger } from '@nestjs/common';
import Redis from 'ioredis';
import { PubSub } from 'graphql-subscriptions';
import { Db } from '../../common/db';

const CACHE_TTL_S = 60 * 60 * 24 * 30; // 30 días; invalidado al re-versionar la pregunta

/**
 * Tutor IA: genera la explicación de POR QUÉ la opción elegida es correcta o
 * incorrecta, citando el fundamento legal y un ejemplo práctico.
 *
 * Estrategia de costo/latencia:
 *  1. Redis  (hit ≈ ms)          → respuesta inline en answerQuestion
 *  2. PostgreSQL ai_explanations → rehidrata Redis
 *  3. LLM (Llama 3 FT en SageMaker/Bedrock) en streaming → subscription GraphQL
 */
@Injectable()
export class AiTutorService {
  private readonly logger = new Logger(AiTutorService.name);

  constructor(
    private readonly db: Db,
    private readonly redis: Redis,
    private readonly pubsub: PubSub,
    private readonly llm: LlmClient,
  ) {}

  async getCachedOrEnqueue(questionId: string, optionId: string) {
    const key = `ai_expl:${questionId}:${optionId}`;

    const cached = await this.redis.get(key);
    if (cached) return JSON.parse(cached);

    const stored = await this.db.aiExplanations.find(questionId, optionId, this.llm.model);
    if (stored) {
      await this.redis.set(key, JSON.stringify(stored), 'EX', CACHE_TTL_S);
      return stored;
    }

    // Miss total: generar en background y publicar por subscription.
    void this.generateAndStream(questionId, optionId).catch((err) =>
      this.logger.error(`Generación IA falló q=${questionId}`, err),
    );
    return null;
  }

  private async generateAndStream(questionId: string, optionId: string) {
    const ctx = await this.db.questions.findTutorContext(questionId, optionId);
    const topic = `aiExplanationStream:${questionId}:${optionId}`;

    // El prompt SIEMPRE incluye la base legal y el rationale editorial curados:
    // el modelo redacta y ejemplifica, no inventa normas.
    const prompt = buildTutorPrompt(ctx);

    let content = '';
    for await (const delta of this.llm.stream(prompt)) {
      content += delta;
      await this.pubsub.publish(topic, {
        aiExplanationStream: { delta, done: false, explanationId: null },
      });
    }

    const saved = await this.db.aiExplanations.insert({
      questionId,
      optionId,
      model: this.llm.model,
      content,
    });
    await this.redis.set(
      `ai_expl:${questionId}:${optionId}`,
      JSON.stringify(saved),
      'EX',
      CACHE_TTL_S,
    );
    await this.pubsub.publish(topic, {
      aiExplanationStream: { delta: '', done: true, explanationId: saved.id },
    });
  }
}

export interface TutorContext {
  questionBody: string;
  contextText: string | null;
  chosenOption: { label: string; body: string; isCorrect: boolean; rationale: string | null };
  correctOption: { label: string; body: string };
  editorialExplanation: string;
  legalBasis: Array<{ norma: string; articulo: string; tema?: string }>;
}

export function buildTutorPrompt(ctx: TutorContext): string {
  return [
    'Eres un tutor experto en concursos de mérito del Estado colombiano (CNSC/SIMO).',
    'Explica al estudiante, en español claro y en máximo 180 palabras:',
    ctx.chosenOption.isCorrect
      ? '1) Por qué su respuesta es CORRECTA, citando la norma exacta.'
      : `1) Por qué la opción "${ctx.chosenOption.label}" que eligió es INCORRECTA y por qué la correcta es "${ctx.correctOption.label}", citando la norma exacta.`,
    '2) Un ejemplo práctico breve y memorable.',
    'Usa ÚNICAMENTE el fundamento legal provisto. No inventes normas ni artículos.',
    '',
    `PREGUNTA: ${ctx.questionBody}`,
    ctx.contextText ? `CONTEXTO: ${ctx.contextText}` : '',
    `OPCIÓN ELEGIDA (${ctx.chosenOption.label}): ${ctx.chosenOption.body}`,
    `RATIONALE EDITORIAL: ${ctx.chosenOption.rationale ?? 'N/A'}`,
    `EXPLICACIÓN EDITORIAL: ${ctx.editorialExplanation}`,
    `BASE LEGAL: ${JSON.stringify(ctx.legalBasis)}`,
  ]
    .filter(Boolean)
    .join('\n');
}

/** Abstracción del proveedor LLM (SageMaker endpoint dedicado o Bedrock). */
export interface LlmClient {
  readonly model: string;
  stream(prompt: string): AsyncIterable<string>;
}
