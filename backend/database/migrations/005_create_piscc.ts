import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    // Líneas PISCC
    this.schema.createTable('lineas_piscc', (table) => {
      table.increments('id').primary()
      table.integer('numero').notNullable().unique()
      table.string('nombre', 300).notNullable()
      table.text('descripcion').nullable()
    })

    // Problemas asociados a líneas
    this.schema.createTable('piscc_problemas', (table) => {
      table.increments('id').primary()
      table.integer('linea_id').unsigned().references('id').inTable('lineas_piscc').notNullable()
      table.text('descripcion').notNullable()
    })

    // Indicadores del plan de acción
    this.schema.createTable('indicadores', (table) => {
      table.increments('id').primary()
      table.string('codigo', 50).notNullable()
      table.text('descripcion').notNullable()
      table.string('proyecto_inversion', 50).notNullable()
      table.string('meta', 200).nullable()
      table.integer('linea_id').unsigned().references('id').inTable('lineas_piscc').notNullable()

      table.index(['linea_id', 'proyecto_inversion'], 'idx_indicadores_linea_proyecto')
    })
  }

  async down() {
    this.schema.dropTable('indicadores')
    this.schema.dropTable('piscc_problemas')
    this.schema.dropTable('lineas_piscc')
  }
}
