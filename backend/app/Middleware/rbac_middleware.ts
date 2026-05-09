import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'

export default class RbacMiddleware {
  async handle(
    { request, response }: HttpContext,
    next: NextFn,
    allowedRoles: string[]
  ) {
    const user = request.user

    if (!user) {
      return response.unauthorized({ message: 'No autenticado' })
    }

    if (!allowedRoles.includes(user.rol)) {
      return response.forbidden({
        message: 'No tiene permisos para realizar esta acción',
        required: allowedRoles,
        current: user.rol,
      })
    }

    await next()
  }
}
