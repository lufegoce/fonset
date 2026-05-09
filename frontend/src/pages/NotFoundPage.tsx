import { Link } from 'react-router-dom'
import { Home } from 'lucide-react'

export default function NotFoundPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-fonset-bg">
      <div className="text-center">
        <p className="text-6xl font-bold text-primary">404</p>
        <h1 className="text-2xl font-semibold text-gray-800 mt-4">Página no encontrada</h1>
        <p className="text-gray-500 mt-2">La página que busca no existe.</p>
        <Link to="/dashboard" className="btn-primary inline-flex items-center gap-2 mt-6">
          <Home size={16} /> Ir al Dashboard
        </Link>
      </div>
    </div>
  )
}
