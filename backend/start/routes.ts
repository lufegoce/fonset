import router from '@adonisjs/core/services/router'
import { middleware } from '#start/kernel'

const AuthController = () => import('#controllers/auth_controller')
const CatalogosController = () => import('#controllers/catalogos_controller')
const ProyectosController = () => import('#controllers/proyectos_controller')
const PresupuestoController = () => import('#controllers/presupuesto_controller')
const ViabilizacionController = () => import('#controllers/viabilizacion_controller')
const ContractualController = () => import('#controllers/contractual_controller')
const ReportesController = () => import('#controllers/reportes_controller')
const AdminController = () => import('#controllers/admin_controller')

// ─── Health Check ────────────────────────────────────────────────────────────
router.get('/health', async ({ response }) => {
  return response.ok({ status: 'ok', timestamp: new Date().toISOString() })
})

// ─── API v1 ──────────────────────────────────────────────────────────────────
router.group(() => {

  // Auth
  router.group(() => {
    router.post('/login', [AuthController, 'login'])
    router.post('/logout', [AuthController, 'logout']).use(middleware.auth())
    router.get('/me', [AuthController, 'me']).use(middleware.auth())
  }).prefix('/auth')

  // Catálogos
  router.group(() => {
    router.get('/lineas-piscc', [CatalogosController, 'lineasPiscc'])
    router.get('/indicadores', [CatalogosController, 'indicadores'])
    router.get('/comunas', [CatalogosController, 'comunas'])
    router.get('/organismos', [CatalogosController, 'organismos'])
    router.get('/vigencias', [CatalogosController, 'vigencias'])
  }).prefix('/catalogos').use([middleware.auth(), middleware.apiKey()])

  // Proyectos
  router.group(() => {
    router.get('/', [ProyectosController, 'index'])
    router.post('/', [ProyectosController, 'store'])
    router.get('/:id', [ProyectosController, 'show'])
    router.put('/:id', [ProyectosController, 'update'])
    router.post('/:id/radicar', [ProyectosController, 'radicar'])
    router.get('/:id/timeline', [ProyectosController, 'timeline'])
  }).prefix('/proyectos').use([middleware.auth(), middleware.apiKey()])

  // Presupuesto
  router.group(() => {
    router.post('/importar-sap', [PresupuestoController, 'importarSap'])
    router.get('/importaciones', [PresupuestoController, 'importaciones'])
    router.post('/setup', [PresupuestoController, 'setup'])
    router.get('/dashboard', [PresupuestoController, 'dashboard'])
  }).prefix('/presupuesto').use([middleware.auth(), middleware.apiKey()])

  // Viabilización
  router.group(() => {
    router.post('/:proyectoId/tecnica', [ViabilizacionController, 'tecnica'])
    router.post('/:proyectoId/financiera', [ViabilizacionController, 'financiera'])
    router.post('/:proyectoId/comite', [ViabilizacionController, 'comite'])
    router.post('/:proyectoId/devolver', [ViabilizacionController, 'devolver'])
  }).prefix('/viabilizacion').use([middleware.auth(), middleware.apiKey()])

  // Contractual
  router.group(() => {
    router.get('/:proyectoId', [ContractualController, 'show'])
    router.post('/:proyectoId/vincular-secop', [ContractualController, 'vincularSecop'])
    router.post('/:proyectoId/acta-entrega', [ContractualController, 'actaEntrega'])
  }).prefix('/contractual').use([middleware.auth(), middleware.apiKey()])

  // Reportes
  router.group(() => {
    router.get('/rendicion-cuentas', [ReportesController, 'rendicionCuentas'])
    router.get('/export/excel', [ReportesController, 'exportExcel'])
    router.get('/export/pdf', [ReportesController, 'exportPdf'])
  }).prefix('/reportes').use([middleware.auth(), middleware.apiKey()])

  // Admin
  router.group(() => {
    router.get('/parametros', [AdminController, 'parametros'])
    router.put('/parametros/:id', [AdminController, 'updateParametro'])
    router.get('/usuarios', [AdminController, 'usuarios'])
    router.post('/usuarios', [AdminController, 'createUsuario'])
    router.put('/usuarios/:id', [AdminController, 'updateUsuario'])
    router.get('/organismos', [AdminController, 'organismos'])
    router.post('/organismos', [AdminController, 'createOrganismo'])
    router.put('/organismos/:id', [AdminController, 'updateOrganismo'])
    router.get('/audit-log', [AdminController, 'auditLog'])
  }).prefix('/admin').use([middleware.auth(), middleware.apiKey(), middleware.role(['ADMIN'])])

}).prefix('/api/v1')
