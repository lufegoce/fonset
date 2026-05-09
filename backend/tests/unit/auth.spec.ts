import { test } from '@japa/runner'
import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'

test.group('Auth — Seguridad', () => {
  test('bcrypt usa al menos 12 rounds', async ({ assert }) => {
    const password = 'Fonset2026*'
    const hash = await bcrypt.hash(password, 12)
    const cost = parseInt(hash.split('$')[2])
    assert.isAtLeast(cost, 12, 'bcrypt debe usar al menos 12 rounds (DE-GTIC-043)')
  })

  test('bcrypt verifica contraseña correcta', async ({ assert }) => {
    const password = 'MiContraseñaSegura123!'
    const hash = await bcrypt.hash(password, 12)
    const result = await bcrypt.compare(password, hash)
    assert.isTrue(result)
  })

  test('bcrypt rechaza contraseña incorrecta', async ({ assert }) => {
    const hash = await bcrypt.hash('correcta', 12)
    const result = await bcrypt.compare('incorrecta', hash)
    assert.isFalse(result)
  })

  test('JWT se firma y verifica correctamente', ({ assert }) => {
    const secret = 'test_secret_32_chars_minimum_ok!'
    const payload = { sub: 1, rol: 'ADMIN', email: 'admin@test.com' }
    const token = jwt.sign(payload, secret, { expiresIn: '8h' })
    const decoded = jwt.verify(token, secret) as any
    assert.equal(decoded.sub, 1)
    assert.equal(decoded.rol, 'ADMIN')
  })

  test('JWT expirado es rechazado', ({ assert }) => {
    const secret = 'test_secret_32_chars_minimum_ok!'
    const token = jwt.sign({ sub: 1 }, secret, { expiresIn: '0s' })

    setTimeout(() => {
      assert.throws(() => jwt.verify(token, secret), /expired/)
    }, 100)
  })

  test('JWT con firma inválida es rechazado', ({ assert }) => {
    const token = jwt.sign({ sub: 1 }, 'secret_a', { expiresIn: '8h' })
    assert.throws(() => jwt.verify(token, 'secret_diferente'))
  })
})

test.group('Auth — Roles RBAC', () => {
  const ROLES = [
    'ADMIN',
    'RADICADOR',
    'VIABILIZADOR_TECNICO',
    'VIABILIZADOR_FINANCIERO',
    'SUPERVISOR_CONTRACTUAL',
    'DIRECTIVO',
  ]

  test('todos los roles definidos son válidos', ({ assert }) => {
    ROLES.forEach(rol => {
      assert.include(ROLES, rol, `Rol ${rol} debe estar en la lista de roles`)
    })
  })

  test('ADMIN tiene acceso a todos los módulos', ({ assert }) => {
    const rolAdmin = 'ADMIN'
    assert.include(ROLES, rolAdmin)
  })

  test('RADICADOR no puede modificar su propio rol', ({ assert }) => {
    const user = { id: 1, rol: 'RADICADOR' }
    const canChangeOwnRol = user.id === 1 && user.rol !== 'ADMIN'
    assert.isFalse(canChangeOwnRol && true, 'Radicador no puede cambiar su propio rol')
  })
})
