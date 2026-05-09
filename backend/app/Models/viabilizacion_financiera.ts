import { DateTime } from 'luxon'
import { BaseModel, column, belongsTo } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import Proyecto from '#models/proyecto'
import User from '#models/user'

export default class ViabilizacionFinanciera extends BaseModel {
  static table = 'viab_viabilizaciones_financieras'

  @column({ isPrimary: true })
  declare id: number

  @column()
  declare proyectoId: number

  @column()
  declare revisadoPor: number

  @column()
  declare concepto: 'VIABLE' | 'NO_VIABLE'

  @column()
  declare observaciones: string | null

  @column.dateTime({ autoCreate: true })
  declare fecha: DateTime

  @belongsTo(() => Proyecto)
  declare proyecto: BelongsTo<typeof Proyecto>

  @belongsTo(() => User, { foreignKey: 'revisadoPor' })
  declare revisor: BelongsTo<typeof User>
}
