import type { ReactNode } from 'react'

interface Props {
  label: string
  value: string | number
  sub?: string
  color?: string
  icon?: ReactNode
  className?: string
}

export default function MetricCard({ label, value, sub, color = '#185FA5', icon, className = '' }: Props) {
  return (
    <div className={`card flex items-start gap-4 ${className}`}>
      {icon && (
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
          style={{ backgroundColor: `${color}15` }}
        >
          <span style={{ color }}>{icon}</span>
        </div>
      )}
      <div className="min-w-0 flex-1">
        <p className="text-sm text-gray-500 truncate">{label}</p>
        <p className="text-2xl font-bold mt-0.5 tabular-nums" style={{ color }}>
          {value}
        </p>
        {sub && <p className="text-xs text-gray-400 mt-0.5 truncate">{sub}</p>}
      </div>
    </div>
  )
}
