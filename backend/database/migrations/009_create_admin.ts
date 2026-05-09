import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    // Parámetros del sistema (variables paramétricas)
    this.schema.createTable('adm_parametros_sistema', (table) => {
      table.increments('id').primary()
      table.string('nombre', 200).notNullable().unique()
      table.string('categoria', 100).notNullable()
      table.string('valor', 500).notNullable()
      table.string('unidad', 50).nullable()
      table.integer('actualizado_por').unsigned().references('id').inTable('users').nullable()
      table.timestamp('actualizado_en', { useTz: true }).defaultTo(this.now())
    })

    // Log de auditoría inmutable — DE-GTIC-043
    this.schema.createTable('audit_logs', (table) => {
      table.increments('id').primary()
      table.integer('usuario_id').unsigned().references('id').inTable('users').nullable()
      table.string('accion', 50).notNullable()
      table.string('entidad', 100).notNullable()
      table.string('entidad_id', 100).nullable()
      table.text('valor_anterior').nullable()
      table.text('valor_nuevo').nullable()
      table.string('ip_origen', 45).notNullable()
      table.string('user_agent', 500).notNullable()
      table.timestamp('fecha', { useTz: true }).defaultTo(this.now())

      table.index(['usuario_id', 'fecha'], 'idx_audit_usuario_fecha')
      table.index(['entidad'], 'idx_audit_entidad')
      table.index(['fecha'], 'idx_audit_fecha')
    })
  }

  async down() {
    this.schema.dropTable('audit_logs')
    this.schema.dropTable('adm_parametros_sistema')
  }
}
