import type { HttpContext } from '@adonisjs/core/http'
import Proyecto from '#models/proyecto'
import ViabilizacionTecnica from '#models/viabilizacion_tecnica'
import ViabilizacionFinanciera from '#models/viabilizacion_financiera'
import SesionComite from '#models/sesion_comite'
import TechoOrganismo from '#models/techo_organismo'
import AuditLog from '#models/audit_log'

export default class ViabilizacionController {
  async tecnica({ params, request, response }: HttpContext) {
    const user = request.user!

    if (user.rol !== 'VIABILIZADOR_TECNICO' && user.rol !== 'ADMIN') {
      return response.forbidden({ message: 'Solo el Viabilizador Técnico puede registrar este concepto' })
    }

    const proyecto = await Proyecto.findOrFail(params.proyectoId)

    if (proyecto.estado !== 'RADICADO') {
      return response.badRequest({ message: 'El proyecto debe estar en estado RADICADO para viabilización técnica' })
    }

    const { concepto, observaciones } = request.body()

    if (!concepto || !['VIABLE', 'NO_VIABLE'].includes(concepto)) {
      return response.badRequest({ message: 'Concepto debe ser VIABLE o NO_VIABLE' })
    }

    if (concepto === 'NO_VIABLE' && !observaciones?.trim()) {
      return response.badRequest({ message: 'Las observaciones son obligatorias cuando el concepto es NO_VIABLE' })
    }

    await ViabilizacionTecnica.create({
      proyectoId: proyecto.id,
      revisadoPor: user.id,
      concepto,
      observaciones: observaciones ?? null,
    })

    const nuevoEstado = concepto === 'VIABLE' ? 'VIABLE_TECNICO' : 'DEVUELTO'
    await proyecto.merge({ estado: nuevoEstado }).save()

    // Si se devuelve, el saldo retorna al techo
    if (concepto === 'NO_VIABLE') {
      await this.liberarTecho(proyecto)
    }

    await AuditLog.create({
      usuarioId: user.id,
      accion: 'VIABILIZACION_TECNICA',
      entidad: 'proy_proyectos',
      entidadId: String(proyecto.id),
      valorAnterior: 'RADICADO',
      valorNuevo: nuevoEstado,
      ipOrigen: request.ip(),
      userAgent: request.header('user-agent') ?? '',
    })

    return response.ok({ mensaje: `Concepto técnico registrado: ${concepto}`, estado: nuevoEstado })
  }

  async financiera({ params, request, response }: HttpContext) {
    const user = request.user!

    if (user.rol !== 'VIABILIZADOR_FINANCIERO' && user.rol !== 'ADMIN') {
      return response.forbidden({ message: 'Solo el Viabilizador Financiero puede registrar este concepto' })
    }

    const proyecto = await Proyecto.findOrFail(params.proyectoId)

    if (proyecto.estado !== 'VIABLE_TECNICO') {
      return response.badRequest({ message: 'El proyecto debe tener concepto técnico favorable primero' })
    }

    const { concepto, observaciones, valorViabilizado } = request.body()

    if (!concepto || !['VIABLE', 'NO_VIABLE'].includes(concepto)) {
      return response.badRequest({ message: 'Concepto debe ser VIABLE o NO_VIABLE' })
    }

    if (concepto === 'NO_VIABLE' && !observaciones?.trim()) {
      return response.badRequest({ message: 'Las observaciones son obligatorias cuando el concepto es NO_VIABLE' })
    }

    await ViabilizacionFinanciera.create({
      proyectoId: proyecto.id,
      revisadoPor: user.id,
      concepto,
      observaciones: observaciones ?? null,
    })

    const nuevoEstado = concepto === 'VIABLE' ? 'VIABLE_FINANCIERO' : 'DEVUELTO'
    await proyecto.merge({
      estado: nuevoEstado,
      valorViabilizado: concepto === 'VIABLE' ? (valorViabilizado ?? proyecto.valorSolicitado) : null,
    }).save()

    if (concepto === 'NO_VIABLE') {
      await this.liberarTecho(proyecto)
    }

    await AuditLog.create({
      usuarioId: user.id,
      accion: 'VIABILIZACION_FINANCIERA',
      entidad: 'proy_proyectos',
      entidadId: String(proyecto.id),
      valorAnterior: 'VIABLE_TECNICO',
      valorNuevo: nuevoEstado,
      ipOrigen: request.ip(),
      userAgent: request.header('user-agent') ?? '',
    })

    return response.ok({ mensaje: `Concepto financiero registrado: ${concepto}`, estado: nuevoEstado })
  }

  async comite({ params, request, response }: HttpContext) {
    const user = request.user!

    if (!['ADMIN', 'DIRECTIVO'].includes(user.rol)) {
      return response.forbidden({ message: 'Solo ADMIN o DIRECTIVO pueden registrar sesiones de comité' })
    }

    const proyecto = await Proyecto.findOrFail(params.proyectoId)

    if (proyecto.estado !== 'VIABLE_FINANCIERO') {
      return response.badRequest({ message: 'El proyecto debe estar en estado VIABLE_FINANCIERO' })
    }

    const { montoAprobado, actaUrl } = request.body()

    if (!montoAprobado || montoAprobado > (proyecto.valorViabilizado ?? 0)) {
      return response.badRequest({ message: 'El monto aprobado no puede superar el valor viabilizado' })
    }

    await SesionComite.create({
      proyectoId: proyecto.id,
      montoAprobado,
      actaUrl: actaUrl ?? null,
      aprobadoPor: user.id,
    })

    await proyecto.merge({ estado: 'COMITE' }).save()

    return response.ok({ mensaje: 'Sesión de comité registrada', montoAprobado })
  }

  async devolver({ params, request, response }: HttpContext) {
    const user = request.user!

    if (!['ADMIN', 'VIABILIZADOR_TECNICO', 'VIABILIZADOR_FINANCIERO'].includes(user.rol)) {
      return response.forbidden({ message: 'No tiene permisos para devolver proyectos' })
    }

    const proyecto = await Proyecto.findOrFail(params.proyectoId)
    const { observaciones } = request.body()
    const estadoAnterior = proyecto.estado

    await proyecto.merge({ estado: 'DEVUELTO' }).save()
    await this.liberarTecho(proyecto)

    await AuditLog.create({
      usuarioId: user.id,
      accion: 'DEVOLVER',
      entidad: 'proy_proyectos',
      entidadId: String(proyecto.id),
      valorAnterior: estadoAnterior,
      valorNuevo: `DEVUELTO | ${observaciones ?? ''}`,
      ipOrigen: request.ip(),
      userAgent: request.header('user-agent') ?? '',
    })

    return response.ok({ mensaje: 'Proyecto devuelto' })
  }

  private async liberarTecho(proyecto: Proyecto) {
    // El techo no cambia en BD; el saldo disponible se calcula dinámicamente en el dashboard
  }
}
