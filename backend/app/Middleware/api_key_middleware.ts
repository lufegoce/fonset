import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'
import env from '#start/env'

export default class ApiKeyMiddleware {
  async handle({ request, response }: HttpContext, next: NextFn) {
    const apiKey = request.header('X-API-Key')

    if (!apiKey || apiKey !== env.get('API_KEY_SECRET')) {
      return response.unauthorized({
        message: 'API Key inválida o no proporcionada',
        header: 'X-API-Key',
      })
    }

    await next()
  }
}
