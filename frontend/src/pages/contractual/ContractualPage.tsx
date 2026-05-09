import { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, ExternalLink } from 'lucide-react'
import api from '@/services/api'
import type { Proyecto } from '@/types'
import Badge from '@/components/Badge'
import StatusTimeline from '@/components/StatusTimeline'
import { formatCOP, formatDate } from '@/utils/format'
import { showToast } from '@/components/Toast'

export default function ContractualPage() {
  const { proyectoId } = useParams<{ proyectoId: string }>()
  const qc = useQueryClient()

  const [numeroSecop, setNumeroSecop] = useState('')
  const [linkSecop, setLinkSecop] = useState('')
  const [valorContratado, setValorContratado] = useState<number | ''>('')
  const [fechaContrato, setFechaContrato] = useState('')

  const { data, isLoading } = useQuery({
    queryKey: ['contractual', proyectoId],
    queryFn: () => api.get(`/contractual/${proyectoId}`).then(r => r.data),
  })

  const { data: timeline } = useQuery({
    queryKey: ['proyecto-timeline', proyectoId],
    queryFn: () => api.get(`/proyectos/${proyectoId}/timeline`).then(r => r.data),
  })

  const vincularMutation = useMutation({
    mutationFn: (payload: any) => api.post(`/contractual/${proyectoId}/vincular-secop`, payload),
    onSuccess: () => {
      showToast('Contrato SECOP vinculado', 'success')
      qc.invalidateQueries({ queryKey: ['contractual', proyectoId] })
    },
    onError: (err: any) => showToast(err.response?.data?.message ?? 'Error', 'error'),
  })

  const actaMutation = useMutation({
    mutationFn: (payload: any) => api.post(`/contractual/${proyectoId}/acta-entrega`, payload),
    onSuccess: () => {
      showToast('Acta de entrega registrada', 'success')
      qc.invalidateQueries({ queryKey: ['contractual', proyectoId] })
    },
    onError: (err: any) => showToast(err.response?.data?.message ?? 'Error', 'error'),
  })

  if (isLoading) {
    return <div className="flex items-center justify-center h-64 text-gray-400">Cargando...</div>
  }

  const { proyecto, contrato, bienesConEjecucion = [] } = data ?? {}

  const handleVincular = () => {
    vincularMutation.mutate({ numeroSecop, linkSecop, valorContratado, fechaContrato })
  }

  const handleActaEntrega = () => {
    const items = bienesConEjecucion
      .filter((b: any) => b.estadoItem !== 'ENTREGADO')
      .map((b: any) => ({
        bienServicioId: b.id,
        cantidadEntregada: b.cantidad - b.cantidadEntregada,
      }))
    actaMutation.mutate({ items, archivoPdfUrl: `acta_${Date.now()}.pdf` })
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Link to="/proyectos" className="text-gray-500 hover:text-gray-700">
          <ArrowLeft size={20} />
        </Link>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-gray-900">{proyecto?.nombre}</h1>
            <Badge status={proyecto?.estado} />
          </div>
          <p className="text-sm text-gray-500">{proyecto?.organismo?.nombre}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Panel izquierdo */}
        <div className="space-y-4">
          <div className="card">
            <h2 className="text-sm font-semibold mb-3">Valores</h2>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-gray-500">Viabilizado</dt>
                <dd className="font-semibold text-green-700">{formatCOP(proyecto?.valorViabilizado)}</dd>
              </div>
              {contrato && (
                <div className="flex justify-between">
                  <dt className="text-gray-500">Contratado</dt>
                  <dd className="font-semibold text-primary">{formatCOP(contrato.valorContratado)}</dd>
                </div>
              )}
            </dl>
            {contrato && (
              <div className="mt-3 pt-3 border-t border-gray-100">
                <p className="text-xs text-gray-500">N° SECOP</p>
                <p className="font-mono text-sm font-semibold">{contrato.numeroSecop}</p>
                {contrato.linkSecop && (
                  <a href={contrato.linkSecop} target="_blank" rel="noreferrer"
                    className="text-xs text-primary flex items-center gap-1 mt-1 hover:underline">
                    Ver en SECOP <ExternalLink size={12} />
                  </a>
                )}
              </div>
            )}
          </div>

          <div className="card">
            <h2 className="text-sm font-semibold mb-3">Ciclo de Vida</h2>
            {timeline && <StatusTimeline steps={timeline} />}
          </div>
        </div>

        {/* Panel derecho */}
        <div className="lg:col-span-2 space-y-4">
          {/* Vincular SECOP */}
          {proyecto?.estado === 'COMITE' && !contrato && (
            <div className="card">
              <h2 className="text-base font-semibold mb-4">Vincular Proceso SECOP</h2>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">N° Proceso SECOP *</label>
                  <input className="input-field" value={numeroSecop} onChange={e => setNumeroSecop(e.target.value)} placeholder="SECOP-XXX-2026" />
                </div>
                <div>
                  <label className="label">Fecha del Contrato *</label>
                  <input type="date" className="input-field" value={fechaContrato} onChange={e => setFechaContrato(e.target.value)} />
                </div>
                <div>
                  <label className="label">Valor Contratado (COP) *</label>
                  <input type="number" className="input-field" value={valorContratado} onChange={e => setValorContratado(Number(e.target.value) || '')}
                    max={proyecto?.valorViabilizado ?? 0} />
                  <p className="text-xs text-gray-400 mt-1">Máx: {formatCOP(proyecto?.valorViabilizado)}</p>
                </div>
                <div>
                  <label className="label">Link SECOP (opcional)</label>
                  <input className="input-field" value={linkSecop} onChange={e => setLinkSecop(e.target.value)} placeholder="https://secop.gov.co/..." />
                </div>
              </div>
              <button
                onClick={handleVincular}
                disabled={!numeroSecop || !fechaContrato || !valorContratado || vincularMutation.isPending}
                className="btn-primary mt-4"
              >
                {vincularMutation.isPending ? 'Vinculando...' : 'Vincular Contrato SECOP'}
              </button>
            </div>
          )}

          {/* Tabla de bienes con ejecución */}
          {bienesConEjecucion.length > 0 && (
            <div className="card p-0 overflow-hidden">
              <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
                <h2 className="font-semibold">Seguimiento de Ítems</h2>
                {proyecto?.estado === 'CONTRATADO' && (
                  <button
                    onClick={handleActaEntrega}
                    disabled={actaMutation.isPending}
                    className="btn-primary text-sm"
                  >
                    {actaMutation.isPending ? 'Registrando...' : 'Registrar Acta de Entrega'}
                  </button>
                )}
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr>
                      <th className="table-th">Bien / Servicio</th>
                      <th className="table-th text-right">Total</th>
                      <th className="table-th text-right">Entregado</th>
                      <th className="table-th w-32">Ejecución</th>
                      <th className="table-th">Estado</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bienesConEjecucion.map((b: any) => (
                      <tr key={b.id} className="hover:bg-gray-50">
                        <td className="table-td">
                          <p className="font-medium">{b.categoria}</p>
                          <p className="text-xs text-gray-500">{b.necesidadGeneral}</p>
                        </td>
                        <td className="table-td text-right tabular-nums">{b.cantidad}</td>
                        <td className="table-td text-right tabular-nums">{b.cantidadEntregada}</td>
                        <td className="table-td">
                          <div className="flex items-center gap-2">
                            <div className="flex-1 h-1.5 bg-gray-200 rounded-full">
                              <div
                                className="h-full rounded-full bg-primary"
                                style={{ width: `${b.pctEjecucion}%` }}
                              />
                            </div>
                            <span className="text-xs w-8 text-right">{b.pctEjecucion}%</span>
                          </div>
                        </td>
                        <td className="table-td">
                          <span className={`px-2 py-0.5 rounded-full text-xs font-medium
                            ${b.estadoItem === 'ENTREGADO' ? 'bg-green-100 text-green-700' :
                              b.estadoItem === 'PARCIAL' ? 'bg-yellow-100 text-yellow-700' :
                              'bg-gray-100 text-gray-600'}`}>
                            {b.estadoItem}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {proyecto?.estado === 'ENTREGADO' && (
            <div className="card text-center bg-green-50 border border-green-200">
              <p className="text-green-700 font-medium">✅ Proyecto completamente entregado</p>
              <p className="text-sm text-green-600 mt-1">Todos los ítems han sido entregados satisfactoriamente</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
