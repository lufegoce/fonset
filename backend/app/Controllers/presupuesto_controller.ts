import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'
import TechoOrganismo from '#models/techo_organismo'
import VigenciaFiscal from '#models/vigencia_fiscal'
import ImportacionSap from '#models/importacion_sap'
import AuditLog from '#models/audit_log'

export default class PresupuestoController {
  async dashboard({ request, response }: HttpContext) {
    const { vigenciaId } = request.qs()

    const vigencia = vigenciaId
      ? await VigenciaFiscal.findOrFail(vigenciaId)
      : await VigenciaFiscal.query().where('activo', true).firstOrFail()

    const techos = await db.from('pres_techos_organismo as t')
      .join('organismos as o', 'o.id', 't.organismo_id')
      .where('t.vigencia_id', vigencia.id)
      .select(
        'o.id as organismo_id',
        'o.nombre as organismo',
        't.monto_asignado',
        db.raw(`COALESCE(SUM(p.valor_solicitado) FILTER (WHERE p.estado != 'BORRADOR'), 0) as total_radicado`),
        db.raw(`COALESCE(SUM(p.valor_viabilizado) FILTER (WHERE p.valor_viabilizado IS NOT NULL), 0) as total_viabilizado`),
        db.raw(`COALESCE(SUM(p.valor_contratado) FILTER (WHERE p.valor_contratado IS NOT NULL), 0) as total_contratado`),
      )
      .leftJoin('proy_proyectos as p', (q) => {
        q.on('p.organismo_id', 't.organismo_id').andOn('p.vigencia_id', 't.vigencia_id')
      })
      .groupBy('o.id', 'o.nombre', 't.monto_asignado')
      .orderBy('o.nombre')

    const totales = {
      techoTotal: Number(vigencia.presupuestoTotal24176),
      totalRadicado: techos.reduce((a, t) => a + Number(t.total_radicado), 0),
      totalViabilizado: techos.reduce((a, t) => a + Number(t.total_viabilizado), 0),
      totalContratado: techos.reduce((a, t) => a + Number(t.total_contratado), 0),
    }

    const distribución = techos.map((t) => ({
      organismoId: t.organismo_id,
      organismo: t.organismo,
      montoAsignado: Number(t.monto_asignado),
      totalRadicado: Number(t.total_radicado),
      totalViabilizado: Number(t.total_viabilizado),
      totalContratado: Number(t.total_contratado),
      saldoDisponible: Number(t.monto_asignado) - Number(t.total_radicado),
      pctEjecucion: Number(t.monto_asignado)
        ? Math.round((Number(t.total_radicado) / Number(t.monto_asignado)) * 100)
        : 0,
    }))

    return response.ok({ vigencia, totales, distribución })
  }

  async importarSap({ request, response }: HttpContext) {
    const user = request.user!
    const { vigenciaId } = request.body()

    if (!vigenciaId) {
      return response.badRequest({ message: 'vigenciaId es requerido' })
    }

    const importacion = await ImportacionSap.create({
      usuarioId: user.id,
      vigenciaId: vigenciaId,
      archivo: `sap_import_${Date.now()}.xlsx`,
      registros: 0,
      estado: 'PENDIENTE',
    })

    // En producción aquí se procesaría el archivo con SheetJS
    await importacion.merge({ estado: 'COMPLETADO', registros: 0 }).save()

    await AuditLog.create({
      usuarioId: user.id,
      accion: 'IMPORTAR_SAP',
      entidad: 'pres_importaciones_sap',
      entidadId: String(importacion.id),
      valorAnterior: null,
      valorNuevo: JSON.stringify({ vigenciaId }),
      ipOrigen: request.ip(),
      userAgent: request.header('user-agent') ?? '',
    })

    return response.created(importacion)
  }

  async importaciones({ request, response }: HttpContext) {
    const { page = 1, limit = 20 } = request.qs()
    const importaciones = await ImportacionSap.query()
      .preload('usuario')
      .preload('vigencia')
      .orderBy('fecha', 'desc')
      .paginate(Number(page), Number(limit))

    return response.ok(importaciones)
  }

  async setup({ request, response }: HttpContext) {
    const user = request.user!
    const { vigenciaId, techos } = request.body()

    const vigencia = await VigenciaFiscal.findOrFail(vigenciaId)
    const sumaTotal = (techos as any[]).reduce((acc: number, t: any) => acc + Number(t.montoAsignado), 0)

    if (sumaTotal > vigencia.presupuestoTotal24176) {
      return response.badRequest({
        message: 'La suma de techos supera el presupuesto total de la vigencia',
        sumaTotal,
        presupuestoTotal: vigencia.presupuestoTotal24176,
        exceso: sumaTotal - vigencia.presupuestoTotal24176,
      })
    }

    for (const techo of techos as any[]) {
      await TechoOrganismo.updateOrCreate(
        { vigenciaId, organismoId: techo.organismoId },
        { montoAsignado: techo.montoAsignado, actaSetupUrl: techo.actaSetupUrl ?? null }
      )
    }

    await AuditLog.create({
      usuarioId: user.id,
      accion: 'SETUP_TECHOS',
      entidad: 'pres_techos_organismo',
      entidadId: String(vigenciaId),
      valorAnterior: null,
      valorNuevo: JSON.stringify({ vigenciaId, sumaTotal }),
      ipOrigen: request.ip(),
      userAgent: request.header('user-agent') ?? '',
    })

    return response.ok({ mensaje: 'Distribución de techos actualizada', sumaTotal })
  }
}
