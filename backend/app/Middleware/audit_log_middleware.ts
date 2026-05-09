import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'
import AuditLog from '#models/audit_log'

const WRITE_METHODS = ['POST', 'PUT', 'PATCH', 'DELETE']

export default class AuditLogMiddleware {
  async handle({ request }: HttpContext, next: NextFn) {
    const bodyBefore = { ...request.body() }
    await next()

    if (!WRITE_METHODS.includes(request.method())) return

    const user = request.user
    if (!user) return

    const url = request.url()
    const entityMatch = url.match(/\/api\/v1\/([^/]+)/)
    const entity = entityMatch?.[1] ?? 'unknown'

    await AuditLog.create({
      usuarioId: user.id,
      accion: request.method(),
      entidad: entity,
      entidadId: request.param('id') ?? null,
      valorAnterior: null,
      valorNuevo: JSON.stringify(bodyBefore),
      ipOrigen: request.ip(),
      userAgent: request.header('user-agent') ?? '',
    })
  }
}
