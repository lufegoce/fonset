import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'
import jwt from 'jsonwebtoken'
import env from '#start/env'
import User from '#models/user'

export default class AuthMiddleware {
  async handle({ request, response }: HttpContext, next: NextFn) {
    const authHeader = request.header('Authorization')
    if (!authHeader?.startsWith('Bearer ')) {
      return response.unauthorized({ message: 'Token de autenticación requerido' })
    }

    const token = authHeader.substring(7)

    try {
      const payload = jwt.verify(token, env.get('JWT_SECRET')) as unknown as { sub: number; rol: string }
      const user = await User.find(payload.sub)

      if (!user || !user.activo) {
        return response.unauthorized({ message: 'Usuario no encontrado o inactivo' })
      }

      request.user = user
      await next()
    } catch (error) {
      return response.unauthorized({ message: 'Token inválido o expirado' })
    }
  }
}

declare module '@adonisjs/core/http' {
  interface Request {
    user?: User
  }
}
