import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard, FolderOpen, DollarSign, CheckSquare,
  FileText, BarChart2, Settings, ChevronLeft, ChevronRight, Shield
} from 'lucide-react'
import { useAuthStore } from '@/stores/authStore'

const NAV_ITEMS = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/proyectos', icon: FolderOpen, label: 'Proyectos' },
  { to: '/presupuesto', icon: DollarSign, label: 'Presupuesto' },
  { to: '/reportes', icon: BarChart2, label: 'Reportes' },
]

const ADMIN_ITEM = { to: '/admin', icon: Settings, label: 'Administración' }

interface Props {
  collapsed: boolean
  onToggle: () => void
}

export default function Sidebar({ collapsed, onToggle }: Props) {
  const { user } = useAuthStore()

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all group relative
     ${isActive
      ? 'bg-primary text-white shadow-sm'
      : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
    }`

  return (
    <aside
      className={`flex-shrink-0 flex flex-col bg-white border-r border-fonset-border transition-all duration-300
                  ${collapsed ? 'w-16' : 'w-64'}`}
    >
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 py-4 border-b border-fonset-border">
        <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center flex-shrink-0">
          <Shield size={16} className="text-white" />
        </div>
        {!collapsed && (
          <div className="min-w-0">
            <p className="text-sm font-bold text-primary leading-tight">FONSET</p>
            <p className="text-[10px] text-gray-500 leading-tight truncate">Secretaría de Seguridad</p>
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => (
          <div key={item.to} className="relative group">
            <NavLink to={item.to} className={linkClass}>
              <item.icon size={18} className="flex-shrink-0" />
              {!collapsed && <span className="truncate">{item.label}</span>}
            </NavLink>
            {collapsed && (
              <div className="absolute left-full top-1/2 -translate-y-1/2 ml-2 px-2 py-1 bg-gray-900 text-white text-xs rounded
                              opacity-0 group-hover:opacity-100 pointer-events-none whitespace-nowrap z-50">
                {item.label}
              </div>
            )}
          </div>
        ))}

        {user?.rol === 'ADMIN' && (
          <div className="relative group">
            <NavLink to={ADMIN_ITEM.to} className={linkClass}>
              <ADMIN_ITEM.icon size={18} className="flex-shrink-0" />
              {!collapsed && <span className="truncate">{ADMIN_ITEM.label}</span>}
            </NavLink>
            {collapsed && (
              <div className="absolute left-full top-1/2 -translate-y-1/2 ml-2 px-2 py-1 bg-gray-900 text-white text-xs rounded
                              opacity-0 group-hover:opacity-100 pointer-events-none whitespace-nowrap z-50">
                {ADMIN_ITEM.label}
              </div>
            )}
          </div>
        )}
      </nav>

      {/* User info */}
      {!collapsed && user && (
        <div className="p-3 border-t border-fonset-border">
          <div className="px-3 py-2 rounded-lg bg-gray-50">
            <p className="text-xs font-semibold text-gray-800 truncate">{user.nombre}</p>
            <p className="text-[10px] text-gray-500 truncate">{user.rol.replace(/_/g, ' ')}</p>
          </div>
        </div>
      )}

      {/* Toggle */}
      <button
        onClick={onToggle}
        className="flex items-center justify-center h-10 border-t border-fonset-border text-gray-400
                   hover:bg-gray-50 hover:text-gray-600 transition-colors"
        aria-label={collapsed ? 'Expandir menú' : 'Colapsar menú'}
      >
        {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
      </button>
    </aside>
  )
}
