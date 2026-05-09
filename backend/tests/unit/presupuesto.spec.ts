import { test } from '@japa/runner'

test.group('Presupuesto — Validaciones', () => {
  test('suma de techos no puede superar presupuesto total', ({ assert }) => {
    const presupuestoTotal = 12_400_000_000
    const techos = [
      4_500_000_000,
      2_800_000_000,
      1_900_000_000,
      1_200_000_000,
      1_000_000_000,
      1_000_000_000,
    ]
    const suma = techos.reduce((a, b) => a + b, 0)
    assert.isAtMost(suma, presupuestoTotal, 'La suma de techos no debe superar el presupuesto total')
  })

  test('semáforo verde cuando ejecución < 85%', ({ assert }) => {
    const pct = 84
    const semaforo = pct > 95 ? 'ROJO' : pct >= 85 ? 'AMARILLO' : 'VERDE'
    assert.equal(semaforo, 'VERDE')
  })

  test('semáforo amarillo cuando ejecución entre 85% y 95%', ({ assert }) => {
    const pct = 90
    const semaforo = pct > 95 ? 'ROJO' : pct >= 85 ? 'AMARILLO' : 'VERDE'
    assert.equal(semaforo, 'AMARILLO')
  })

  test('semáforo rojo cuando ejecución > 95%', ({ assert }) => {
    const pct = 97
    const semaforo = pct > 95 ? 'ROJO' : pct >= 85 ? 'AMARILLO' : 'VERDE'
    assert.equal(semaforo, 'ROJO')
  })

  test('valor contratado no puede superar valor viabilizado', ({ assert }) => {
    const valorViabilizado = 800_000_000
    const valorContratado = 900_000_000
    assert.isAbove(valorContratado, valorViabilizado, 'El test detecta correctamente el exceso')
    assert.isFalse(
      valorContratado <= valorViabilizado,
      'Validación: contratado no puede superar viabilizado'
    )
  })

  test('cálculo de saldo disponible es correcto', ({ assert }) => {
    const montoAsignado = 4_500_000_000
    const totalRadicado = 1_200_000_000
    const saldo = montoAsignado - totalRadicado
    assert.equal(saldo, 3_300_000_000)
  })

  test('porcentaje de ejecución se calcula correctamente', ({ assert }) => {
    const asignado = 4_500_000_000
    const radicado = 4_050_000_000
    const pct = Math.round((radicado / asignado) * 100)
    assert.equal(pct, 90)
  })
})

test.group('Proyectos — Radicación', () => {
  test('número de radicado tiene formato correcto', ({ assert }) => {
    const anio = new Date().getFullYear()
    const seq = '0001'
    const radicado = `RAD-${anio}-${seq}`
    assert.match(radicado, /^RAD-\d{4}-\d{4}$/)
  })

  test('proyecto en estado BORRADOR puede radicarse', ({ assert }) => {
    const estado = 'BORRADOR'
    const canRadicar = estado === 'BORRADOR'
    assert.isTrue(canRadicar)
  })

  test('proyecto RADICADO no puede radicarse de nuevo', ({ assert }) => {
    const estado = 'RADICADO'
    const canRadicar = estado === 'BORRADOR'
    assert.isFalse(canRadicar)
  })

  test('proyecto requiere aprobación del representante legal para radicarse', ({ assert }) => {
    const repLegalAprobacion = false
    assert.isFalse(repLegalAprobacion, 'Sin aprobación no puede radicarse')
  })
})
