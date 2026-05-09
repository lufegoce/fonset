import { DateTime } from 'luxon'
import { BaseModel, column, belongsTo } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import Contrato from '#models/contrato'
import User from '#models/user'

export default class ActaEntrega extends BaseModel {
  static table = 'cont_actas_entrega'

  @column({ isPrimary: true })
  declare id: number

  @column()
  declare contratoId: number

  @column()
  declare archivoPdfUrl: string

  @column()
  declare supervisorId: number

  @column.dateTime({ autoCreate: true })
  declare fecha: DateTime

  @belongsTo(() => Contrato)
  declare contrato: BelongsTo<typeof Contrato>

  @belongsTo(() => User, { foreignKey: 'supervisorId' })
  declare supervisor: BelongsTo<typeof User>
}
