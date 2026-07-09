import {
  BadRequestException,
  Controller,
  Headers,
  HttpCode,
  Post,
  RawBodyRequest,
  Req,
} from '@nestjs/common';
import type { Request } from 'express';
import { PaymentsService } from './payments.service';

/**
 * Webhooks de pasarelas — REST puro (las pasarelas no hablan GraphQL).
 *
 * Reglas:
 *  - Verificación de firma SIEMPRE antes de parsear el evento.
 *  - Idempotencia vía tabla webhook_events (provider, provider_event_id) UNIQUE:
 *    un evento re-entregado responde 200 sin re-procesar.
 *  - Responder 2xx rápido; el trabajo pesado (emails, activación) va a BullMQ.
 */
@Controller('webhooks')
export class PaymentsController {
  constructor(private readonly payments: PaymentsService) {}

  @Post('stripe')
  @HttpCode(200)
  async stripe(
    @Req() req: RawBodyRequest<Request>,
    @Headers('stripe-signature') signature: string,
  ) {
    if (!signature || !req.rawBody) throw new BadRequestException('Firma ausente');
    const event = this.payments.verifyStripeSignature(req.rawBody, signature);
    await this.payments.ingest('STRIPE', event.id, event.type, event);
    return { received: true };
  }

  @Post('mercadopago')
  @HttpCode(200)
  async mercadoPago(
    @Req() req: RawBodyRequest<Request>,
    @Headers('x-signature') signature: string,
    @Headers('x-request-id') requestId: string,
  ) {
    if (!signature || !req.rawBody) throw new BadRequestException('Firma ausente');
    const event = this.payments.verifyMercadoPagoSignature(req.rawBody, signature, requestId);
    await this.payments.ingest('MERCADO_PAGO', event.id, event.type, event);
    return { received: true };
  }
}
