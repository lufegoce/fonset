import { useParams, Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, ExternalLink } from 'lucide-react'
import api from '@/services/api'
import type { Proyecto } from '@/types'
import Badge from '@/components/Badge'
import StatusTimeline from '@/components/StatusTimeline'
import { formatCOP, formatDate } from '@/utils/format'

export default function ProyectoDetallePage() {
  const { id } = useParams<{ id: string }>()

  const { data: proyecto, isLoading } = useQuery<Proyecto>({
    queryKey: ['proyecto', id],
    queryFn: () => api.get(`/proyectos/${id}`).then((r) => r.data),
  })

  const { data: timeline } = useQuery({
    queryKey: ['proyecto-timeline', id],
    queryFn: () => api.get(`/proyectos/${id}/timeline`).then((r) => r.data),
    enabled: !!id,
  })

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64 text-gray-400">
        Cargando proyecto...
      </div>
    )
  }

  if (!proyecto) return <div className="text-center text-gray-500 py-20">Proyecto no encontrado</div>

  const comunas = Array.isArray(proyecto.comunas)
    ? proyecto.comunas
    : JSON.parse(proyecto.comunas as unknown as string ?? '[]')

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-start gap-4">
        <Link to="/proyectos" className="text-gray-500 hover:text-gray-700 mt-1">
          <ArrowLeft size={20} />
        </Link>
        <div className="flex-1">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-xl font-bold text-gray-900">{proyecto.nombre}</h1>
            <Badge status={proyecto.estado} />
          </div>
          <p className="text-sm text-gray-500 mt-1">
            {proyecto.numeroRadicado && <span className="font-mono mr-3">{proyecto.numeroRadicado}</span>}
            {proyecto.organismo?.nombre}
          </p>
        </div>
        <div className="flex gap-2">
          {['RADICADO', 'VIABLE_TECNICO', 'VIABLE_FINANCIERO'].includes(proyecto.estado) && (
            <Link to={`/viabilizacion/${proyecto.id}`} className="btn-secondary text-sm">
              Viabilizar
            </Link>
          )}
          {['COMITE', 'CONTRATADO'].includes(proyecto.estado) && (
            <Link to={`/contractual/${proyecto.id}`} className="btn-secondary text-sm">
              Contractual
            </Link>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main info */}
        <div className="lg:col-span-2 space-y-6">
          {/* Datos generales */}
          <div className="card">
            <h2 className="text-base font-semibold mb-4">Datos del Proyecto</h2>
            <dl className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <dt className="text-gray-500">Organismo</dt>
                <dd className="font-medium">{proyecto.organismo?.nombre}</dd>
              </div>
              <div>
                <dt className="text-gray-500">Vigencia Fiscal</dt>
                <dd className="font-medium">{proyecto.vigencia?.anio}</dd>
              </div>
              <div>
                <dt className="text-gray-500">Fecha de Registro</dt>
                <dd>{formatDate(proyecto.fechaRegistro)}</dd>
              </div>
              <div>
                <dt className="text-gray-500">Fecha de Radicación</dt>
                <dd>{formatDate(proyecto.fechaRadicacion)}</dd>
              </div>
              <div>
                <dt className="text-gray-500">Valor Solicitado</dt>
                <dd className="font-bold text-primary">{formatCOP(proyecto.valorSolicitado)}</dd>
              </div>
              <div>
                <dt className="text-gray-500">Valor Viabilizado</dt>
                <dd className="font-bold text-green-700">{formatCOP(proyecto.valorViabilizado)}</dd>
              </div>
              <div>
                <dt className="text-gray-500">Valor Contratado</dt>
                <dd className="font-bold">{formatCOP(proyecto.valorContratado)}</dd>
              </div>
              <div>
                <dt className="text-gray-500">Comunas</dt>
                <dd>{comunas.length === 16 ? 'Todas las comunas' : comunas.join(', ') || '—'}</dd>
              </div>
            </dl>
          </div>

          {/* Líneas PISCC */}
          {proyecto.lineas && proyecto.lineas.length > 0 && (
            <div className="card">
              <h2 className="text-base font-semibold mb-3">Líneas PISCC</h2>
              <div className="space-y-2">
                {proyecto.lineas.map((l) => (
                  <div key={l.id} className="flex items-start gap-2 text-sm">
                    <span className="w-5 h-5 rounded-full bg-primary text-white flex items-center justify-center text-xs flex-shrink-0">
                      {l.numero}
                    </span>
                    <span>{l.nombre}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Bienes y servicios */}
          {proyecto.bienesServicios && proyecto.bienesServicios.length > 0 && (
            <div className="card p-0 overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-100">
                <h2 className="text-base font-semibold">Bienes y Servicios</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr>
                      <th className="table-th">Categoría</th>
                      <th className="table-th">Necesidad General</th>
                      <th className="table-th text-right">V. Unitario</th>
                      <th className="table-th text-right">Cantidad</th>
                      <th className="table-th text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {proyecto.bienesServicios.map((bs, i) => (
                      <tr key={i}>
                        <td className="table-td">{bs.categoria}</td>
                        <td className="table-td text-xs">{bs.necesidadGeneral}</td>
                        <td className="table-td text-right tabular-nums text-xs">{formatCOP(bs.valorUnitario)}</td>
                        <td className="table-td text-right tabular-nums">{bs.cantidad}</td>
                        <td className="table-td text-right tabular-nums font-medium">{formatCOP(bs.total)}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="bg-gray-50">
                      <td colSpan={4} className="table-td font-semibold">Total Solicitado</td>
                      <td className="table-td text-right font-bold text-primary tabular-nums">
                        {formatCOP(proyecto.valorSolicitado)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Timeline */}
        <div className="space-y-6">
          <div className="card">
            <h2 className="text-base font-semibold mb-4">Ciclo de Vida</h2>
            {timeline ? (
              <StatusTimeline steps={timeline} />
            ) : (
              <p className="text-sm text-gray-400">Cargando...</p>
            )}
          </div>

          {proyecto.estado === 'BORRADOR' && (
            <div className="card border-2 border-dashed border-gray-200">
              <p className="text-sm text-gray-500 text-center">
                Este proyecto está en borrador.<br />
                Complete y radique para iniciar el proceso de viabilización.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
