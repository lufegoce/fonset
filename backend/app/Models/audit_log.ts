import { DateTime } from 'luxon'
import { BaseModel, column, belongsTo } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import User from '#models/user'

export default class AuditLog extends BaseModel {
  static table = 'audit_logs'

  // Inmutable: no permite update ni delete
  static readonly allowUpdate = false

  @column({ isPrimary: true })
  declare id: number

  @column()
  declare usuarioId: number | null

  @column()
  declare accion: string

  @column()
  declare entidad: string

  @column()
  declare entidadId: string | null

  @column()
  declare valorAnterior: string | null

  @column()
  declare valorNuevo: string | null

  @column()
  declare ipOrigen: string

  @column()
  declare userAgent: string

  @column.dateTime({ autoCreate: true })
  declare fecha: DateTime

  @belongsTo(() => User)
  declare usuario: BelongsTo<typeof User>
}
