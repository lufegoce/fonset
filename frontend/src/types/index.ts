export type UserRol =
  | 'ADMIN'
  | 'RADICADOR'
  | 'VIABILIZADOR_TECNICO'
  | 'VIABILIZADOR_FINANCIERO'
  | 'SUPERVISOR_CONTRACTUAL'
  | 'DIRECTIVO'

export type ProyectoEstado =
  | 'BORRADOR'
  | 'RADICADO'
  | 'VIABLE_TECNICO'
  | 'VIABLE_FINANCIERO'
  | 'COMITE'
  | 'CONTRATADO'
  | 'ENTREGADO'
  | 'DEVUELTO'

export interface User {
  id: number
  nombre: string
  email: string
  rol: UserRol
  organismoId: number | null
  organismo?: { id: number; nombre: string } | null
  activo: boolean
}

export interface Organismo {
  id: number
  nombre: string
  representanteLegal: string
  contacto: string
  activo: boolean
}

export interface VigenciaFiscal {
  id: number
  anio: number
  presupuestoTotal24176: number
  activo: boolean
}

export interface LineaPiscc {
  id: number
  numero: number
  nombre: string
  descripcion: string
}

export interface Indicador {
  id: number
  codigo: string
  descripcion: string
  proyectoInversion: string
  meta: string
  lineaId: number
}

export interface BienServicio {
  id?: number
  proyectoId?: number
  categoria: string
  necesidadGeneral: string
  necesidadEspecifica: string
  valorUnitario: number
  cantidad: number
  total: number
  fichaTecnicaUrl?: string | null
}

export interface Proyecto {
  id: number
  nombre: string
  numeroRadicado: string | null
  estado: ProyectoEstado
  organismo: Organismo
  organismoId: number
  vigenciaId: number
  vigencia?: VigenciaFiscal
  radicador?: User
  comunas: number[]
  valorSolicitado: number
  valorViabilizado: number | null
  valorContratado: number | null
  repLegalAprobacion: boolean
  fechaRegistro: string
  fechaRadicacion: string | null
  lineas?: LineaPiscc[]
  bienesServicios?: BienServicio[]
  createdAt: string
  updatedAt: string
}

export interface TechoOrganismo {
  organismoId: number
  organismo: string
  montoAsignado: number
  totalRadicado: number
  totalViabilizado: number
  totalContratado: number
  saldoDisponible: number
  pctEjecucion: number
}

export interface DashboardData {
  vigencia: VigenciaFiscal
  totales: {
    techoTotal: number
    totalRadicado: number
    totalViabilizado: number
    totalContratado: number
  }
  distribución: TechoOrganismo[]
}

export interface ParametroSistema {
  id: number
  nombre: string
  categoria: string
  valor: string
  unidad: string | null
}

export interface AuditLogEntry {
  id: number
  usuarioId: number | null
  accion: string
  entidad: string
  entidadId: string | null
  valorAnterior: string | null
  valorNuevo: string | null
  ipOrigen: string
  userAgent: string
  fecha: string
  usuario?: User
}

export interface PaginatedResponse<T> {
  data: T[]
  meta: {
    total: number
    perPage: number
    currentPage: number
    lastPage: number
  }
}

export interface ApiError {
  message: string
  errors?: Record<string, string[]>
}
