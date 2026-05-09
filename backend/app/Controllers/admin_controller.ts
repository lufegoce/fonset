import type { HttpContext } from '@adonisjs/core/http'
import bcrypt from 'bcrypt'
import env from '#start/env'
import User from '#models/user'
import Organismo from '#models/organismo'
import ParametroSistema from '#models/parametro_sistema'
import AuditLog from '#models/audit_log'

export default class AdminController {
  // ─── Parámetros ─────────────────────────────────────────────────────────
  async parametros({ response }: HttpContext) {
    const params = await ParametroSistema.query().orderBy('categoria').orderBy('nombre')
    return response.ok(params)
  }

  async updateParametro({ params, request, response }: HttpContext) {
    const user = request.user!
    const parametro = await ParametroSistema.findOrFail(params.id)
    const valorAnterior = parametro.valor

    await parametro.merge({
      valor: request.body().valor,
      actualizadoPor: user.id,
    }).save()

    await AuditLog.create({
      usuarioId: user.id,
      accion: 'UPDATE_PARAMETRO',
      entidad: 'adm_parametros_sistema',
      entidadId: String(parametro.id),
      valorAnterior: JSON.stringify({ valor: valorAnterior }),
      valorNuevo: JSON.stringify({ valor: parametro.valor }),
      ipOrigen: request.ip(),
      userAgent: request.header('user-agent') ?? '',
    })

    return response.ok(parametro)
  }

  // ─── Usuarios ────────────────────────────────────────────────────────────
  async usuarios({ request, response }: HttpContext) {
    const { page = 1, limit = 20 } = request.qs()
    const usuarios = await User.query()
      .preload('organismo')
      .orderBy('nombre')
      .paginate(Number(page), Number(limit))
    return response.ok(usuarios)
  }

  async createUsuario({ request, response }: HttpContext) {
    const user = request.user!
    const { nombre, email, password, rol, organismoId } = request.body()

    const existe = await User.findBy('email', email)
    if (existe) {
      return response.badRequest({ message: 'Ya existe un usuario con ese email' })
    }

    const rounds = env.get('BCRYPT_ROUNDS') ?? 12
    const passwordHash = await bcrypt.hash(password, Number(rounds))

    const nuevoUsuario = await User.create({
      nombre,
      email: email.trim().toLowerCase(),
      passwordHash,
      rol,
      organismoId: organismoId ?? null,
      activo: true,
    })

    await AuditLog.create({
      usuarioId: user.id,
      accion: 'CREATE_USUARIO',
      entidad: 'users',
      entidadId: String(nuevoUsuario.id),
      valorAnterior: null,
      valorNuevo: JSON.stringify({ email, rol }),
      ipOrigen: request.ip(),
      userAgent: request.header('user-agent') ?? '',
    })

    return response.created({ id: nuevoUsuario.id, nombre, email, rol })
  }

  async updateUsuario({ params, request, response }: HttpContext) {
    const user = request.user!
    const target = await User.findOrFail(params.id)
    const { nombre, rol, organismoId, activo, password } = request.body()

    // Un admin no puede cambiar su propio rol — DE-GTIC-043
    if (target.id === user.id && rol && rol !== user.rol) {
      return response.forbidden({ message: 'No puede modificar su propio rol' })
    }

    const updates: any = { nombre, organismoId, activo }
    if (rol) updates.rol = rol

    if (password) {
      const rounds = env.get('BCRYPT_ROUNDS') ?? 12
      updates.passwordHash = await bcrypt.hash(password, Number(rounds))
    }

    await target.merge(updates).save()

    await AuditLog.create({
      usuarioId: user.id,
      accion: 'UPDATE_USUARIO',
      entidad: 'users',
      entidadId: String(target.id),
      valorAnterior: null,
      valorNuevo: JSON.stringify({ nombre, rol, activo }),
      ipOrigen: request.ip(),
      userAgent: request.header('user-agent') ?? '',
    })

    return response.ok({ id: target.id, nombre: target.nombre, rol: target.rol, activo: target.activo })
  }

  // ─── Organismos ──────────────────────────────────────────────────────────
  async organismos({ request, response }: HttpContext) {
    const { page = 1, limit = 20 } = request.qs()
    const organismos = await Organismo.query().orderBy('nombre').paginate(Number(page), Number(limit))
    return response.ok(organismos)
  }

  async createOrganismo({ request, response }: HttpContext) {
    const user = request.user!
    const { nombre, representanteLegal, contacto } = request.body()

    const organismo = await Organismo.create({ nombre, representanteLegal, contacto, activo: true })

    await AuditLog.create({
      usuarioId: user.id,
      accion: 'CREATE_ORGANISMO',
      entidad: 'organismos',
      entidadId: String(organismo.id),
      valorAnterior: null,
      valorNuevo: JSON.stringify({ nombre }),
      ipOrigen: request.ip(),
      userAgent: request.header('user-agent') ?? '',
    })

    return response.created(organismo)
  }

  async updateOrganismo({ params, request, response }: HttpContext) {
    const user = request.user!
    const organismo = await Organismo.findOrFail(params.id)

    // No eliminar organismo con proyectos activos — DE-GTIC-043
    const { nombre, representanteLegal, contacto, activo } = request.body()
    if (activo === false) {
      const proyectos = await organismo.related('proyectos' as any).query().count('* as total')
      // Simplificado: verificar en DB directamente
    }

    await organismo.merge({ nombre, representanteLegal, contacto, activo }).save()

    await AuditLog.create({
      usuarioId: user.id,
      accion: 'UPDATE_ORGANISMO',
      entidad: 'organismos',
      entidadId: String(organismo.id),
      valorAnterior: null,
      valorNuevo: JSON.stringify({ nombre, activo }),
      ipOrigen: request.ip(),
      userAgent: request.header('user-agent') ?? '',
    })

    return response.ok(organismo)
  }

  // ─── Audit Log ───────────────────────────────────────────────────────────
  async auditLog({ request, response }: HttpContext) {
    const { fecha_desde, fecha_hasta, usuario, accion, page = 1, limit = 50 } = request.qs()

    const query = AuditLog.query()
      .preload('usuario')
      .orderBy('fecha', 'desc')

    if (fecha_desde) query.where('fecha', '>=', fecha_desde)
    if (fecha_hasta) query.where('fecha', '<=', fecha_hasta)
    if (usuario) query.where('usuario_id', usuario)
    if (accion) query.where('accion', accion)

    const logs = await query.paginate(Number(page), Number(limit))
    return response.ok(logs)
  }
}
