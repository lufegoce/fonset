import { describe, it, expect } from 'vitest'
import { formatCOP, formatDate } from '@/utils/format'

describe('formatCOP', () => {
  it('formatea valores en pesos colombianos', () => {
    const result = formatCOP(12_400_000_000)
    expect(result).toContain('12')
    expect(result).toContain('400')
  })

  it('retorna — para null', () => {
    expect(formatCOP(null)).toBe('—')
  })

  it('retorna — para undefined', () => {
    expect(formatCOP(undefined)).toBe('—')
  })

  it('formatea cero correctamente', () => {
    const result = formatCOP(0)
    expect(result).toContain('0')
  })
})

describe('formatDate', () => {
  it('retorna — para null', () => {
    expect(formatDate(null)).toBe('—')
  })

  it('formatea fecha ISO correctamente', () => {
    const result = formatDate('2026-01-15T00:00:00.000Z')
    expect(result).toBeTruthy()
    expect(result).not.toBe('—')
  })
})
