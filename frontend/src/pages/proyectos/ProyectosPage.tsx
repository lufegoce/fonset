import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Plus, Filter, Download, Search } from 'lucide-react'
import api from '@/services/api'
import type { PaginatedResponse, Proyecto, ProyectoEstado } from '@/types'
import Badge from '@/components/Badge'
import { formatCOP, formatDate } from '@/utils/format'

const ESTADOS: ProyectoEstado[] = [
  'BORRADOR', 'RADICADO', 'VIABLE_TECNICO', 'VIABLE_FINANCIERO',
  'COMITE', 'CONTRATADO', 'ENTREGADO', 'DEVUELTO',
]

export default function ProyectosPage() {
  const [page, setPage] = useState(1)
  const [estado, setEstado] = useState('')
  const [search, setSearch] = useState('')

  const { data, isLoading } = useQuery<PaginatedResponse<Proyecto>>({
    queryKey: ['proyectos', page, estado],
    queryFn: () => {
      const params = new URLSearchParams({ page: String(page), limit: '20' })
      if (estado) params.set('estado', estado)
      return api.get(`/proyectos?${params}`).then((r) => r.data)
    },
  })

  const proyectos = data?.data ?? []
  const meta = data?.meta

  const filtered = search
    ? proyectos.filter(
        (p) =>
          p.nombre.toLowerCase().includes(search.toLowerCase()) ||
          p.numeroRadicado?.toLowerCase().includes(search.toLowerCase())
      )
    : proyectos

  const handleExport = async () => {
    const res = await api.get('/reportes/export/excel', { responseType: 'blob' })
    const url = URL.createObjectURL(res.data)
    const a = document.createElement('a')
    a.href = url
    a.download = `proyectos_fonset_${Date.now()}.xlsx`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Proyectos</h1>
          <p className="text-sm text-gray-500">Gestión del ciclo de vida de proyectos FONSET</p>
        </div>
        <div className="flex gap-2">
          <button onClick={handleExport} className="btn-secondary text-sm flex items-center gap-2">
            <Download size={16} />
            Exportar
          </button>
          <Link to="/proyectos/nuevo" className="btn-primary text-sm flex items-center gap-2">
            <Plus size={16} />
            Nuevo Proyecto
          </Link>
        </div>
      </div>

      {/* Filters */}
      <div className="card py-4">
        <div className="flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-48">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Buscar por nombre o radicado..."
              className="input-field pl-9"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="flex items-center gap-2">
            <Filter size={16} className="text-gray-400" />
            <select
              className="input-field w-48"
              value={estado}
              onChange={(e) => { setEstado(e.target.value); setPage(1) }}
            >
              <option value="">Todos los estados</option>
              {ESTADOS.map((e) => (
                <option key={e} value={e}>{e.replace(/_/g, ' ')}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="card p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr>
                <th className="table-th">N° Radicado</th>
                <th className="table-th">Proyecto</th>
                <th className="table-th">Organismo</th>
                <th className="table-th text-right">Valor Solicitado</th>
                <th className="table-th text-right">Valor Viabilizado</th>
                <th className="table-th">Estado</th>
                <th className="table-th">Fecha Radicación</th>
                <th className="table-th">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                [...Array(5)].map((_, i) => (
                  <tr key={i}>
                    {[...Array(8)].map((_, j) => (
                      <td key={j} className="table-td">
                        <div className="h-4 bg-gray-200 rounded animate-pulse" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="table-td text-center text-gray-400 py-12">
                    No se encontraron proyectos
                  </td>
                </tr>
              ) : (
                filtered.map((p) => (
                  <tr key={p.id} className="hover:bg-gray-50">
                    <td className="table-td font-mono text-xs">{p.numeroRadicado ?? '—'}</td>
                    <td className="table-td max-w-xs">
                      <Link to={`/proyectos/${p.id}`} className="text-primary hover:underline font-medium">
                        {p.nombre.length > 45 ? p.nombre.slice(0, 45) + '…' : p.nombre}
                      </Link>
                    </td>
                    <td className="table-td text-gray-500 text-xs">
                      {p.organismo?.nombre?.split(' ').slice(0, 3).join(' ') ?? '—'}
                    </td>
                    <td className="table-td text-right tabular-nums text-xs">{formatCOP(p.valorSolicitado)}</td>
                    <td className="table-td text-right tabular-nums text-xs">{formatCOP(p.valorViabilizado)}</td>
                    <td className="table-td"><Badge status={p.estado} /></td>
                    <td className="table-td text-gray-500 text-xs">{formatDate(p.fechaRadicacion)}</td>
                    <td className="table-td">
                      <div className="flex gap-1">
                        <Link
                          to={`/proyectos/${p.id}`}
                          className="text-xs text-primary hover:underline"
                        >
                          Ver
                        </Link>
                        {['VIABLE_TECNICO', 'VIABLE_FINANCIERO', 'RADICADO'].includes(p.estado) && (
                          <Link
                            to={`/viabilizacion/${p.id}`}
                            className="text-xs text-secondary hover:underline ml-2"
                          >
                            Viabilizar
                          </Link>
                        )}
                        {['COMITE', 'CONTRATADO'].includes(p.estado) && (
                          <Link
                            to={`/contractual/${p.id}`}
                            className="text-xs text-green-700 hover:underline ml-2"
                          >
                            Contractual
                          </Link>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {meta && meta.lastPage > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100">
            <p className="text-sm text-gray-500">
              {meta.total} proyectos · Página {meta.currentPage} de {meta.lastPage}
            </p>
            <div className="flex gap-1">
              <button
                onClick={() => setPage(p => p - 1)}
                disabled={page === 1}
                className="btn-secondary text-xs px-3 py-1"
              >
                Anterior
              </button>
              <button
                onClick={() => setPage(p => p + 1)}
                disabled={page === meta.lastPage}
                className="btn-secondary text-xs px-3 py-1"
              >
                Siguiente
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
