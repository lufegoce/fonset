import { BaseModel, column, belongsTo } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import Proyecto from '#models/proyecto'

export default class BienServicio extends BaseModel {
  static table = 'proy_bienes_servicios'

  @column({ isPrimary: true })
  declare id: number

  @column()
  declare proyectoId: number

  @column()
  declare categoria: string

  @column()
  declare necesidadGeneral: string

  @column()
  declare necesidadEspecifica: string

  @column()
  declare valorUnitario: number

  @column()
  declare cantidad: number

  @column()
  declare total: number

  @column()
  declare fichaTecnicaUrl: string | null

  @belongsTo(() => Proyecto)
  declare proyecto: BelongsTo<typeof Proyecto>
}
