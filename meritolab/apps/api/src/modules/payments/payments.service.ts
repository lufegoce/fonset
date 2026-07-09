import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import Stripe from 'stripe';
import { createHmac } from 'crypto';
import { Db } from '../../common/db';

type Provider = 'STRIPE' | 'MERCADO_PAGO';

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);
  private readonly stripe = new Stripe(process.env.STRIPE_SECRET_KEY ?? '');

  constructor(private readonly db: Db) {}

  verifyStripeSignature(rawBody: Buffer, signature: string): Stripe.Event {
    try {
      return this.stripe.webhooks.constructEvent(
        rawBody,
        signature,
        process.env.STRIPE_WEBHOOK_SECRET ?? '',
      );
    } catch {
      throw new UnauthorizedException('Firma Stripe inválida');
    }
  }

  verifyMercadoPagoSignature(rawBody: Buffer, xSignature: string, requestId: string) {
    // Formato x-signature: "ts=...,v1=<hmac>". HMAC-SHA256 sobre el manifest
    // "id:{data.id};request-id:{x-request-id};ts:{ts};" con el secret del webhook.
    const parts = Object.fromEntries(
      xSignature.split(',').map((p) => p.trim().split('=') as [string, string]),
    );
    const body = JSON.parse(rawBody.toString('utf8'));
    const manifest = `id:${body?.data?.id};request-id:${requestId};ts:${parts.ts};`;
    const expected = createHmac('sha256', process.env.MP_WEBHOOK_SECRET ?? '')
      .update(manifest)
      .digest('hex');
    if (expected !== parts.v1) throw new UnauthorizedException('Firma Mercado Pago inválida');
    return { id: String(body?.data?.id ?? body.id), type: String(body.type ?? body.action), ...body };
  }

  /**
   * Ingesta idempotente: INSERT ... ON CONFLICT DO NOTHING sobre
   * webhook_events(provider, provider_event_id). Si el evento ya existía,
   * respondemos 200 sin re-procesar. El procesamiento real (activar/renovar/
   * suspender suscripción, emails) se despacha a la cola.
   */
  async ingest(provider: Provider, eventId: string, eventType: string, payload: unknown) {
    const inserted = await this.db.kysely
      .insertInto('webhook_events')
      .values({
        provider,
        provider_event_id: eventId,
        event_type: eventType,
        payload: JSON.stringify(payload),
      })
      .onConflict((oc) => oc.columns(['provider', 'provider_event_id']).doNothing())
      .returning('id')
      .executeTakeFirst();

    if (!inserted) {
      this.logger.log(`Webhook duplicado ignorado: ${provider}/${eventId}`);
      return;
    }
    // TODO(worker): queue.add('process-webhook', { webhookEventId: inserted.id })
  }
}
