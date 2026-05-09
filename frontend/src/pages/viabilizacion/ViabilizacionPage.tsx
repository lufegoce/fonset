import { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, CheckCircle, XCircle } from 'lucide-react'
import api from '@/services/api'
import type { Proyecto } from '@/types'
import { useAuthStore } from '@/stores/authStore'
import Badge from '@/components/Badge'
import StatusTimeline from '@/components/StatusTimeline'
import { formatCOP } from '@/utils/format'
import { showToast } from '@/components/Toast'

export default function ViabilizacionPage() {
  const { proyectoId } = useParams<{ proyectoId: string }>()
  const { user } = useAuthStore()
  const qc = useQueryClient()

  const [concepto, setConcepto] = useState<'VIABLE' | 'NO_VIABLE' | ''>('')
  const [observaciones, setObservaciones] = useState('')
  const [valorViabilizado, setValorViabilizado] = useState<number | ''>('')

  const { data: proyecto, isLoading } = useQuery<Proyecto>({
    queryKey: ['proyecto', proyectoId],
    queryFn: () => api.get(`/proyectos/${proyectoId}`).then(r => r.data),
  })

  const { data: timeline } = useQuery({
    queryKey: ['proyecto-timeline', proyectoId],
    queryFn: () => api.get(`/proyectos/${proyectoId}/timeline`).then(r => r.data),
  })

  const tecnicaMutation = useMutation({
    mutationFn: (payload: any) => api.post(`/viabilizacion/${proyectoId}/tecnica`, payload),
    onSuccess: () => {
      showToast('Concepto técnico registrado', 'success')
      qc.invalidateQueries({ queryKey: ['proyecto', proyectoId] })
      qc.invalidateQueries({ queryKey: ['proyecto-timeline', proyectoId] })
      setConcepto('')
      setObservaciones('')
    },
    onError: (err: any) => showToast(err.response?.data?.message ?? 'Error', 'error'),
  })

  const financieraMutation = useMutation({
    mutationFn: (payload: any) => api.post(`/viabilizacion/${proyectoId}/financiera`, payload),
    onSuccess: () => {
      showToast('Concepto financiero registrado', 'success')
      qc.invalidateQueries({ queryKey: ['proyecto', proyectoId] })
      qc.invalidateQueries({ queryKey: ['proyecto-timeline', proyectoId] })
      setConcepto('')
      setObservaciones('')
    },
    onError: (err: any) => showToast(err.response?.data?.message ?? 'Error', 'error'),
  })

  const comiteMutation = useMutation({
    mutationFn: (payload: any) => api.post(`/viabilizacion/${proyectoId}/comite`, payload),
    onSuccess: () => {
      showToast('Sesión de comité registrada', 'success')
      qc.invalidateQueries({ queryKey: ['proyecto', proyectoId] })
    },
    onError: (err: any) => showToast(err.response?.data?.message ?? 'Error', 'error'),
  })

  const handleSubmitTecnico = () => {
    if (!concepto) return
    tecnicaMutation.mutate({ concepto, observaciones })
  }

  const handleSubmitFinanciero = () => {
    if (!concepto) return
    financieraMutation.mutate({ concepto, observaciones, valorViabilizado: valorViabilizado || undefined })
  }

  const handleSubmitComite = () => {
    if (!valorViabilizado) return
    comiteMutation.mutate({ montoAprobado: valorViabilizado })
  }

  if (isLoading || !proyecto) {
    return <div className="flex items-center justify-center h-64 text-gray-400">Cargando...</div>
  }

  const canViabilizarTecnico = user?.rol === 'VIABILIZADOR_TECNICO' || user?.rol === 'ADMIN'
  const canViabilizarFinanciero = user?.rol === 'VIABILIZADOR_FINANCIERO' || user?.rol === 'ADMIN'
  const canComite = user?.rol === 'ADMIN' || user?.rol === 'DIRECTIVO'

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Link to="/proyectos" className="text-gray-500 hover:text-gray-700">
          <ArrowLeft size={20} />
        </Link>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-gray-900">{proyecto.nombre}</h1>
            <Badge status={proyecto.estado} />
          </div>
          <p className="text-sm text-gray-500">{proyecto.organismo?.nombre}</p>
        </div>
      </div>

      {/* Barra de progreso */}
      <div className="card">
        <div className="flex items-center gap-0">
          {['RADICADO', 'VIABLE_TECNICO', 'VIABLE_FINANCIERO', 'COMITE', 'CONTRATADO', 'ENTREGADO'].map((estado, i) => {
            const ESTADOS = ['RADICADO', 'VIABLE_TECNICO', 'VIABLE_FINANCIERO', 'COMITE', 'CONTRATADO', 'ENTREGADO']
            const LABELS = ['Radicado', 'Viable Técnico', 'Viable Financiero', 'Comité', 'Contratado', 'Entregado']
            const currentIdx = ESTADOS.indexOf(proyecto.estado)
            const isDone = i <= currentIdx
            return (
              <div key={estado} className="flex items-center flex-1 last:flex-none">
                <div className={`flex flex-col items-center gap-1 flex-shrink-0`}>
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold
                    ${isDone ? 'bg-primary text-white' : 'bg-gray-200 text-gray-500'}`}>
                    {i + 1}
                  </div>
                  <span className={`text-[10px] text-center ${isDone ? 'text-primary' : 'text-gray-400'}`}>
                    {LABELS[i]}
                  </span>
                </div>
                {i < 5 && <div className={`flex-1 h-0.5 mx-1 mb-4 ${isDone ? 'bg-primary' : 'bg-gray-200'}`} />}
              </div>
            )
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Panel izquierdo: resumen */}
        <div className="space-y-4">
          <div className="card">
            <h2 className="text-sm font-semibold text-gray-700 mb-3">Resumen del Proyecto</h2>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-gray-500">Valor Solicitado</dt>
                <dd className="font-semibold text-primary">{formatCOP(proyecto.valorSolicitado)}</dd>
              </div>
              {proyecto.valorViabilizado && (
                <div className="flex justify-between">
                  <dt className="text-gray-500">Valor Viabilizado</dt>
                  <dd className="font-semibold text-green-700">{formatCOP(proyecto.valorViabilizado)}</dd>
                </div>
              )}
            </dl>
          </div>

          <div className="card">
            <h2 className="text-sm font-semibold text-gray-700 mb-3">Ciclo de Vida</h2>
            {timeline && <StatusTimeline steps={timeline} />}
          </div>
        </div>

        {/* Panel derecho: formularios */}
        <div className="lg:col-span-2 space-y-4">
          {/* Concepto Técnico */}
          {proyecto.estado === 'RADICADO' && canViabilizarTecnico && (
            <div className="card border-2 border-blue-100">
              <h2 className="text-base font-semibold mb-4 text-blue-800">Concepto Técnico</h2>
              <div className="flex gap-3 mb-4">
                <button
                  onClick={() => setConcepto('VIABLE')}
                  className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl border-2 font-medium text-sm transition-all
                    ${concepto === 'VIABLE' ? 'border-green-500 bg-green-50 text-green-700' : 'border-gray-200 text-gray-600'}`}
                >
                  <CheckCircle size={18} /> Viable
                </button>
                <button
                  onClick={() => setConcepto('NO_VIABLE')}
                  className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl border-2 font-medium text-sm transition-all
                    ${concepto === 'NO_VIABLE' ? 'border-red-500 bg-red-50 text-red-700' : 'border-gray-200 text-gray-600'}`}
                >
                  <XCircle size={18} /> No Viable
                </button>
              </div>
              <div>
                <label className="label">
                  Observaciones {concepto === 'NO_VIABLE' ? '(obligatorio)' : '(opcional)'}
                </label>
                <textarea
                  className="input-field min-h-24"
                  value={observaciones}
                  onChange={(e) => setObservaciones(e.target.value)}
                  placeholder="Ingrese las observaciones técnicas..."
                />
              </div>
              <div className="flex gap-2 mt-4">
                <button
                  onClick={handleSubmitTecnico}
                  disabled={!concepto || (concepto === 'NO_VIABLE' && !observaciones.trim()) || tecnicaMutation.isPending}
                  className={concepto === 'VIABLE' ? 'btn-primary flex-1' : 'btn-danger flex-1'}
                >
                  {tecnicaMutation.isPending ? 'Registrando...' : 'Registrar Concepto Técnico'}
                </button>
              </div>
            </div>
          )}

          {/* Concepto Financiero */}
          {proyecto.estado === 'VIABLE_TECNICO' && canViabilizarFinanciero && (
            <div className="card border-2 border-purple-100">
              <h2 className="text-base font-semibold mb-4 text-purple-800">Concepto Financiero</h2>
              <div className="flex gap-3 mb-4">
                <button
                  onClick={() => setConcepto('VIABLE')}
                  className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl border-2 font-medium text-sm transition-all
                    ${concepto === 'VIABLE' ? 'border-green-500 bg-green-50 text-green-700' : 'border-gray-200 text-gray-600'}`}
                >
                  <CheckCircle size={18} /> Viable
                </button>
                <button
                  onClick={() => setConcepto('NO_VIABLE')}
                  className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl border-2 font-medium text-sm transition-all
                    ${concepto === 'NO_VIABLE' ? 'border-red-500 bg-red-50 text-red-700' : 'border-gray-200 text-gray-600'}`}
                >
                  <XCircle size={18} /> No Viable
                </button>
              </div>
              {concepto === 'VIABLE' && (
                <div className="mb-3">
                  <label className="label">Valor Viabilizado (COP)</label>
                  <input
                    type="number"
                    className="input-field"
                    value={valorViabilizado}
                    onChange={(e) => setValorViabilizado(Number(e.target.value) || '')}
                    placeholder={String(proyecto.valorSolicitado)}
                    max={proyecto.valorSolicitado}
                  />
                  <p className="text-xs text-gray-400 mt-1">Máximo: {formatCOP(proyecto.valorSolicitado)}</p>
                </div>
              )}
              <div>
                <label className="label">Observaciones {concepto === 'NO_VIABLE' ? '(obligatorio)' : '(opcional)'}</label>
                <textarea className="input-field min-h-24" value={observaciones} onChange={(e) => setObservaciones(e.target.value)} />
              </div>
              <button
                onClick={handleSubmitFinanciero}
                disabled={!concepto || (concepto === 'NO_VIABLE' && !observaciones.trim()) || financieraMutation.isPending}
                className={`mt-4 w-full ${concepto === 'VIABLE' ? 'btn-primary' : 'btn-danger'}`}
              >
                {financieraMutation.isPending ? 'Registrando...' : 'Registrar Concepto Financiero'}
              </button>
            </div>
          )}

          {/* Comité FONSET */}
          {proyecto.estado === 'VIABLE_FINANCIERO' && canComite && (
            <div className="card border-2 border-yellow-100">
              <h2 className="text-base font-semibold mb-4 text-yellow-800">Registro Comité FONSET</h2>
              <div>
                <label className="label">Monto Aprobado por el Comité (COP) *</label>
                <input
                  type="number"
                  className="input-field"
                  value={valorViabilizado}
                  onChange={(e) => setValorViabilizado(Number(e.target.value) || '')}
                  max={proyecto.valorViabilizado ?? proyecto.valorSolicitado}
                  placeholder={String(proyecto.valorViabilizado ?? proyecto.valorSolicitado)}
                />
                <p className="text-xs text-gray-400 mt-1">Máximo viabilizado: {formatCOP(proyecto.valorViabilizado)}</p>
              </div>
              <button
                onClick={handleSubmitComite}
                disabled={!valorViabilizado || comiteMutation.isPending}
                className="btn-primary w-full mt-4"
              >
                {comiteMutation.isPending ? 'Registrando...' : 'Registrar Sesión de Comité'}
              </button>
            </div>
          )}

          {!canViabilizarTecnico && !canViabilizarFinanciero && !canComite && (
            <div className="card text-center text-gray-400 py-12">
              No tiene permisos para realizar viabilizaciones en el estado actual del proyecto
            </div>
          )}

          {['CONTRATADO', 'ENTREGADO', 'DEVUELTO', 'BORRADOR'].includes(proyecto.estado) && (
            <div className="card text-center text-gray-400 py-8">
              Este proyecto ya no requiere viabilización.
              {proyecto.estado === 'CONTRATADO' && (
                <Link to={`/contractual/${proyecto.id}`} className="block mt-2 text-primary hover:underline text-sm">
                  Ver seguimiento contractual →
                </Link>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
