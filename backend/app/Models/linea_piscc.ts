import { BaseModel, column, hasMany } from '@adonisjs/lucid/orm'
import type { HasMany } from '@adonisjs/lucid/types/relations'
import Indicador from '#models/indicador'

export default class LineaPiscc extends BaseModel {
  static table = 'lineas_piscc'

  @column({ isPrimary: true })
  declare id: number

  @column()
  declare numero: number

  @column()
  declare nombre: string

  @column()
  declare descripcion: string

  @hasMany(() => Indicador)
  declare indicadores: HasMany<typeof Indicador>
}
