import { DateTime } from 'luxon'
import { BaseModel, column, belongsTo, hasMany, manyToMany } from '@adonisjs/lucid/orm'
import type { BelongsTo, HasMany, ManyToMany } from '@adonisjs/lucid/types/relations'
import Organismo from '#models/organismo'
import User from '#models/user'
import VigenciaFiscal from '#models/vigencia_fiscal'
import LineaPiscc from '#models/linea_piscc'
import BienServicio from '#models/bien_servicio'

export type ProyectoEstado =
  | 'BORRADOR'
  | 'RADICADO'
  | 'VIABLE_TECNICO'
  | 'VIABLE_FINANCIERO'
  | 'COMITE'
  | 'CONTRATADO'
  | 'ENTREGADO'
  | 'DEVUELTO'

export default class Proyecto extends BaseModel {
  static table = 'proy_proyectos'

  @column({ isPrimary: true })
  declare id: number

  @column()
  declare nombre: string

  @column()
  declare organismoId: number

  @column()
  declare vigenciaId: number

  @column()
  declare radicadorId: number

  @column()
  declare estado: ProyectoEstado

  @column.dateTime()
  declare fechaRegistro: DateTime

  @column.dateTime()
  declare fechaRadicacion: DateTime | null

  @column()
  declare comunas: string // JSON array de comunas

  @column()
  declare valorSolicitado: number

  @column()
  declare valorViabilizado: number | null

  @column()
  declare valorContratado: number | null

  @column()
  declare numeroRadicado: string | null

  @column()
  declare repLegalAprobacion: boolean

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @belongsTo(() => Organismo)
  declare organismo: BelongsTo<typeof Organismo>

  @belongsTo(() => User, { foreignKey: 'radicadorId' })
  declare radicador: BelongsTo<typeof User>

  @belongsTo(() => VigenciaFiscal)
  declare vigencia: BelongsTo<typeof VigenciaFiscal>

  @manyToMany(() => LineaPiscc, {
    pivotTable: 'proy_proyecto_lineas',
    localKey: 'id',
    pivotForeignKey: 'proyecto_id',
    relatedKey: 'id',
    pivotRelatedForeignKey: 'linea_id',
  })
  declare lineas: ManyToMany<typeof LineaPiscc>

  @hasMany(() => BienServicio)
  declare bienesServicios: HasMany<typeof BienServicio>
}
