import type { HttpContext } from '@adonisjs/core/http'
import { DateTime } from 'luxon'
import db from '@adonisjs/lucid/services/db'
import Proyecto from '#models/proyecto'
import BienServicio from '#models/bien_servicio'
import TechoOrganismo from '#models/techo_organismo'
import AuditLog from '#models/audit_log'

export default class ProyectosController {
  async index({ request, response }: HttpContext) {
    const user = request.user!
    const { organismo, estado, vigencia, linea, page = 1, limit = 20 } = request.qs()

    const query = Proyecto.query()
      .preload('organismo')
      .preload('radicador')
      .preload('vigencia')
      .orderBy('created_at', 'desc')

    // RBAC: radicadores solo ven sus proyectos — DE-GTIC-043
    if (user.rol === 'RADICADOR' && user.organismoId) {
      query.where('organismo_id', user.organismoId)
    }

    if (organismo) query.where('organismo_id', organismo)
    if (estado) query.where('estado', estado)
    if (vigencia) query.where('vigencia_id', vigencia)
    if (linea) {
      query.whereHas('lineas', (q) => q.where('lineas_piscc.id', linea))
    }

    const proyectos = await query.paginate(Number(page), Number(limit))
    return response.ok(proyectos)
  }

  async store({ request, response }: HttpContext) {
    const user = request.user!
    const body = request.only([
      'nombre', 'organismoId', 'vigenciaId', 'comunas',
      'lineasIds', 'bienesServicios', 'repLegalAprobacion',
    ])

    // Validar techo disponible
    const techo = await TechoOrganismo.query()
      .where('vigencia_id', body.vigenciaId)
      .where('organismo_id', body.organismoId)
      .first()

    if (!techo) {
      return response.badRequest({ message: 'No existe techo presupuestal asignado para este organismo y vigencia' })
    }

    const totalProyecto = (body.bienesServicios as any[]).reduce(
      (acc: number, b: any) => acc + (b.valorUnitario * b.cantidad),
      0
    )

    const proyecto = await Proyecto.create({
      nombre: body.nombre,
      organismoId: body.organismoId,
      vigenciaId: body.vigenciaId,
      radicadorId: user.id,
      estado: 'BORRADOR',
      fechaRegistro: DateTime.now(),
      comunas: JSON.stringify(body.comunas ?? []),
      valorSolicitado: totalProyecto,
      repLegalAprobacion: body.repLegalAprobacion ?? false,
    })

    // Líneas PISCC
    if (body.lineasIds?.length) {
      await proyecto.related('lineas').sync(body.lineasIds)
    }

    // Bienes y servicios
    if (body.bienesServicios?.length) {
      for (const bs of body.bienesServicios) {
        await BienServicio.create({
          proyectoId: proyecto.id,
          categoria: bs.categoria,
          necesidadGeneral: bs.necesidadGeneral,
          necesidadEspecifica: bs.necesidadEspecifica,
          valorUnitario: bs.valorUnitario,
          cantidad: bs.cantidad,
          total: bs.valorUnitario * bs.cantidad,
        })
      }
    }

    await proyecto.load('organismo')
    await proyecto.load('lineas')
    await proyecto.load('bienesServicios')

    return response.created(proyecto)
  }

  async show({ params, request, response }: HttpContext) {
    const user = request.user!
    const proyecto = await Proyecto.query()
      .where('id', params.id)
      .preload('organismo')
      .preload('radicador')
      .preload('vigencia')
      .preload('lineas')
      .preload('bienesServicios')
      .firstOrFail()

    if (user.rol === 'RADICADOR' && proyecto.organismoId !== user.organismoId) {
      return response.forbidden({ message: 'No tiene acceso a este proyecto' })
    }

    return response.ok(proyecto)
  }

