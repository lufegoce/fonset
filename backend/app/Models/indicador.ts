import { BaseModel, column, belongsTo } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import LineaPiscc from '#models/linea_piscc'

export default class Indicador extends BaseModel {
  static table = 'indicadores'

  @column({ isPrimary: true })
  declare id: number

  @column()
  declare codigo: string

  @column()
  declare descripcion: string

  @column()
  declare proyectoInversion: string

  @column()
  declare meta: string

  @column()
  declare lineaId: number

  @belongsTo(() => LineaPiscc)
  declare linea: BelongsTo<typeof LineaPiscc>
}
