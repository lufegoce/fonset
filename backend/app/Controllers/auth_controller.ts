import type { HttpContext } from '@adonisjs/core/http'
import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import { RateLimiterMemory } from 'rate-limiter-flexible'
import env from '#start/env'
import User from '#models/user'

const loginLimiter = new RateLimiterMemory({
  keyPrefix: 'login_attempts',
  points: 5,
  duration: 300, // 5 min ventana
  blockDuration: 900, // bloqueo 15 min tras 5 intentos fallidos
})

export default class AuthController {
  async login({ request, response }: HttpContext) {
    const { email, password } = request.only(['email', 'password'])
    const ip = request.ip()

    if (!email || !password) {
      return response.badRequest({ message: 'Email y contraseña son requeridos' })
    }

    // Rate limit por IP y por email — DE-GTIC-043
    try {
      await loginLimiter.consume(`${ip}_${email}`)
    } catch {
      return response.tooManyRequests({
        message: 'Cuenta bloqueada temporalmente por múltiples intentos fallidos. Intente en 15 minutos.',
      })
    }

    const user = await User.query()
      .where('email', email.trim().toLowerCase())
      .where('activo', true)
      .first()

    if (!user) {
      return response.unauthorized({ message: 'Credenciales inválidas' })
    }

    const passwordValid = await bcrypt.compare(password, user.passwordHash)
    if (!passwordValid) {
      return response.unauthorized({ message: 'Credenciales inválidas' })
    }

    // Resetear conteo de intentos
    await loginLimiter.delete(`${ip}_${email}`)

    const token = jwt.sign(
      { sub: user.id, rol: user.rol, email: user.email },
      env.get('JWT_SECRET'),
      { expiresIn: (env.get('JWT_EXPIRY') ?? '8h') as string }
    )

    return response.ok({
      token,
      user: {
        id: user.id,
        nombre: user.nombre,
        email: user.email,
        rol: user.rol,
        organismoId: user.organismoId,
      },
    })
  }

  async logout({ response }: HttpContext) {
    // Con JWT stateless, el logout lo maneja el cliente descartando el token.
    // En producción se puede implementar una blacklist en Redis.
    return response.ok({ message: 'Sesión cerrada exitosamente' })
  }

  async me({ request, response }: HttpContext) {
    const user = request.user!
    await user.load('organismo')

    return response.ok({
      id: user.id,
      nombre: user.nombre,
      email: user.email,
      rol: user.rol,
      organismoId: user.organismoId,
      organismo: user.organismo
        ? { id: user.organismo.id, nombre: user.organismo.nombre }
        : null,
    })
  }
}
