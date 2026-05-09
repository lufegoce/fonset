import { render, screen } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import Badge from '@/components/Badge'

describe('Badge — Estados de Proyecto', () => {
  it('renderiza badge RADICADO con texto correcto', () => {
    render(<Badge status="RADICADO" />)
    expect(screen.getByText('Radicado')).toBeDefined()
  })

  it('renderiza badge VIABLE_TECNICO', () => {
    render(<Badge status="VIABLE_TECNICO" />)
    expect(screen.getByText('Viable Técnico')).toBeDefined()
  })

  it('renderiza badge DEVUELTO con color correcto', () => {
    const { container } = render(<Badge status="DEVUELTO" />)
    const span = container.querySelector('span')
    expect(span?.style.backgroundColor).toBe('rgb(254, 226, 226)')
    expect(span?.style.color).toBe('rgb(153, 27, 27)')
  })

  it('renderiza badge desconocido sin error', () => {
    render(<Badge status="ESTADO_DESCONOCIDO" />)
    expect(screen.getByText('ESTADO_DESCONOCIDO')).toBeDefined()
  })
})
