import router from '@adonisjs/core/services/router'
import server from '@adonisjs/core/services/server'

server.use([
  () => import('@adonisjs/core/bodyparser_middleware'),
  () => import('@adonisjs/cors/cors_middleware'),
  () => import('#middleware/security_headers_middleware'),
  () => import('#middleware/rate_limit_middleware'),
])

router.use([
  () => import('@adonisjs/core/services/router'),
  () => import('#middleware/audit_log_middleware'),
])

export const middleware = router.named({
  auth: () => import('#middleware/auth_middleware'),
  role: () => import('#middleware/rbac_middleware'),
  apiKey: () => import('#middleware/api_key_middleware'),
  auditLog: () => import('#middleware/audit_log_middleware'),
})
