import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    // Viabilización técnica
    this.schema.createTable('viab_viabilizaciones_tecnicas', (table) => {
      table.increments('id').primary()
      table.integer('proyecto_id').unsigned().references('id').inTable('proy_proyectos').notNullable()
      table.integer('revisado_por').unsigned().references('id').inTable('users').notNullable()
      table.enum('concepto', ['VIABLE', 'NO_VIABLE']).notNullable()
      table.text('observaciones').nullable()
      table.timestamp('fecha', { useTz: true }).defaultTo(this.now())

      table.index(['proyecto_id'], 'idx_viab_tecnica_proyecto')
    })

    // Viabilización financiera
    this.schema.createTable('viab_viabilizaciones_financieras', (table) => {
      table.increments('id').primary()
      table.integer('proyecto_id').unsigned().references('id').inTable('proy_proyectos').notNullable()
      table.integer('revisado_por').unsigned().references('id').inTable('users').notNullable()
      table.enum('concepto', ['VIABLE', 'NO_VIABLE']).notNullable()
      table.text('observaciones').nullable()
      table.timestamp('fecha', { useTz: true }).defaultTo(this.now())

      table.index(['proyecto_id'], 'idx_viab_financiera_proyecto')
    })

    // Sesiones de comité FONSET
    this.schema.createTable('viab_sesiones_comite', (table) => {
      table.increments('id').primary()
      table.integer('proyecto_id').unsigned().references('id').inTable('proy_proyectos').notNullable()
      table.bigInteger('monto_aprobado').notNullable()
      table.string('acta_url', 500).nullable()
      table.integer('aprobado_por').unsigned().references('id').inTable('users').notNullable()
      table.timestamp('fecha', { useTz: true }).defaultTo(this.now())
    })
  }

  async down() {
    this.schema.dropTable('viab_sesiones_comite')
    this.schema.dropTable('viab_viabilizaciones_financieras')
    this.schema.dropTable('viab_viabilizaciones_tecnicas')
  }
}
