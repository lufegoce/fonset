import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'
import { RateLimiterMemory } from 'rate-limiter-flexible'
import env from '#start/env'

const authLimiter = new RateLimiterMemory({
  keyPrefix: 'fonset_auth',
  points: env.get('RATE_LIMIT_AUTH') ?? 20,
  duration: (env.get('RATE_LIMIT_WINDOW_MS') ?? 60000) / 1000,
  blockDuration: 300, // bloqueo 5 min tras agotar intentos
})

const generalLimiter = new RateLimiterMemory({
  keyPrefix: 'fonset_general',
  points: env.get('RATE_LIMIT_GENERAL') ?? 100,
  duration: (env.get('RATE_LIMIT_WINDOW_MS') ?? 60000) / 1000,
})

export default class RateLimitMiddleware {
  async handle({ request, response }: HttpContext, next: NextFn) {
    const ip = request.ip()
    const isAuthRoute = request.url().includes('/auth/login')
    const limiter = isAuthRoute ? authLimiter : generalLimiter

    try {
      await limiter.consume(ip)
      await next()
    } catch {
      response.header('Retry-After', '60')
      return response.tooManyRequests({
        message: 'Demasiadas solicitudes. Intente nuevamente en un momento.',
      })
    }
  }
}
