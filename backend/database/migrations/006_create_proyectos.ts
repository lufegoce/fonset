import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    // Tabla principal de proyectos — proy_proyectos (prefijo módulo: proy)
    this.schema.createTable('proy_proyectos', (table) => {
      table.increments('id').primary()
      table.string('nombre', 300).notNullable()
      table.integer('organismo_id').unsigned().references('id').inTable('organismos').notNullable()
      table.integer('vigencia_id').unsigned().references('id').inTable('vigencias_fiscales').notNullable()
      table.integer('radicador_id').unsigned().references('id').inTable('users').notNullable()
      table.enum('estado', [
        'BORRADOR',
        'RADICADO',
        'VIABLE_TECNICO',
        'VIABLE_FINANCIERO',
        'COMITE',
        'CONTRATADO',
        'ENTREGADO',
        'DEVUELTO',
      ]).defaultTo('BORRADOR').notNullable()
      table.timestamp('fecha_registro', { useTz: true }).defaultTo(this.now())
      table.timestamp('fecha_radicacion', { useTz: true }).nullable()
      table.jsonb('comunas').defaultTo('[]')
      table.bigInteger('valor_solicitado').defaultTo(0).notNullable()
      table.bigInteger('valor_viabilizado').nullable()
      table.bigInteger('valor_contratado').nullable()
      table.string('numero_radicado', 50).nullable().unique()
      table.boolean('rep_legal_aprobacion').defaultTo(false)
      table.timestamp('created_at', { useTz: true }).defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).defaultTo(this.now())

      table.index(['organismo_id'], 'idx_proy_proyecto_organismo')
      table.index(['estado'], 'idx_proy_proyecto_estado')
      table.index(['vigencia_id'], 'idx_proy_proyecto_vigencia')
      table.index(['numero_radicado'], 'idx_proy_proyecto_radicado')
    })

    // Relación M:N proyectos <-> líneas PISCC
    this.schema.createTable('proy_proyecto_lineas', (table) => {
      table.integer('proyecto_id').unsigned().references('id').inTable('proy_proyectos').notNullable()
      table.integer('linea_id').unsigned().references('id').inTable('lineas_piscc').notNullable()
      table.primary(['proyecto_id', 'linea_id'])
    })

    // Bienes y servicios del proyecto
    this.schema.createTable('proy_bienes_servicios', (table) => {
      table.increments('id').primary()
      table.integer('proyecto_id').unsigned().references('id').inTable('proy_proyectos').notNullable().onDelete('CASCADE')
      table.string('categoria', 100).notNullable()
      table.string('necesidad_general', 300).notNullable()
      table.string('necesidad_especifica', 500).notNullable()
      table.bigInteger('valor_unitario').notNullable()
      table.integer('cantidad').notNullable()
      table.bigInteger('total').notNullable()
      table.string('ficha_tecnica_url', 500).nullable()

      table.index(['proyecto_id'], 'idx_proy_bien_proyecto')
    })
  }

  async down() {
    this.schema.dropTable('proy_bienes_servicios')
    this.schema.dropTable('proy_proyecto_lineas')
    this.schema.dropTable('proy_proyectos')
  }
}
