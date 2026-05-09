import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Download, BarChart2 } from 'lucide-react'
import api from '@/services/api'
import type { Proyecto, VigenciaFiscal, Organismo } from '@/types'
import Badge from '@/components/Badge'
import { formatCOP, formatDate } from '@/utils/format'

export default function ReportesPage() {
  const [organismo, setOrganismo] = useState('')
  const [vigencia, setVigencia] = useState('')
  const [generado, setGenerado] = useState(false)

  const { data: vigencias = [] } = useQuery<VigenciaFiscal[]>({
    queryKey: ['vigencias'],
    queryFn: () => api.get('/catalogos/vigencias').then(r => r.data),
  })

  const { data: organismos = [] } = useQuery<Organismo[]>({
    queryKey: ['organismos'],
    queryFn: () => api.get('/catalogos/organismos').then(r => r.data),
  })

  const { data: reporte, isLoading } = useQuery({
    queryKey: ['reporte', organismo, vigencia],
    queryFn: () => {
      const params = new URLSearchParams()
      if (organismo) params.set('organismo', organismo)
      if (vigencia) params.set('vigencia', vigencia)
      return api.get(`/reportes/rendicion-cuentas?${params}`).then(r => r.data)
    },
    enabled: generado,
  })

  const handleExportExcel = async () => {
    const params = new URLSearchParams()
    if (organismo) params.set('organismo', organismo)
    if (vigencia) params.set('vigencia', vigencia)
    const res = await api.get(`/reportes/export/excel?${params}`, { responseType: 'blob' })
    const url = URL.createObjectURL(res.data)
    const a = document.createElement('a')
    a.href = url
    a.download = `fonset_reporte_${Date.now()}.xlsx`
    a.click()
    URL.revokeObjectURL(url)
  }

  const metricas = reporte?.metricas
  const proyectos: Proyecto[] = reporte?.proyectos ?? []

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Reportes y Rendición de Cuentas</h1>
          <p className="text-sm text-gray-500">Generación de informes de ejecución FONSET</p>
        </div>
      </div>

      {/* Filtros */}
      <div className="card">
        <h2 className="text-base font-semibold mb-4">Parámetros del Reporte</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="label">Organismo</label>
            <select className="input-field" value={organismo} onChange={e => setOrganismo(e.target.value)}>
              <option value="">Todos los organismos</option>
              {organismos.map(o => <option key={o.id} value={o.id}>{o.nombre}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Vigencia Fiscal</label>
            <select className="input-field" value={vigencia} onChange={e => setVigencia(e.target.value)}>
              <option value="">Todas las vigencias</option>
              {vigencias.map(v => <option key={v.id} value={v.id}>{v.anio}</option>)}
            </select>
          </div>
          <div className="flex items-end gap-2">
            <button
              className="btn-primary flex-1 flex items-center justify-center gap-2"
              onClick={() => setGenerado(true)}
            >
              <BarChart2 size={16} />
              Generar Reporte
            </button>
            {generado && (
              <button onClick={handleExportExcel} className="btn-secondary flex items-center gap-2">
                <Download size={16} />
                Excel
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Métricas */}
      {generado && metricas && (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="card">
            <p className="text-xs text-gray-500">Total Proyectos</p>
            <p className="text-2xl font-bold text-gray-900">{metricas.totalProyectos}</p>
          </div>
          <div className="card">
            <p className="text-xs text-gray-500">Total Solicitado</p>
            <p className="text-lg font-bold text-primary">{formatCOP(metricas.totalSolicitado)}</p>
          </div>
          <div className="card">
            <p className="text-xs text-gray-500">Total Viabilizado</p>
            <p className="text-lg font-bold text-green-700">{formatCOP(metricas.totalViabilizado)}</p>
          </div>
          <div className="card">
            <p className="text-xs text-gray-500">Total Contratado</p>
            <p className="text-lg font-bold">{formatCOP(metricas.totalContratado)}</p>
          </div>
          <div className="card">
            <p className="text-xs text-gray-500">% Ejecución</p>
            <p className="text-2xl font-bold text-primary">
              {metricas.totalSolicitado > 0
                ? Math.round((metricas.totalContratado / metricas.totalSolicitado) * 100)
                : 0}%
            </p>
          </div>
        </div>
      )}

      {/* Tabla */}
      {generado && (
        <div className="card p-0 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100">
            <h2 className="font-semibold">Detalle de Proyectos</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr>
                  <th className="table-th">N° Radicado</th>
                  <th className="table-th">Proyecto</th>
                  <th className="table-th">Organismo</th>
                  <th className="table-th">Estado</th>
                  <th className="table-th text-right">Solicitado</th>
                  <th className="table-th text-right">Viabilizado</th>
                  <th className="table-th text-right">Contratado</th>
                  <th className="table-th">Radicación</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  [...Array(5)].map((_, i) => (
                    <tr key={i}>{[...Array(8)].map((_, j) => (
                      <td key={j} className="table-td"><div className="h-4 bg-gray-200 rounded animate-pulse" /></td>
                    ))}</tr>
                  ))
                ) : proyectos.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="table-td text-center text-gray-400 py-12">
                      Sin proyectos en el período seleccionado
                    </td>
                  </tr>
                ) : (
                  proyectos.map((p: any) => (
                    <tr key={p.id} className="hover:bg-gray-50">
                      <td className="table-td font-mono text-xs">{p.numero_radicado ?? '—'}</td>
                      <td className="table-td max-w-xs">
                        <span className="line-clamp-2">{p.nombre}</span>
                      </td>
                      <td className="table-td text-xs text-gray-500">{(p.organismo ?? '').split(' ').slice(0, 3).join(' ')}</td>
                      <td className="table-td"><Badge status={p.estado} /></td>
                      <td className="table-td text-right tabular-nums text-xs">{formatCOP(p.valor_solicitado)}</td>
                      <td className="table-td text-right tabular-nums text-xs">{formatCOP(p.valor_viabilizado)}</td>
                      <td className="table-td text-right tabular-nums text-xs">{formatCOP(p.valor_contratado)}</td>
                      <td className="table-td text-xs text-gray-500">{formatDate(p.fecha_radicacion)}</td>
                    </tr>
                  ))
                )}
              </tbody>
              {proyectos.length > 0 && metricas && (
                <tfoot>
                  <tr className="bg-gray-50 font-semibold">
                    <td colSpan={4} className="table-td">TOTALES</td>
                    <td className="table-td text-right tabular-nums">{formatCOP(metricas.totalSolicitado)}</td>
                    <td className="table-td text-right tabular-nums">{formatCOP(metricas.totalViabilizado)}</td>
                    <td className="table-td text-right tabular-nums">{formatCOP(metricas.totalContratado)}</td>
                    <td className="table-td" />
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
