import { DateTime } from 'luxon'
import { BaseModel, column, belongsTo, hasMany } from '@adonisjs/lucid/orm'
import type { BelongsTo, HasMany } from '@adonisjs/lucid/types/relations'
import Proyecto from '#models/proyecto'
import ActaEntrega from '#models/acta_entrega'

export default class Contrato extends BaseModel {
  static table = 'cont_contratos'

  @column({ isPrimary: true })
  declare id: number

  @column()
  declare proyectoId: number

  @column()
  declare numeroSecop: string

  @column()
  declare linkSecop: string | null

  @column()
  declare valorContratado: number

  @column.dateTime()
  declare fechaContrato: DateTime

  @belongsTo(() => Proyecto)
  declare proyecto: BelongsTo<typeof Proyecto>

  @hasMany(() => ActaEntrega)
  declare actasEntrega: HasMany<typeof ActaEntrega>
}
