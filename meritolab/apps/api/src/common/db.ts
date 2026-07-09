import { Injectable } from '@nestjs/common';
import { Kysely, PostgresDialect } from 'kysely';
import { Pool } from 'pg';

/**
 * Acceso a datos con Kysely (SQL tipado, sin ORM pesado — las consultas
 * calientes del motor de intentos y scoring se escriben a mano).
 *
 * Cada repositorio es una fachada fina sobre el mismo Kysely<Database>;
 * los tipos de tabla se generan desde las migraciones con kysely-codegen.
 */
@Injectable()
export class Db {
  readonly kysely: Kysely<any>;

  constructor() {
    this.kysely = new Kysely({
      dialect: new PostgresDialect({
        pool: new Pool({
          connectionString: process.env.DATABASE_URL,
          max: Number(process.env.PG_POOL_MAX ?? 10),
        }),
      }),
    });
  }

  // Repositorios (implementación en ./repositories/*, aquí la superficie usada
  // por los servicios — ver attempts.service.ts y ai-tutor.service.ts):
  exams: {
    findPublished(id: string): Promise<any | null>;
  };
  attempts: {
    create(data: any): Promise<any>;
    findById(id: string): Promise<any | null>;
    expire(id: string): Promise<void>;
    /** Calcula score_raw, score_pct y per_competencia en una sola consulta SQL. */
    score(id: string): Promise<any>;
  };
  questions: {
    findOption(questionId: string, optionId: string): Promise<any | null>;
    findWithExplanation(id: string): Promise<any>;
    findTutorContext(questionId: string, optionId: string): Promise<any>;
  };
  answers: {
    upsert(data: any): Promise<any>;
  };
  subscriptions: {
    hasActive(userId: string): Promise<boolean>;
  };
  aiExplanations: {
    find(questionId: string, optionId: string, model: string): Promise<any | null>;
    insert(data: any): Promise<any>;
  };
}
