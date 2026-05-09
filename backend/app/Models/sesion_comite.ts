import { DateTime } from 'luxon'
import { BaseModel, column, belongsTo } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import Proyecto from '#models/proyecto'
import User from '#models/user'

export default class SesionComite extends BaseModel {
  static table = 'viab_sesiones_comite'

  @column({ isPrimary: true })
  declare id: number

  @column()
  declare proyectoId: number

  @column()
  declare montoAprobado: number

  @column()
  declare actaUrl: string | null

  @column()
  declare aprobadoPor: number

  @column.dateTime({ autoCreate: true })
  declare fecha: DateTime

  @belongsTo(() => Proyecto)
  declare proyecto: BelongsTo<typeof Proyecto>

  @belongsTo(() => User, { foreignKey: 'aprobadoPor' })
  declare aprobador: BelongsTo<typeof User>
}
