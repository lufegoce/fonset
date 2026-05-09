import { DateTime } from 'luxon'
import { BaseModel, column } from '@adonisjs/lucid/orm'

export default class VigenciaFiscal extends BaseModel {
  static table = 'vigencias_fiscales'

  @column({ isPrimary: true })
  declare id: number

  @column()
  declare anio: number

  @column()
  declare presupuestoTotal24176: number

  @column()
  declare activo: boolean

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime
}
