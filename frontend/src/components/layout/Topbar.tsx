import { Menu, LogOut, Bell } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '@/stores/authStore'
import api from '@/services/api'

interface Props {
  onMenuToggle: () => void
}

export default function Topbar({ onMenuToggle }: Props) {
  const { user, logout } = useAuthStore()
  const navigate = useNavigate()

  const handleLogout = async () => {
    try {
      await api.post('/auth/logout')
    } finally {
      logout()
      navigate('/login')
    }
  }

  return (
    <header className="h-14 bg-white border-b border-fonset-border flex items-center px-4 gap-4 flex-shrink-0">
      <button
        onClick={onMenuToggle}
        className="p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 transition-colors"
        aria-label="Toggle menú"
      >
        <Menu size={20} />
      </button>

      <div className="flex-1">
        <p className="text-sm font-semibold text-gray-700">
          Alcaldía de Medellín — Secretaría de Seguridad
        </p>
      </div>

      <div className="flex items-center gap-2">
        <button className="p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 transition-colors relative">
          <Bell size={18} />
        </button>

        {user && (
          <div className="flex items-center gap-2 pl-2 border-l border-gray-200">
            <div className="text-right">
              <p className="text-xs font-medium text-gray-700">{user.nombre}</p>
              <p className="text-[10px] text-gray-400">{user.rol.replace(/_/g, ' ')}</p>
            </div>
            <button
              onClick={handleLogout}
              className="p-1.5 rounded-lg text-gray-500 hover:bg-red-50 hover:text-red-600 transition-colors"
              title="Cerrar sesión"
            >
              <LogOut size={16} />
            </button>
          </div>
        )}
      </div>
    </header>
  )
}
