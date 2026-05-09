import router from '@adonisjs/core/services/router'
import { middleware } from '#start/kernel'

// ─── Health Check ────────────────────────────────────────────────────────────
router.get('/health', async ({ response }) => {
  return response.ok({ status: 'ok', timestamp: new Date().toISOString() })
})

// ─── Swagger UI (non-production only) ───────────────────────────────────────
router.get('/api/docs', async ({ response, app }) => {
  if (app.inProduction) {
    return response.notFound({ message: 'Not available in production' })
  }
  return response.redirect('/api/docs/index.html')
})

// ─── API v1 ──────────────────────────────────────────────────────────────────
router.group(() => {

  // Auth (public, rate-limited separately)
  router.group(() => {
    router.post('/login', () => import('#controllers/auth_controller').then(m => [m.default, 'login']))
    router.post('/logout', () => import('#controllers/auth_controller').then(m => [m.default, 'logout'])).use(middleware.auth())
    router.get('/me', () => import('#controllers/auth_controller').then(m => [m.default, 'me'])).use(middleware.auth())
  }).prefix('/auth')

  // Catálogos (autenticados)
  router.group(() => {
    router.get('/lineas-piscc', () => import('#controllers/catalogos_controller').then(m => [m.default, 'lineasPiscc']))
    router.get('/indicadores', () => import('#controllers/catalogos_controller').then(m => [m.default, 'indicadores']))
    router.get('/comunas', () => import('#controllers/catalogos_controller').then(m => [m.default, 'comunas']))
    router.get('/organismos', () => import('#controllers/catalogos_controller').then(m => [m.default, 'organismos']))
    router.get('/vigencias', () => import('#controllers/catalogos_controller').then(m => [m.default, 'vigencias']))
  }).prefix('/catalogos').use([middleware.auth(), middleware.apiKey()])

  // Proyectos
  router.group(() => {
    router.get('/', () => import('#controllers/proyectos_controller').then(m => [m.default, 'index']))
    router.post('/', () => import('#controllers/proyectos_controller').then(m => [m.default, 'store']))
    router.get('/:id', () => import('#controllers/proyectos_controller').then(m => [m.default, 'show']))
    router.put('/:id', () => import('#controllers/proyectos_controller').then(m => [m.default, 'update']))
    router.post('/:id/radicar', () => import('#controllers/proyectos_controller').then(m => [m.default, 'radicar']))
    router.get('/:id/timeline', () => import('#controllers/proyectos_controller').then(m => [m.default, 'timeline']))
  }).prefix('/proyectos').use([middleware.auth(), middleware.apiKey()])

  // Presupuesto
  router.group(() => {
    router.post('/importar-sap', () => import('#controllers/presupuesto_controller').then(m => [m.default, 'importarSap']))
    router.get('/importaciones', () => import('#controllers/presupuesto_controller').then(m => [m.default, 'importaciones']))
    router.post('/setup', () => import('#controllers/presupuesto_controller').then(m => [m.default, 'setup']))
    router.get('/dashboard', () => import('#controllers/presupuesto_controller').then(m => [m.default, 'dashboard']))
  }).prefix('/presupuesto').use([middleware.auth(), middleware.apiKey()])

  // Viabilización
  router.group(() => {
    router.post('/:proyectoId/tecnica', () => import('#controllers/viabilizacion_controller').then(m => [m.default, 'tecnica']))
    router.post('/:proyectoId/financiera', () => import('#controllers/viabilizacion_controller').then(m => [m.default, 'financiera']))
    router.post('/:proyectoId/comite', () => import('#controllers/viabilizacion_controller').then(m => [m.default, 'comite']))
    router.post('/:proyectoId/devolver', () => import('#controllers/viabilizacion_controller').then(m => [m.default, 'devolver']))
  }).prefix('/viabilizacion').use([middleware.auth(), middleware.apiKey()])

  // Contractual
  router.group(() => {
    router.get('/:proyectoId', () => import('#controllers/contractual_controller').then(m => [m.default, 'show']))
    router.post('/:proyectoId/vincular-secop', () => import('#controllers/contractual_controller').then(m => [m.default, 'vincularSecop']))
    router.post('/:proyectoId/acta-entrega', () => import('#controllers/contractual_controller').then(m => [m.default, 'actaEntrega']))
  }).prefix('/contractual').use([middleware.auth(), middleware.apiKey()])

  // Reportes
  router.group(() => {
    router.get('/rendicion-cuentas', () => import('#controllers/reportes_controller').then(m => [m.default, 'rendicionCuentas']))
    router.get('/export/excel', () => import('#controllers/reportes_controller').then(m => [m.default, 'exportExcel']))
    router.get('/export/pdf', () => import('#controllers/reportes_controller').then(m => [m.default, 'exportPdf']))
  }).prefix('/reportes').use([middleware.auth(), middleware.apiKey()])

  // Admin
  router.group(() => {
    router.get('/parametros', () => import('#controllers/admin_controller').then(m => [m.default, 'parametros']))
    router.put('/parametros/:id', () => import('#controllers/admin_controller').then(m => [m.default, 'updateParametro']))
    router.get('/usuarios', () => import('#controllers/admin_controller').then(m => [m.default, 'usuarios']))
    router.post('/usuarios', () => import('#controllers/admin_controller').then(m => [m.default, 'createUsuario']))
    router.put('/usuarios/:id', () => import('#controllers/admin_controller').then(m => [m.default, 'updateUsuario']))
    router.get('/organismos', () => import('#controllers/admin_controller').then(m => [m.default, 'organismos']))
    router.post('/organismos', () => import('#controllers/admin_controller').then(m => [m.default, 'createOrganismo']))
    router.put('/organismos/:id', () => import('#controllers/admin_controller').then(m => [m.default, 'updateOrganismo']))
    router.get('/audit-log', () => import('#controllers/admin_controller').then(m => [m.default, 'auditLog']))
  }).prefix('/admin').use([middleware.auth(), middleware.apiKey(), middleware.role(['ADMIN'])])

}).prefix('/api/v1')
