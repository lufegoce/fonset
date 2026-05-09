import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'
import env from '#start/env'

export default class SecurityHeadersMiddleware {
  async handle({ response }: HttpContext, next: NextFn) {
    response.header('X-Content-Type-Options', 'nosniff')
    response.header('X-Frame-Options', 'SAMEORIGIN')
    response.header('X-XSS-Protection', '1; mode=block')
    response.header('Referrer-Policy', 'strict-origin-when-cross-origin')

    if (env.get('NODE_ENV') === 'production') {
      response.header('Strict-Transport-Security', 'max-age=31536000; includeSubDomains')
    }

    // Ocultar tecnología — DE-GTIC-043
    response.header('X-Powered-By', '')
    response.removeHeader('X-Powered-By')

    await next()
  }
}
