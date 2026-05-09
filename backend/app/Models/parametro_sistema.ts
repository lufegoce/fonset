import { DateTime } from 'luxon'
import { BaseModel, column, belongsTo } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import User from '#models/user'

export default class ParametroSistema extends BaseModel {
  static table = 'adm_parametros_sistema'

  @column({ isPrimary: true })
  declare id: number

  @column()
  declare nombre: string

  @column()
  declare categoria: string

  @column()
  declare valor: string

  @column()
  declare unidad: string | null

  @column()
  declare actualizadoPor: number | null

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare actualizadoEn: DateTime

  @belongsTo(() => User, { foreignKey: 'actualizadoPor' })
  declare actualizador: BelongsTo<typeof User>
}
