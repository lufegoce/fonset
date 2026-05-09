import { Check, Clock } from 'lucide-react'

interface TimelineStep {
  etapa: string
  label?: string
  fecha?: string | null
  estado: 'completado' | 'pendiente' | 'actual'
  datos?: unknown
}

const ETAPA_LABELS: Record<string, string> = {
  REGISTRO: 'Registro',
  RADICADO: 'Radicación',
  VIABLE_TECNICO: 'Viabilización Técnica',
  VIABLE_FINANCIERO: 'Viabilización Financiera',
  COMITE: 'Comité FONSET',
  CONTRATADO: 'Contratación SECOP',
  ENTREGADO: 'Entrega Final',
}

interface Props {
  steps: TimelineStep[]
}

export default function StatusTimeline({ steps }: Props) {
  return (
    <ol className="relative border-l-2 border-gray-200 ml-3 space-y-6">
      {steps.map((step, index) => {
        const isDone = step.estado === 'completado'
        const label = step.label ?? ETAPA_LABELS[step.etapa] ?? step.etapa

        return (
          <li key={index} className="ml-6">
            <span
              className={`absolute -left-3 flex w-6 h-6 rounded-full items-center justify-center ring-4 ring-white
                ${isDone ? 'bg-primary' : 'bg-gray-200'}`}
            >
              {isDone
                ? <Check size={12} className="text-white" />
                : <Clock size={12} className="text-gray-400" />
              }
            </span>
            <p className={`text-sm font-medium ${isDone ? 'text-gray-900' : 'text-gray-400'}`}>
              {label}
            </p>
            {step.fecha && (
              <p className="text-xs text-gray-400 mt-0.5">
                {new Date(step.fecha).toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' })}
              </p>
            )}
          </li>
        )
      })}
    </ol>
  )
}
