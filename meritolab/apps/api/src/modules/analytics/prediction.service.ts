import { Injectable } from '@nestjs/common';
import { Db } from '../../common/db';

const STALE_AFTER_MS = 1000 * 60 * 60 * 24; // re-predecir a lo sumo 1 vez/día

/**
 * Puente hacia el servicio ML (services/ml, FastAPI + scikit-learn).
 * Las features las calcula un job nocturno (tabla user_features); este servicio
 * solo orquesta: ¿hay predicción fresca? → devolverla; si no → pedir inferencia.
 */
@Injectable()
export class PredictionService {
  constructor(private readonly db: Db) {}

  async latestOrCompute(userId: string, convocatoriaId: string) {
    const latest = await this.db.kysely
      .selectFrom('predictions')
      .selectAll()
      .where('user_id', '=', userId)
      .where('convocatoria_id', '=', convocatoriaId)
      .orderBy('created_at', 'desc')
      .executeTakeFirst();

    if (latest && Date.now() - new Date(latest.created_at).getTime() < STALE_AFTER_MS) {
      return latest;
    }

    const features = await this.db.kysely
      .selectFrom('user_features')
      .select('features')
      .where('user_id', '=', userId)
      .where('convocatoria_id', '=', convocatoriaId)
      .executeTakeFirst();

    // Sin features aún (usuario nuevo): no hay predicción, la UI muestra
    // "responde N preguntas más para desbloquear tu predicción".
    if (!features) return latest ?? null;

    const res = await fetch(`${process.env.ML_SERVICE_URL}/predict`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${process.env.ML_SERVICE_TOKEN}`,
      },
      body: JSON.stringify({ features: features.features }),
    });
    if (!res.ok) return latest ?? null; // degradación elegante: última conocida

    const pred = await res.json();
    return this.db.kysely
      .insertInto('predictions')
      .values({
        user_id: userId,
        convocatoria_id: convocatoriaId,
        pass_probability: pred.pass_probability,
        confidence: pred.confidence,
        weak_areas: JSON.stringify(pred.weak_areas),
        recommendations: JSON.stringify(pred.recommendations),
        model_version: pred.model_version,
      })
      .returningAll()
      .executeTakeFirstOrThrow();
  }
}
