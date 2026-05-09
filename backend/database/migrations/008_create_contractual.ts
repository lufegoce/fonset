import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    // Contratos SECOP
    this.schema.createTable('cont_contratos', (table) => {
      table.increments('id').primary()
      table.integer('proyecto_id').unsigned().references('id').inTable('proy_proyectos').notNullable().unique()
      table.string('numero_secop', 100).notNullable()
      table.string('link_secop', 500).nullable()
      table.bigInteger('valor_contratado').notNullable()
      table.timestamp('fecha_contrato', { useTz: true }).notNullable()

      table.index(['proyecto_id'], 'idx_cont_contrato_proyecto')
    })

    // Actas de entrega
    this.schema.createTable('cont_actas_entrega', (table) => {
      table.increments('id').primary()
      table.integer('contrato_id').unsigned().references('id').inTable('cont_contratos').notNullable()
      table.string('archivo_pdf_url', 500).notNullable()
      table.integer('supervisor_id').unsigned().references('id').inTable('users').notNullable()
      table.timestamp('fecha', { useTz: true }).defaultTo(this.now())

      table.index(['contrato_id'], 'idx_cont_acta_contrato')
    })

    // Ítems entregados por acta
    this.schema.createTable('cont_items_entrega', (table) => {
      table.increments('id').primary()
      table.integer('acta_id').unsigned().references('id').inTable('cont_actas_entrega').notNullable().onDelete('CASCADE')
      table.integer('bien_servicio_id').unsigned().references('id').inTable('proy_bienes_servicios').notNullable()
      table.integer('cantidad_entregada').notNullable()
    })
  }

  async down() {
    this.schema.dropTable('cont_items_entrega')
    this.schema.dropTable('cont_actas_entrega')
    this.schema.dropTable('cont_contratos')
  }
}
