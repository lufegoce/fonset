import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Upload, RefreshCw } from 'lucide-react'
import api from '@/services/api'
import type { DashboardData, VigenciaFiscal } from '@/types'
import SemaforoBar from '@/components/SemaforoBar'
import { formatCOP, formatDate } from '@/utils/format'
import { showToast } from '@/components/Toast'

export default function PresupuestoPage() {
  const qc = useQueryClient()
  const [activeTab, setActiveTab] = useState<'dashboard' | 'setup' | 'importaciones'>('dashboard')
  const [vigenciaId, setVigenciaId] = useState<number | ''>('')

  const { data: vigencias = [] } = useQuery<VigenciaFiscal[]>({
    queryKey: ['vigencias'],
    queryFn: () => api.get('/catalogos/vigencias').then(r => r.data),
  })

  const { data: dashboard, isLoading } = useQuery<DashboardData>({
    queryKey: ['presupuesto-dashboard', vigenciaId],
    queryFn: () => api.get(`/presupuesto/dashboard${vigenciaId ? `?vigenciaId=${vigenciaId}` : ''}`).then(r => r.data),
    refetchInterval: 30_000,
  })

  const { data: importaciones } = useQuery({
    queryKey: ['importaciones'],
    queryFn: () => api.get('/presupuesto/importaciones').then(r => r.data),
    enabled: activeTab === 'importaciones',
  })

  const importarMutation = useMutation({
    mutationFn: (vId: number) => api.post('/presupuesto/importar-sap', { vigenciaId: vId }),
    onSuccess: () => {
      showToast('Importación SAP iniciada', 'success')
      qc.invalidateQueries({ queryKey: ['importaciones'] })
    },
    onError: () => showToast('Error en la importación', 'error'),
  })

  const distribución = dashboard?.distribución ?? []
  const totales = dashboard?.totales

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Gestión Presupuestal</h1>
          <p className="text-sm text-gray-500">Distribución de techos FONSET y control de ejecución</p>
        </div>
        <select
          className="input-field w-40"
          value={vigenciaId}
          onChange={(e) => setVigenciaId(Number(e.target.value) || '')}
        >
          <option value="">Vigencia activa</option>
          {vigencias.map((v) => <option key={v.id} value={v.id}>{v.anio}</option>)}
        </select>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-200">
        {(['dashboard', 'importaciones'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors capitalize
              ${activeTab === tab
                ? 'border-primary text-primary'
                : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
          >
            {tab === 'dashboard' ? 'Distribución' : 'Importaciones SAP'}
          </button>
        ))}
      </div>

      {/* Dashboard tab */}
      {activeTab === 'dashboard' && (
        <div className="space-y-6">
          {/* Totales */}
          {totales && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: 'Presupuesto Total', value: totales.techoTotal, color: '#185FA5' },
                { label: 'Total Radicado', value: totales.totalRadicado, color: '#0C447C' },
                { label: 'Total Viabilizado', value: totales.totalViabilizado, color: '#0F6E56' },
                { label: 'Total Contratado', value: totales.totalContratado, color: '#166534' },
              ].map((m) => (
                <div key={m.label} className="card">
                  <p className="text-xs text-gray-500">{m.label}</p>
                  <p className="text-lg font-bold mt-1 tabular-nums" style={{ color: m.color }}>
                    {formatCOP(m.value)}
                  </p>
                </div>
              ))}
            </div>
          )}

          {/* Tabla de distribución */}
          <div className="card p-0 overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <h2 className="font-semibold text-gray-800">Distribución por Organismo</h2>
              <p className="text-xs text-gray-400">
                🟢 &lt;85% · 🟡 85-95% · 🔴 &gt;95%
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr>
                    <th className="table-th">Organismo</th>
                    <th className="table-th text-right">Techo Asignado</th>
                    <th className="table-th text-right">Radicado</th>
                    <th className="table-th text-right">Viabilizado</th>
                    <th className="table-th text-right">Contratado</th>
                    <th className="table-th text-right">Saldo</th>
                    <th className="table-th w-40">Ejecución</th>
                  </tr>
                </thead>
                <tbody>
                  {isLoading ? (
                    [...Array(6)].map((_, i) => (
                      <tr key={i}>{[...Array(7)].map((_, j) => (
                        <td key={j} className="table-td"><div className="h-4 bg-gray-200 rounded animate-pulse" /></td>
                      ))}</tr>
                    ))
                  ) : distribución.map((item) => (
                    <tr key={item.organismoId} className="hover:bg-gray-50">
                      <td className="table-td font-medium">
                        {item.organismo.length > 30 ? item.organismo.slice(0, 30) + '…' : item.organismo}
                      </td>
                      <td className="table-td text-right tabular-nums">{formatCOP(item.montoAsignado)}</td>
                      <td className="table-td text-right tabular-nums">{formatCOP(item.totalRadicado)}</td>
                      <td className="table-td text-right tabular-nums">{formatCOP(item.totalViabilizado)}</td>
                      <td className="table-td text-right tabular-nums">{formatCOP(item.totalContratado)}</td>
                      <td className={`table-td text-right tabular-nums font-medium ${item.saldoDisponible < 0 ? 'text-red-600' : 'text-green-700'}`}>
                        {formatCOP(item.saldoDisponible)}
                      </td>
                      <td className="table-td"><SemaforoBar pct={item.pctEjecucion} /></td>
                    </tr>
                  ))}
                </tbody>
                {totales && (
                  <tfoot>
                    <tr className="bg-gray-50 font-semibold">
                      <td className="table-td">TOTAL</td>
                      <td className="table-td text-right tabular-nums">{formatCOP(totales.techoTotal)}</td>
                      <td className="table-td text-right tabular-nums">{formatCOP(totales.totalRadicado)}</td>
                      <td className="table-td text-right tabular-nums">{formatCOP(totales.totalViabilizado)}</td>
                      <td className="table-td text-right tabular-nums">{formatCOP(totales.totalContratado)}</td>
                      <td className="table-td text-right tabular-nums">{formatCOP(totales.techoTotal - totales.totalRadicado)}</td>
                      <td className="table-td">
                        <SemaforoBar pct={totales.techoTotal ? Math.round((totales.totalRadicado / totales.techoTotal) * 100) : 0} />
                      </td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Importaciones tab */}
      {activeTab === 'importaciones' && (
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <select
              className="input-field w-40"
              value={vigenciaId}
              onChange={(e) => setVigenciaId(Number(e.target.value) || '')}
            >
              <option value="">Seleccionar vigencia</option>
              {vigencias.map((v) => <option key={v.id} value={v.id}>{v.anio}</option>)}
            </select>
            <button
              className="btn-primary flex items-center gap-2"
              disabled={!vigenciaId || importarMutation.isPending}
              onClick={() => importarMutation.mutate(Number(vigenciaId))}
            >
              <Upload size={16} />
              {importarMutation.isPending ? 'Procesando...' : 'Importar SAP'}
            </button>
          </div>

          <div className="card p-0 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100">
              <h2 className="font-semibold">Historial de Importaciones</h2>
            </div>
            <table className="w-full text-sm">
              <thead>
                <tr>
                  <th className="table-th">Fecha</th>
                  <th className="table-th">Usuario</th>
                  <th className="table-th">Archivo</th>
                  <th className="table-th text-right">Registros</th>
                  <th className="table-th">Estado</th>
                </tr>
              </thead>
              <tbody>
                {importaciones?.data?.map((imp: any) => (
                  <tr key={imp.id}>
                    <td className="table-td">{formatDate(imp.fecha)}</td>
                    <td className="table-td">{imp.usuario?.nombre ?? '—'}</td>
                    <td className="table-td font-mono text-xs">{imp.archivo}</td>
                    <td className="table-td text-right">{imp.registros}</td>
                    <td className="table-td">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium
                        ${imp.estado === 'COMPLETADO' ? 'bg-green-100 text-green-700' :
                          imp.estado === 'ERROR' ? 'bg-red-100 text-red-700' :
                          'bg-yellow-100 text-yellow-700'}`}>
                        {imp.estado}
                      </span>
                    </td>
                  </tr>
                ))}
                {!importaciones?.data?.length && (
                  <tr>
                    <td colSpan={5} className="table-td text-center text-gray-400 py-8">
                      Sin importaciones registradas
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
