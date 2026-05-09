import { Check } from 'lucide-react'

interface Step {
  label: string
  description?: string
}

interface Props {
  steps: Step[]
  current: number
}

export default function WizardStepper({ steps, current }: Props) {
  return (
    <nav aria-label="Progreso del formulario" className="flex items-center">
      {steps.map((step, index) => {
        const isDone = index < current
        const isActive = index === current
        const stepNumber = index + 1

        return (
          <div key={index} className="flex items-center flex-1 last:flex-none">
            <div className="flex flex-col items-center gap-1">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold transition-all
                  ${isDone ? 'bg-primary text-white' :
                    isActive ? 'bg-primary text-white ring-4 ring-blue-100' :
                    'bg-gray-200 text-gray-500'}`}
              >
                {isDone ? <Check size={14} /> : stepNumber}
              </div>
              <span className={`text-xs text-center hidden sm:block ${isActive ? 'text-primary font-medium' : 'text-gray-500'}`}>
                {step.label}
              </span>
            </div>
            {index < steps.length - 1 && (
              <div className={`flex-1 h-0.5 mx-2 mb-5 transition-all ${isDone ? 'bg-primary' : 'bg-gray-200'}`} />
            )}
          </div>
        )
      })}
    </nav>
  )
}
