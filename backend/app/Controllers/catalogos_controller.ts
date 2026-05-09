import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'
import LineaPiscc from '#models/linea_piscc'
import Organismo from '#models/organismo'
import VigenciaFiscal from '#models/vigencia_fiscal'

const COMUNAS = Array.from({ length: 16 }, (_, i) => ({
  id: i + 1,
  nombre: `Comuna ${i + 1}`,
}))

export default class CatalogosController {
  async lineasPiscc({ response }: HttpContext) {
    const lineas = await LineaPiscc.query().orderBy('numero')
    return response.ok(lineas)
  }

  async indicadores({ request, response }: HttpContext) {
    const { proyectoInversion, lineaId } = request.qs()

    const query = db.from('indicadores').select('*')

    if (proyectoInversion) {
      query.where('proyecto_inversion', proyectoInversion)
    }
    if (lineaId) {
      query.where('linea_id', lineaId)
    }

    const indicadores = await query.orderBy('codigo')
    return response.ok(indicadores)
  }

  async comunas({ response }: HttpContext) {
    return response.ok(COMUNAS)
  }

  async organismos({ response }: HttpContext) {
    const organismos = await Organismo.query().where('activo', true).orderBy('nombre')
    return response.ok(organismos)
  }

  async vigencias({ response }: HttpContext) {
    const vigencias = await VigenciaFiscal.query().orderBy('anio', 'desc')
    return response.ok(vigencias)
  }
}
