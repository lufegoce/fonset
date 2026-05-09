import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'users'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id').primary()
      table.string('nombre', 200).notNullable()
      table.string('email', 255).notNullable().unique()
      table.string('password_hash', 255).notNullable()
      table.enum('rol', [
        'ADMIN',
        'RADICADOR',
        'VIABILIZADOR_TECNICO',
        'VIABILIZADOR_FINANCIERO',
        'SUPERVISOR_CONTRACTUAL',
        'DIRECTIVO',
      ]).notNullable()
      table.integer('organismo_id').unsigned().references('id').inTable('organismos').nullable()
      table.boolean('activo').defaultTo(true).notNullable()
      table.timestamp('created_at', { useTz: true }).defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).defaultTo(this.now())

      // Índices — DE-GTIC-043: idx_[tabla]_[campo]
      table.index(['email'], 'idx_users_email')
      table.index(['rol'], 'idx_users_rol')
      table.index(['organismo_id'], 'idx_users_organismo_id')
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
