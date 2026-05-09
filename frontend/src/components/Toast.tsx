import { useEffect, useState } from 'react'
import { CheckCircle, XCircle, AlertCircle, X } from 'lucide-react'

export type ToastType = 'success' | 'error' | 'warning'

interface ToastProps {
  message: string
  type: ToastType
  onClose: () => void
  duration?: number
}

const ICONS = {
  success: <CheckCircle size={18} className="text-green-600" />,
  error: <XCircle size={18} className="text-red-600" />,
  warning: <AlertCircle size={18} className="text-yellow-600" />,
}

const BG = {
  success: 'border-green-200 bg-green-50',
  error: 'border-red-200 bg-red-50',
  warning: 'border-yellow-200 bg-yellow-50',
}

export function Toast({ message, type, onClose, duration = 4000 }: ToastProps) {
  useEffect(() => {
    const t = setTimeout(onClose, duration)
    return () => clearTimeout(t)
  }, [onClose, duration])

  return (
    <div className={`flex items-start gap-3 p-4 rounded-xl border shadow-lg min-w-80 max-w-sm ${BG[type]}`}>
      <span className="flex-shrink-0 mt-0.5">{ICONS[type]}</span>
      <p className="flex-1 text-sm text-gray-800">{message}</p>
      <button onClick={onClose} className="flex-shrink-0 text-gray-400 hover:text-gray-600">
        <X size={14} />
      </button>
    </div>
  )
}

// Simple global toast state
interface ToastItem {
  id: string
  message: string
  type: ToastType
}

let listeners: ((toasts: ToastItem[]) => void)[] = []
let toasts: ToastItem[] = []

function notify() {
  listeners.forEach((l) => l([...toasts]))
}

export function showToast(message: string, type: ToastType = 'success') {
  const id = Math.random().toString(36).slice(2)
  toasts = [...toasts, { id, message, type }]
  notify()
  return id
}

function removeToast(id: string) {
  toasts = toasts.filter((t) => t.id !== id)
  notify()
}

export function ToastContainer() {
  const [items, setItems] = useState<ToastItem[]>([])

  useEffect(() => {
    listeners.push(setItems)
    return () => {
      listeners = listeners.filter((l) => l !== setItems)
    }
  }, [])

  return (
    <div className="fixed bottom-4 right-4 flex flex-col gap-2 z-[100]">
      {items.map((t) => (
        <Toast key={t.id} message={t.message} type={t.type} onClose={() => removeToast(t.id)} />
      ))}
    </div>
  )
}
