import { DollarSign, FolderOpen, CheckSquare, Package, TrendingUp } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts'
import { Link } from 'react-router-dom'
import api from '@/services/api'
import type { DashboardData, PaginatedResponse, Proyecto } from '@/types'
import MetricCard from '@/components/MetricCard'
import SemaforoBar from '@/components/SemaforoBar'
import Badge from '@/components/Badge'
import { formatCOP, formatDate } from '@/utils/format'

const ESTADO_COLORS: Record<string, string> = {
  BORRADOR: '#6B7280',
  RADICADO: '#0C447C',
  VIABLE_TECNICO: '#0F6E56',
  VIABLE_FINANCIERO: '#5B21B6',
  COMITE: '#92400E',
  CONTRATADO: '#166534',
  DEVUELTO: '#991B1B',
  ENTREGADO: '#444441',
}

export default function DashboardPage() {
  const { data: dashboard, isLoading: loadingDash } = useQuery<DashboardData>({
    queryKey: ['dashboard'],
    queryFn: () => api.get('/presupuesto/dashboard').then((r) => r.data),
    refetchInterval: 30_000,
  })

  const { data: proyectosRes } = useQuery<PaginatedResponse<Proyecto>>({
    queryKey: ['proyectos', 'dashboard'],
    queryFn: () => api.get('/proyectos?limit=5').then((r) => r.data),
    refetchInterval: 30_000,
  })

  const { data: reporteData } = useQuery({
    queryKey: ['reporte-estados'],
    queryFn: () => api.get('/reportes/rendicion-cuentas').then((r) => r.data),
    refetchInterval: 30_000,
  })

  const totales = dashboard?.totales
  const distribución = dashboard?.distribución ?? []
  const proyectos = proyectosRes?.data ?? []

  const estadosChart = reporteData?.metricas?.porEstado
    ? Object.entries(reporteData.metricas.porEstado).map(([estado, count]) => ({
        estado: estado.replace('_', ' '),
        count: count as number,
        color: ESTADO_COLORS[estado] ?? '#6B7280',
      }))
    : []

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard FONSET</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Vigencia {dashboard?.vigencia?.anio ?? '2026'} — Actualización en tiempo real
          </p>
        </div>
        <div className="flex gap-2">
          <Link to="/proyectos/nuevo" className="btn-primary text-sm flex items-center gap-2">
            <FolderOpen size={16} />
            Nuevo Proyecto
          </Link>
          <Link to="/reportes" className="btn-secondary text-sm flex items-center gap-2">
            <TrendingUp size={16} />
            Reportes
          </Link>
        </div>
      </div>

      {/* Metrics */}
      {loadingDash ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="card h-24 animate-pulse bg-gray-100" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricCard
            label="Techo Total FONSET"
            value={formatCOP(totales?.techoTotal ?? 0)}
            sub="Artículo 24176 — 2026"
            color="#185FA5"
            icon={<DollarSign size={18} />}
          />
          <MetricCard
            label="Total Radicado"
            value={formatCOP(totales?.totalRadicado ?? 0)}
            sub={`${totales?.techoTotal ? Math.round(((totales?.totalRadicado ?? 0) / totales.techoTotal) * 100) : 0}% del techo`}
            color="#0C447C"
            icon={<FolderOpen size={18} />}
          />
          <MetricCard
            label="Total Viabilizado"
            value={formatCOP(totales?.totalViabilizado ?? 0)}
            color="#0F6E56"
            icon={<CheckSquare size={18} />}
          />
          <MetricCard
            label="Total Contratado"
            value={formatCOP(totales?.totalContratado ?? 0)}
            color="#166534"
            icon={<Package size={18} />}
          />
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Organismos semáforo */}
        <div className="lg:col-span-2 card">
          <h2 className="text-base font-semibold text-gray-800 mb-4">Distribución por Organismo</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr>
                  <th className="table-th">Organismo</th>
                  <th className="table-th text-right">Techo</th>
                  <th className="table-th text-right">Radicado</th>
                  <th className="table-th w-40">Ejecución</th>
                </tr>
              </thead>
              <tbody>
                {distribución.map((item) => (
                  <tr key={item.organismoId} className="hover:bg-gray-50">
                    <td className="table-td font-medium">
                      {item.organismo.length > 35 ? item.organismo.slice(0, 35) + '…' : item.organismo}
                    </td>
                    <td className="table-td text-right tabular-nums">{formatCOP(item.montoAsignado)}</td>
                    <td className="table-td text-right tabular-nums">{formatCOP(item.totalRadicado)}</td>
                    <td className="table-td">
                      <SemaforoBar pct={item.pctEjecucion} />
                    </td>
                  </tr>
                ))}
                {distribución.length === 0 && (
                  <tr>
                    <td colSpan={4} className="table-td text-center text-gray-400 py-8">
                      Sin distribución configurada para esta vigencia
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Gráfico estados */}
        <div className="card">
          <h2 className="text-base font-semibold text-gray-800 mb-4">Proyectos por Estado</h2>
          {estadosChart.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={estadosChart} layout="vertical" margin={{ left: 20, right: 20 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="estado" tick={{ fontSize: 10 }} width={80} />
                <Tooltip
                  formatter={(value: number) => [`${value} proyectos`, '']}
                  contentStyle={{ fontSize: '12px' }}
                />
                <Bar dataKey="count" radius={[0, 4, 4, 0]}>
                  {estadosChart.map((entry, index) => (
                    <Cell key={index} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-48 flex items-center justify-center text-gray-400 text-sm">
              Sin datos disponibles
            </div>
          )}
        </div>
      </div>

      {/* Proyectos recientes */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold text-gray-800">Proyectos Recientes</h2>
          <Link to="/proyectos" className="text-sm text-primary hover:underline">
            Ver todos →
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr>
                <th className="table-th">Radicado</th>
                <th className="table-th">Proyecto</th>
                <th className="table-th">Organismo</th>
                <th className="table-th text-right">Valor Solicitado</th>
                <th className="table-th">Estado</th>
                <th className="table-th">Fecha Radicación</th>
              </tr>
            </thead>
            <tbody>
              {proyectos.map((p) => (
                <tr key={p.id} className="hover:bg-gray-50 cursor-pointer">
                  <td className="table-td font-mono text-xs">{p.numeroRadicado ?? '—'}</td>
                  <td className="table-td">
                    <Link to={`/proyectos/${p.id}`} className="hover:text-primary hover:underline">
                      {p.nombre.length > 40 ? p.nombre.slice(0, 40) + '…' : p.nombre}
                    </Link>
                  </td>
                  <td className="table-td text-gray-500">
                    {p.organismo?.nombre?.split(' ').slice(0, 3).join(' ')}
                  </td>
                  <td className="table-td text-right tabular-nums">{formatCOP(p.valorSolicitado)}</td>
                  <td className="table-td"><Badge status={p.estado} /></td>
                  <td className="table-td text-gray-500">{formatDate(p.fechaRadicacion)}</td>
                </tr>
              ))}
              {proyectos.length === 0 && (
                <tr>
                  <td colSpan={6} className="table-td text-center text-gray-400 py-8">
                    No hay proyectos registrados
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
