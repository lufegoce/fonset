interface Props {
  pct: number
  showLabel?: boolean
  className?: string
}

export default function SemaforoBar({ pct, showLabel = true, className = '' }: Props) {
  const clamped = Math.min(100, Math.max(0, pct))

  const color =
    clamped > 95 ? '#DC2626' :
    clamped >= 85 ? '#D97706' :
    '#166534'

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{ width: `${clamped}%`, backgroundColor: color }}
        />
      </div>
      {showLabel && (
        <span className="text-xs font-medium tabular-nums" style={{ color }}>
          {clamped}%
        </span>
      )}
    </div>
  )
}
