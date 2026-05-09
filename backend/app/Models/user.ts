import { DateTime } from 'luxon'
import { BaseModel, column, belongsTo, hasMany } from '@adonisjs/lucid/orm'
import type { BelongsTo, HasMany } from '@adonisjs/lucid/types/relations'
import Organismo from '#models/organismo'

export type UserRol =
  | 'ADMIN'
  | 'RADICADOR'
  | 'VIABILIZADOR_TECNICO'
  | 'VIABILIZADOR_FINANCIERO'
  | 'SUPERVISOR_CONTRACTUAL'
  | 'DIRECTIVO'

export default class User extends BaseModel {
  static table = 'users'

  @column({ isPrimary: true })
  declare id: number

  @column()
  declare nombre: string

  @column()
  declare email: string

  @column({ serializeAs: null })
  declare passwordHash: string

  @column()
  declare rol: UserRol

  @column()
  declare organismoId: number | null

  @column()
  declare activo: boolean

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @belongsTo(() => Organismo)
  declare organismo: BelongsTo<typeof Organismo>
}
