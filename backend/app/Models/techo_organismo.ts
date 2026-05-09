import { DateTime } from 'luxon'
import { BaseModel, column, belongsTo } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import VigenciaFiscal from '#models/vigencia_fiscal'
import Organismo from '#models/organismo'

export default class TechoOrganismo extends BaseModel {
  static table = 'pres_techos_organismo'

  @column({ isPrimary: true })
  declare id: number

  @column()
  declare vigenciaId: number

  @column()
  declare organismoId: number

  @column()
  declare montoAsignado: number

  @column()
  declare actaSetupUrl: string | null

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @belongsTo(() => VigenciaFiscal)
  declare vigencia: BelongsTo<typeof VigenciaFiscal>

  @belongsTo(() => Organismo)
  declare organismo: BelongsTo<typeof Organismo>
}
