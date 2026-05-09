import type { ProyectoEstado } from '@/types'

const BADGE_STYLES: Record<ProyectoEstado | string, { bg: string; text: string; label: string }> = {
  BORRADOR:          { bg: '#F3F4F6', text: '#374151',  label: 'Borrador' },
  RADICADO:          { bg: '#E6F1FB', text: '#0C447C',  label: 'Radicado' },
  VIABLE_TECNICO:    { bg: '#CCFAF1', text: '#0F6E56',  label: 'Viable Técnico' },
  VIABLE_FINANCIERO: { bg: '#EDE9FE', text: '#5B21B6',  label: 'Viable Financiero' },
  COMITE:            { bg: '#FEF3C7', text: '#92400E',  label: 'En Comité' },
  CONTRATADO:        { bg: '#DCFCE7', text: '#166534',  label: 'Contratado' },
  DEVUELTO:          { bg: '#FEE2E2', text: '#991B1B',  label: 'Devuelto' },
  ENTREGADO:         { bg: '#F1EFE8', text: '#444441',  label: 'Entregado' },
}

interface Props {
  status: ProyectoEstado | string
  className?: string
}

export default function Badge({ status, className = '' }: Props) {
  const style = BADGE_STYLES[status] ?? { bg: '#F3F4F6', text: '#374151', label: status }

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${className}`}
      style={{ backgroundColor: style.bg, color: style.text }}
    >
      {style.label}
    </span>
  )
}
