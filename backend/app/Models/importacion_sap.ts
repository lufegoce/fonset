import { DateTime } from 'luxon'
import { BaseModel, column, belongsTo } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import User from '#models/user'
import VigenciaFiscal from '#models/vigencia_fiscal'

export default class ImportacionSap extends BaseModel {
  static table = 'pres_importaciones_sap'

  @column({ isPrimary: true })
  declare id: number

  @column()
  declare usuarioId: number

  @column()
  declare vigenciaId: number

  @column()
  declare archivo: string

  @column()
  declare registros: number

  @column()
  declare estado: 'PENDIENTE' | 'PROCESANDO' | 'COMPLETADO' | 'ERROR'

  @column.dateTime({ autoCreate: true })
  declare fecha: DateTime

  @belongsTo(() => User)
  declare usuario: BelongsTo<typeof User>

  @belongsTo(() => VigenciaFiscal)
  declare vigencia: BelongsTo<typeof VigenciaFiscal>
}
