import { BaseSeeder } from '@adonisjs/lucid/seeders'
import bcrypt from 'bcrypt'
import db from '@adonisjs/lucid/services/db'

export default class MainSeeder extends BaseSeeder {
  async run() {
    const rounds = 12

    // ─── Organismos ───────────────────────────────────────────────────────
    const organismos = await db.table('organismos').insert([
      { nombre: 'Policía Metropolitana del Valle de Aburrá', representante_legal: 'General Carlos Andrés Torres Mahecha', contacto: 'policia.metropolitana@medellin.gov.co', activo: true },
      { nombre: 'Sijín - Seccional de Investigación Criminal', representante_legal: 'Coronel Juan Pablo Restrepo Gómez', contacto: 'sijin@medellin.gov.co', activo: true },
      { nombre: 'CTI - Cuerpo Técnico de Investigación', representante_legal: 'Dra. Marcela Lopera Betancur', contacto: 'cti.medellin@fiscalia.gov.co', activo: true },
      { nombre: 'Cuerpo Oficial de Bomberos de Medellín', representante_legal: 'Coronel Ricardo Henao Zuluaga', contacto: 'bomberos@medellin.gov.co', activo: true },
      { nombre: 'Guardia Nacional de Colombia - Seccional Medellín', representante_legal: 'Mayor Jorge Eliecer Castaño Vélez', contacto: 'guardia.nacional.medellin@inpec.gov.co', activo: true },
      { nombre: 'Defensa Civil Colombiana - Seccional Antioquia', representante_legal: 'Dr. Hernán Darío Palomino García', contacto: 'defensacivil.antioquia@defensacivil.gov.co', activo: true },
    ]).returning('id')

    const [orgPolicia, orgSijin, orgCti, orgBomberos, orgGuardia, orgDefensa] = organismos.map((o: any) => o.id)

    // ─── Vigencia Fiscal ──────────────────────────────────────────────────
    const [vigencia] = await db.table('vigencias_fiscales').insert({
      anio: 2026,
      presupuesto_total_24176: 12400000000,
      activo: true,
    }).returning('id')
    const vigenciaId = vigencia.id

    // ─── Techos por organismo ─────────────────────────────────────────────
    await db.table('pres_techos_organismo').insert([
      { vigencia_id: vigenciaId, organismo_id: orgPolicia, monto_asignado: 4500000000 },
      { vigencia_id: vigenciaId, organismo_id: orgSijin, monto_asignado: 2800000000 },
      { vigencia_id: vigenciaId, organismo_id: orgCti, monto_asignado: 1900000000 },
      { vigencia_id: vigenciaId, organismo_id: orgBomberos, monto_asignado: 1200000000 },
      { vigencia_id: vigenciaId, organismo_id: orgGuardia, monto_asignado: 1000000000 },
      { vigencia_id: vigenciaId, organismo_id: orgDefensa, monto_asignado: 1000000000 },
    ])

    // ─── Líneas PISCC ─────────────────────────────────────────────────────
    const lineas = await db.table('lineas_piscc').insert([
      { numero: 1, nombre: 'Convivencia ciudadana y cultura de la legalidad', descripcion: 'Fortalecer la convivencia pacífica y la cultura ciudadana mediante programas de prevención, mediación y educación para la paz.' },
      { numero: 2, nombre: 'Seguridad ciudadana y control del delito', descripcion: 'Reducir las tasas de criminalidad y violencia mediante el fortalecimiento de la capacidad operativa de las entidades de seguridad.' },
      { numero: 3, nombre: 'Justicia y acceso a la justicia', descripcion: 'Fortalecer el sistema de justicia y ampliar el acceso ciudadano a mecanismos alternativos de resolución de conflictos.' },
      { numero: 4, nombre: 'Institucionalidad y gobernabilidad', descripcion: 'Fortalecer las instituciones de seguridad y convivencia para mejorar su capacidad de respuesta y coordinación interinstitucional.' },
    ]).returning('id')

    const [l1, l2, l3, l4] = lineas.map((l: any) => l.id)

    // ─── Indicadores proyecto 24176 ───────────────────────────────────────
    await db.table('indicadores').insert([
      { codigo: 'IND-2024-001', descripcion: 'Número de jornadas de convivencia realizadas', proyecto_inversion: '24176', meta: '48 jornadas anuales', linea_id: l1 },
      { codigo: 'IND-2024-002', descripcion: 'Porcentaje de reducción de delitos contra la vida', proyecto_inversion: '24176', meta: 'Reducción del 5%', linea_id: l2 },
      { codigo: 'IND-2024-003', descripcion: 'Número de vehículos dotados para patrullaje', proyecto_inversion: '24176', meta: '25 unidades', linea_id: l2 },
      { codigo: 'IND-2024-004', descripcion: 'Número de investigaciones apoyadas técnicamente', proyecto_inversion: '24176', meta: '200 investigaciones', linea_id: l2 },
      { codigo: 'IND-2024-005', descripcion: 'Número de casos de justicia alternativa resueltos', proyecto_inversion: '24176', meta: '500 casos', linea_id: l3 },
      { codigo: 'IND-2024-006', descripcion: 'Número de funcionarios capacitados en DDHH', proyecto_inversion: '24176', meta: '300 funcionarios', linea_id: l4 },
      { codigo: 'IND-2024-007', descripcion: 'Número de equipos tecnológicos adquiridos', proyecto_inversion: '24176', meta: '150 equipos', linea_id: l4 },
      { codigo: 'IND-2024-008', descripcion: 'Porcentaje de cobertura de atención a emergencias', proyecto_inversion: '24176', meta: '95%', linea_id: l4 },
    ])

    // ─── Usuarios (uno por rol) ───────────────────────────────────────────
    const passwordHash = await bcrypt.hash('Fonset2026*', rounds)

    const usuarios = await db.table('users').insert([
      { nombre: 'Administrador FONSET', email: 'admin@fonset.medellin.gov.co', password_hash: passwordHash, rol: 'ADMIN', organismo_id: null, activo: true },
      { nombre: 'María Fernanda Osorio Ríos', email: 'radicador.policia@fonset.medellin.gov.co', password_hash: passwordHash, rol: 'RADICADOR', organismo_id: orgPolicia, activo: true },
      { nombre: 'Andrés Felipe Montoya Cárdenas', email: 'viabilizador.tecnico@fonset.medellin.gov.co', password_hash: passwordHash, rol: 'VIABILIZADOR_TECNICO', organismo_id: null, activo: true },
      { nombre: 'Catalina Pérez Arango', email: 'viabilizador.financiero@fonset.medellin.gov.co', password_hash: passwordHash, rol: 'VIABILIZADOR_FINANCIERO', organismo_id: null, activo: true },
      { nombre: 'Jorge Iván Rodríguez Saldarriaga', email: 'supervisor@fonset.medellin.gov.co', password_hash: passwordHash, rol: 'SUPERVISOR_CONTRACTUAL', organismo_id: null, activo: true },
      { nombre: 'Dr. Santiago Álvarez Zapata', email: 'directivo@fonset.medellin.gov.co', password_hash: passwordHash, rol: 'DIRECTIVO', organismo_id: null, activo: true },
    ]).returning('id')

    const [uAdmin, uRadicador, uViabTec, uViabFin, uSupervisor] = usuarios.map((u: any) => u.id)

    // ─── Proyectos de ejemplo ─────────────────────────────────────────────
    const proyectos = await db.table('proy_proyectos').insert([
      {
        nombre: 'Dotación de motocicletas para patrullaje urbano MEVAL 2026',
        organismo_id: orgPolicia, vigencia_id: vigenciaId, radicador_id: uRadicador,
        estado: 'CONTRATADO', fecha_registro: new Date('2026-01-15'), fecha_radicacion: new Date('2026-01-20'),
        comunas: JSON.stringify([1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16]),
        valor_solicitado: 850000000, valor_viabilizado: 820000000, valor_contratado: 815000000,
        numero_radicado: 'RAD-2026-0001', rep_legal_aprobacion: true,
      },
      {
        nombre: 'Equipamiento tecnológico laboratorio criminalístico Sijín',
        organismo_id: orgSijin, vigencia_id: vigenciaId, radicador_id: uRadicador,
        estado: 'VIABLE_FINANCIERO', fecha_registro: new Date('2026-01-22'), fecha_radicacion: new Date('2026-01-28'),
        comunas: JSON.stringify([1,3,5,7,9,11,13,15]),
        valor_solicitado: 650000000, valor_viabilizado: 640000000, valor_contratado: null,
        numero_radicado: 'RAD-2026-0002', rep_legal_aprobacion: true,
      },
      {
        nombre: 'Adquisición de equipos de cómputo y comunicaciones CTI',
        organismo_id: orgCti, vigencia_id: vigenciaId, radicador_id: uRadicador,
        estado: 'VIABLE_TECNICO', fecha_registro: new Date('2026-02-01'), fecha_radicacion: new Date('2026-02-05'),
        comunas: JSON.stringify([2,4,6,8,10,12,14,16]),
        valor_solicitado: 480000000, valor_viabilizado: null, valor_contratado: null,
        numero_radicado: 'RAD-2026-0003', rep_legal_aprobacion: true,
      },
      {
        nombre: 'Dotación de equipos de protección personal Bomberos 2026',
        organismo_id: orgBomberos, vigencia_id: vigenciaId, radicador_id: uRadicador,
        estado: 'RADICADO', fecha_registro: new Date('2026-02-10'), fecha_radicacion: new Date('2026-02-15'),
        comunas: JSON.stringify([1,2,3,4,5,6,7,8]),
        valor_solicitado: 380000000, valor_viabilizado: null, valor_contratado: null,
        numero_radicado: 'RAD-2026-0004', rep_legal_aprobacion: true,
      },
      {
        nombre: 'Vehículo de intervención rápida Guardia Nacional Medellín',
        organismo_id: orgGuardia, vigencia_id: vigenciaId, radicador_id: uRadicador,
        estado: 'DEVUELTO', fecha_registro: new Date('2026-02-18'), fecha_radicacion: new Date('2026-02-22'),
        comunas: JSON.stringify([9,10,11,12]),
        valor_solicitado: 320000000, valor_viabilizado: null, valor_contratado: null,
        numero_radicado: 'RAD-2026-0005', rep_legal_aprobacion: false,
      },
      {
        nombre: 'Kit de atención a emergencias y desastres Defensa Civil',
        organismo_id: orgDefensa, vigencia_id: vigenciaId, radicador_id: uRadicador,
        estado: 'ENTREGADO', fecha_registro: new Date('2026-01-08'), fecha_radicacion: new Date('2026-01-12'),
        comunas: JSON.stringify([1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16]),
        valor_solicitado: 280000000, valor_viabilizado: 275000000, valor_contratado: 270000000,
        numero_radicado: 'RAD-2026-0006', rep_legal_aprobacion: true,
      },
      {
        nombre: 'Capacitación en DDHH y uso de la fuerza - Policía MEVAL',
        organismo_id: orgPolicia, vigencia_id: vigenciaId, radicador_id: uRadicador,
        estado: 'BORRADOR', fecha_registro: new Date('2026-03-01'), fecha_radicacion: null,
        comunas: JSON.stringify([]),
        valor_solicitado: 150000000, valor_viabilizado: null, valor_contratado: null,
        numero_radicado: null, rep_legal_aprobacion: false,
      },
      {
        nombre: 'Sistema de video vigilancia inteligente Centro de Medellín',
        organismo_id: orgPolicia, vigencia_id: vigenciaId, radicador_id: uRadicador,
        estado: 'COMITE', fecha_registro: new Date('2026-01-25'), fecha_radicacion: new Date('2026-01-30'),
        comunas: JSON.stringify([10,11]),
        valor_solicitado: 1200000000, valor_viabilizado: 1150000000, valor_contratado: null,
        numero_radicado: 'RAD-2026-0008', rep_legal_aprobacion: true,
      },
      {
        nombre: 'Mantenimiento preventivo flota vehicular Sijín 2026',
        organismo_id: orgSijin, vigencia_id: vigenciaId, radicador_id: uRadicador,
        estado: 'RADICADO', fecha_registro: new Date('2026-03-05'), fecha_radicacion: new Date('2026-03-08'),
        comunas: JSON.stringify([1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16]),
        valor_solicitado: 420000000, valor_viabilizado: null, valor_contratado: null,
        numero_radicado: 'RAD-2026-0009', rep_legal_aprobacion: true,
      },
      {
        nombre: 'Jornadas de convivencia ciudadana comunas vulnerables',
        organismo_id: orgPolicia, vigencia_id: vigenciaId, radicador_id: uRadicador,
        estado: 'RADICADO', fecha_registro: new Date('2026-03-10'), fecha_radicacion: new Date('2026-03-12'),
        comunas: JSON.stringify([1,2,3,4,5,6,7,8,13]),
        valor_solicitado: 95000000, valor_viabilizado: null, valor_contratado: null,
        numero_radicado: 'RAD-2026-0010', rep_legal_aprobacion: true,
      },
    ]).returning('id')

    // ─── Parámetros del sistema ───────────────────────────────────────────
    await db.table('adm_parametros_sistema').insert([
      { nombre: 'PRECIO_GALÓN_CORRIENTE', categoria: 'COMBUSTIBLE', valor: '11500', unidad: 'COP/galón', actualizado_por: uAdmin },
      { nombre: 'PRECIO_GALÓN_ACPM', categoria: 'COMBUSTIBLE', valor: '10800', unidad: 'COP/galón', actualizado_por: uAdmin },
      { nombre: 'PRECIO_GALÓN_GAS', categoria: 'COMBUSTIBLE', valor: '4200', unidad: 'COP/m³', actualizado_por: uAdmin },
      { nombre: 'TARIFA_MANT_VEHICULO_LIGERO', categoria: 'MANTENIMIENTO', valor: '2500000', unidad: 'COP/servicio', actualizado_por: uAdmin },
      { nombre: 'TARIFA_MANT_MOTO', categoria: 'MANTENIMIENTO', valor: '850000', unidad: 'COP/servicio', actualizado_por: uAdmin },
      { nombre: 'REF_EQUIPO_COMPUTO_ESTANDAR', categoria: 'TECNOLOGIA', valor: '3800000', unidad: 'COP/unidad', actualizado_por: uAdmin },
      { nombre: 'REF_EQUIPO_COMPUTO_PORTATIL', categoria: 'TECNOLOGIA', valor: '4500000', unidad: 'COP/unidad', actualizado_por: uAdmin },
      { nombre: 'SMMLV_VIGENTE', categoria: 'LABORAL', valor: '1423500', unidad: 'COP/mes', actualizado_por: uAdmin },
    ])

    console.log('✅ Seed completado exitosamente')
    console.log('📌 Credenciales de acceso (todos los roles):')
    console.log('   Contraseña: Fonset2026*')
    console.log('   Admin:              admin@fonset.medellin.gov.co')
    console.log('   Radicador:          radicador.policia@fonset.medellin.gov.co')
    console.log('   Viab. Técnico:      viabilizador.tecnico@fonset.medellin.gov.co')
    console.log('   Viab. Financiero:   viabilizador.financiero@fonset.medellin.gov.co')
    console.log('   Supervisor:         supervisor@fonset.medellin.gov.co')
    console.log('   Directivo:          directivo@fonset.medellin.gov.co')
  }
}