  async update({ params, request, response }: HttpContext) {
    const proyecto = await Proyecto.findOrFail(params.id)

    if (['RADICADO', 'VIABLE_TECNICO', 'VIABLE_FINANCIERO', 'COMITE', 'CONTRATADO', 'ENTREGADO'].includes(proyecto.estado)) {
      return response.forbidden({ message: 'No se puede modificar un proyecto en este estado' })
    }

    const body = request.only(['nombre', 'comunas', 'lineasIds', 'bienesServicios', 'repLegalAprobacion'])
    const valorAnterior = proyecto.toJSON()

    await proyecto.merge({
      nombre: body.nombre ?? proyecto.nombre,
      comunas: body.comunas ? JSON.stringify(body.comunas) : proyecto.comunas,
      repLegalAprobacion: body.repLegalAprobacion ?? proyecto.repLegalAprobacion,
    }).save()

    if (body.lineasIds) {
      await proyecto.related('lineas').sync(body.lineasIds)
    }

    if (body.bienesServicios) {
      await BienServicio.query().where('proyecto_id', proyecto.id).delete()
      const total = body.bienesServicios.reduce((acc: number, b: any) => acc + b.valorUnitario * b.cantidad, 0)
      for (const bs of body.bienesServicios) {
        await BienServicio.create({ ...bs, proyectoId: proyecto.id, total: bs.valorUnitario * bs.cantidad })
      }
      await proyecto.merge({ valorSolicitado: total }).save()
    }

    // Registrar audit log detallado
    await AuditLog.create({
      usuarioId: request.user!.id,
      accion: 'UPDATE',
      entidad: 'proy_proyectos',
      entidadId: String(proyecto.id),
      valorAnterior: JSON.stringify(valorAnterior),
      valorNuevo: JSON.stringify(proyecto.toJSON()),
      ipOrigen: request.ip(),
      userAgent: request.header('user-agent') ?? '',
    })

    return response.ok(proyecto)
  }

  async radicar({ params, request, response }: HttpContext) {
    const user = request.user!
    const proyecto = await Proyecto.findOrFail(params.id)

    if (proyecto.estado !== 'BORRADOR') {
      return response.badRequest({ message: 'Solo se pueden radicar proyectos en estado BORRADOR' })
    }

    if (!proyecto.repLegalAprobacion) {
      return response.badRequest({ message: 'Se requiere aprobación del representante legal' })
    }

    // Generar número de radicado único
    const anio = new Date().getFullYear()
    const count = await Proyecto.query()
      .where('numero_radicado', 'like', `RAD-${anio}-%`)
      .count('* as total')
    const seq = String((count[0].$extras.total as number) + 1).padStart(4, '0')

    await proyecto.merge({
      estado: 'RADICADO',
      fechaRadicacion: DateTime.now(),
      numeroRadicado: `RAD-${anio}-${seq}`,
    }).save()

    await AuditLog.create({
      usuarioId: user.id,
      accion: 'RADICAR',
      entidad: 'proy_proyectos',
      entidadId: String(proyecto.id),
      valorAnterior: 'BORRADOR',
      valorNuevo: `RADICADO | ${proyecto.numeroRadicado}`,
      ipOrigen: request.ip(),
      userAgent: request.header('user-agent') ?? '',
    })

    return response.ok({ mensaje: 'Proyecto radicado exitosamente', numeroRadicado: proyecto.numeroRadicado })
  }

  async timeline({ params, response }: HttpContext) {
    const proyecto = await Proyecto.findOrFail(params.id)

    const tecnicas = await db.from('viab_viabilizaciones_tecnicas')
      .where('proyecto_id', params.id)
      .select('concepto', 'observaciones', 'fecha')
      .orderBy('fecha')

    const financieras = await db.from('viab_viabilizaciones_financieras')
      .where('proyecto_id', params.id)
      .select('concepto', 'observaciones', 'fecha')
      .orderBy('fecha')

    const comites = await db.from('viab_sesiones_comite')
      .where('proyecto_id', params.id)
      .select('monto_aprobado', 'fecha')
      .orderBy('fecha')

    const contrato = await db.from('cont_contratos')
      .where('proyecto_id', params.id)
      .first()

    const timeline = [
      { etapa: 'REGISTRO', fecha: proyecto.fechaRegistro, estado: 'completado' },
      { etapa: 'RADICADO', fecha: proyecto.fechaRadicacion, estado: proyecto.fechaRadicacion ? 'completado' : 'pendiente' },
      { etapa: 'VIABLE_TECNICO', datos: tecnicas, estado: tecnicas.length ? 'completado' : 'pendiente' },
      { etapa: 'VIABLE_FINANCIERO', datos: financieras, estado: financieras.length ? 'completado' : 'pendiente' },
      { etapa: 'COMITE', datos: comites, estado: comites.length ? 'completado' : 'pendiente' },
      { etapa: 'CONTRATADO', datos: contrato, estado: contrato ? 'completado' : 'pendiente' },
    ]

    return response.ok(timeline)
  }
}
