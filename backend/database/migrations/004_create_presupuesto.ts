import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    // Techos por organismo
    this.schema.createTable('pres_techos_organismo', (table) => {
      table.increments('id').primary()
      table.integer('vigencia_id').unsigned().references('id').inTable('vigencias_fiscales').notNullable()
      table.integer('organismo_id').unsigned().references('id').inTable('organismos').notNullable()
      table.bigInteger('monto_asignado').notNullable()
      table.string('acta_setup_url', 500).nullable()
      table.timestamp('created_at', { useTz: true }).defaultTo(this.now())

      table.unique(['vigencia_id', 'organismo_id'])
      table.index(['vigencia_id', 'organismo_id'], 'idx_pres_techo_vigencia_organismo')
    })

    // Importaciones SAP
    this.schema.createTable('pres_importaciones_sap', (table) => {
      table.increments('id').primary()
      table.integer('usuario_id').unsigned().references('id').inTable('users').notNullable()
      table.integer('vigencia_id').unsigned().references('id').inTable('vigencias_fiscales').notNullable()
      table.string('archivo', 500).notNullable()
      table.integer('registros').defaultTo(0)
      table.enum('estado', ['PENDIENTE', 'PROCESANDO', 'COMPLETADO', 'ERROR']).defaultTo('PENDIENTE')
      table.timestamp('fecha', { useTz: true }).defaultTo(this.now())
    })
  }

  async down() {
    this.schema.dropTable('pres_importaciones_sap')
    this.schema.dropTable('pres_techos_organismo')
  }
}
