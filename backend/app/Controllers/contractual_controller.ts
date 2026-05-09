import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'
import Proyecto from '#models/proyecto'
import Contrato from '#models/contrato'
import ActaEntrega from '#models/acta_entrega'
import AuditLog from '#models/audit_log'
import { DateTime } from 'luxon'

export default class ContractualController {
  async show({ params, response }: HttpContext) {
    const proyecto = await Proyecto.query()
      .where('id', params.proyectoId)
      .preload('organismo')
      .preload('bienesServicios')
      .firstOrFail()

    const contrato = await Contrato.query()
      .where('proyecto_id', params.proyectoId)
      .preload('actasEntrega', (q) => q.preload('supervisor'))
      .first()

    // Calcular ejecución por ítem
    const itemsEntrega = contrato
      ? await db.from('cont_items_entrega as ie')
          .join('cont_actas_entrega as ae', 'ae.id', 'ie.acta_id')
          .where('ae.contrato_id', contrato.id)
          .select('ie.bien_servicio_id', db.raw('SUM(ie.cantidad_entregada) as entregado'))
          .groupBy('ie.bien_servicio_id')
      : []

    const bienesConEjecucion = proyecto.bienesServicios.map((bs) => {
      const entregado = itemsEntrega.find((ie) => ie.bien_servicio_id === bs.id)
      const cantEntregada = Number(entregado?.entregado ?? 0)
      return {
        ...bs.toJSON(),
        cantidadEntregada: cantEntregada,
        pctEjecucion: bs.cantidad > 0 ? Math.round((cantEntregada / bs.cantidad) * 100) : 0,
        estadoItem: cantEntregada === 0 ? 'PENDIENTE' : cantEntregada < bs.cantidad ? 'PARCIAL' : 'ENTREGADO',
      }
    })

    return response.ok({ proyecto, contrato, bienesConEjecucion })
  }

  async vincularSecop({ params, request, response }: HttpContext) {
    const user = request.user!
    const proyecto = await Proyecto.findOrFail(params.proyectoId)

    if (!['COMITE'].includes(proyecto.estado)) {
      return response.badRequest({ message: 'El proyecto debe estar en estado COMITE para vincular contrato' })
    }

    const { numeroSecop, linkSecop, valorContratado, fechaContrato } = request.body()

    if (valorContratado > (proyecto.valorViabilizado ?? 0)) {
      return response.badRequest({
        message: 'El valor contratado no puede superar el valor viabilizado',
        valorViabilizado: proyecto.valorViabilizado,
      })
    }

    const contrato = await Contrato.create({
      proyectoId: proyecto.id,
      numeroSecop,
      linkSecop: linkSecop ?? null,
      valorContratado,
      fechaContrato: DateTime.fromISO(fechaContrato),
    })

    await proyecto.merge({ estado: 'CONTRATADO', valorContratado }).save()

    await AuditLog.create({
      usuarioId: user.id,
      accion: 'VINCULAR_SECOP',
      entidad: 'cont_contratos',
      entidadId: String(contrato.id),
      valorAnterior: null,
      valorNuevo: JSON.stringify({ numeroSecop, valorContratado }),
      ipOrigen: request.ip(),
      userAgent: request.header('user-agent') ?? '',
    })

    return response.created(contrato)
  }

  async actaEntrega({ params, request, response }: HttpContext) {
    const user = request.user!
    const { items, archivoPdfUrl } = request.body()

    const contrato = await Contrato.query()
      .where('proyecto_id', params.proyectoId)
      .firstOrFail()

    const acta = await ActaEntrega.create({
      contratoId: contrato.id,
      archivoPdfUrl,
      supervisorId: user.id,
    })

    // Registrar ítems entregados
    if (items?.length) {
      for (const item of items) {
        await db.table('cont_items_entrega').insert({
          acta_id: acta.id,
          bien_servicio_id: item.bienServicioId,
          cantidad_entregada: item.cantidadEntregada,
        })
      }
    }

    // Verificar si todos los ítems fueron entregados
    const proyecto = await Proyecto.query()
      .where('id', params.proyectoId)
      .preload('bienesServicios')
      .firstOrFail()

    const totalEntregado = await db.from('cont_items_entrega as ie')
      .join('cont_actas_entrega as ae', 'ae.id', 'ie.acta_id')
      .where('ae.contrato_id', contrato.id)
      .select('ie.bien_servicio_id', db.raw('SUM(ie.cantidad_entregada) as total'))
      .groupBy('ie.bien_servicio_id')

    const todoEntregado = proyecto.bienesServicios.every((bs) => {
      const entregado = totalEntregado.find((te) => te.bien_servicio_id === bs.id)
      return Number(entregado?.total ?? 0) >= bs.cantidad
    })

    if (todoEntregado) {
      await proyecto.merge({ estado: 'ENTREGADO' }).save()
    }

    await AuditLog.create({
      usuarioId: user.id,
      accion: 'ACTA_ENTREGA',
      entidad: 'cont_actas_entrega',
      entidadId: String(acta.id),
      valorAnterior: null,
      valorNuevo: JSON.stringify({ contratoId: contrato.id, items: items?.length }),
      ipOrigen: request.ip(),
      userAgent: request.header('user-agent') ?? '',
    })

    return response.created({ acta, estadoProyecto: todoEntregado ? 'ENTREGADO' : proyecto.estado })
  }
}
