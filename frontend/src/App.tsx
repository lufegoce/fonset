import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuthStore } from '@/stores/authStore'
import MainLayout from '@/components/layout/MainLayout'
import LoginPage from '@/pages/LoginPage'
import DashboardPage from '@/pages/dashboard/DashboardPage'
import ProyectosPage from '@/pages/proyectos/ProyectosPage'
import NuevoProyectoPage from '@/pages/proyectos/NuevoProyectoPage'
import ProyectoDetallePage from '@/pages/proyectos/ProyectoDetallePage'
import PresupuestoPage from '@/pages/presupuesto/PresupuestoPage'
import ViabilizacionPage from '@/pages/viabilizacion/ViabilizacionPage'
import ContractualPage from '@/pages/contractual/ContractualPage'
import ReportesPage from '@/pages/reportes/ReportesPage'
import AdminPage from '@/pages/admin/AdminPage'
import NotFoundPage from '@/pages/NotFoundPage'

function ProtectedRoute({ children, roles }: { children: React.ReactNode; roles?: string[] }) {
  const { isAuthenticated, user } = useAuthStore()

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  if (roles && user && !roles.includes(user.rol)) {
    return <Navigate to="/dashboard" replace />
  }

  return <>{children}</>
}

export default function App() {
  const { isAuthenticated } = useAuthStore()

  return (
    <Routes>
      <Route
        path="/login"
        element={isAuthenticated ? <Navigate to="/dashboard" replace /> : <LoginPage />}
      />

      <Route
        path="/"
        element={
          <ProtectedRoute>
            <MainLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<DashboardPage />} />

        <Route path="proyectos">
          <Route index element={<ProyectosPage />} />
          <Route path="nuevo" element={<NuevoProyectoPage />} />
          <Route path=":id" element={<ProyectoDetallePage />} />
        </Route>

        <Route path="presupuesto" element={<PresupuestoPage />} />
        <Route path="viabilizacion/:proyectoId" element={<ViabilizacionPage />} />
        <Route path="contractual/:proyectoId" element={<ContractualPage />} />
        <Route path="reportes" element={<ReportesPage />} />

        <Route
          path="admin"
          element={
            <ProtectedRoute roles={['ADMIN']}>
              <AdminPage />
            </ProtectedRoute>
          }
        />
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}
