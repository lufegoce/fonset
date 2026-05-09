import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery, useMutation } from '@tanstack/react-query'
import { ChevronLeft, ChevronRight, Plus, Trash2, AlertCircle } from 'lucide-react'
import api from '@/services/api'
import type { Organismo, VigenciaFiscal, LineaPiscc, BienServicio } from '@/types'
import WizardStepper from '@/components/WizardStepper'
import { formatCOP } from '@/utils/format'
import { showToast } from '@/components/Toast'

const STEPS = [
  { label: 'Información General' },
  { label: 'Comunas' },
  { label: 'Alineación PISCC' },
  { label: 'Bienes y Servicios' },
  { label: 'Resumen y Radicación' },
]

const COMUNAS = Array.from({ length: 16 }, (_, i) => i + 1)

const BS_VACÍO: Omit<BienServicio, 'id' | 'proyectoId' | 'total'> = {
  categoria: '',
  necesidadGeneral: '',
  necesidadEspecifica: '',
  valorUnitario: 0,
  cantidad: 1,
}

export default function NuevoProyectoPage() {
  const navigate = useNavigate()
  const [step, setStep] = useState(0)

  // Form state
  const [nombre, setNombre] = useState('')
  const [organismoId, setOrganismoId] = useState<number | ''>('')
  const [vigenciaId, setVigenciaId] = useState<number | ''>('')
  const [comunas, setComunas] = useState<number[]>([])
  const [lineasIds, setLineasIds] = useState<number[]>([])
  const [bienes, setBienes] = useState<typeof BS_VACÍO[]>([{ ...BS_VACÍO }])
  const [repLegal, setRepLegal] = useState(false)

  // Queries
  const { data: organismos = [] } = useQuery<Organismo[]>({
    queryKey: ['organismos'],
    queryFn: () => api.get('/catalogos/organismos').then((r) => r.data),
  })

  const { data: vigencias = [] } = useQuery<VigenciaFiscal[]>({
    queryKey: ['vigencias'],
    queryFn: () => api.get('/catalogos/vigencias').then((r) => r.data),
  })

  const { data: lineas = [] } = useQuery<LineaPiscc[]>({
    queryKey: ['lineas-piscc'],
    queryFn: () => api.get('/catalogos/lineas-piscc').then((r) => r.data),
  })

  const { data: techoData } = useQuery({
    queryKey: ['techo', organismoId, vigenciaId],
    queryFn: () =>
      api.get(`/presupuesto/dashboard?vigenciaId=${vigenciaId}`).then((r) => {
        const dist = r.data.distribución?.find((d: any) => d.organismoId === Number(organismoId))
        return dist?.saldoDisponible ?? null
      }),
    enabled: !!organismoId && !!vigenciaId,
  })

  const totalSolicitado = bienes.reduce((acc, b) => acc + b.valorUnitario * b.cantidad, 0)
  const excede = techoData != null && totalSolicitado > techoData

  const mutation = useMutation({
    mutationFn: (payload: any) => api.post('/proyectos', payload),
    onSuccess: (res) => {
      showToast('Proyecto creado exitosamente', 'success')
      navigate(`/proyectos/${res.data.id}`)
    },
    onError: (err: any) => {
      showToast(err.response?.data?.message ?? 'Error al crear el proyecto', 'error')
    },
  })

  const radicarMutation = useMutation({
    mutationFn: (id: number) => api.post(`/proyectos/${id}/radicar`),
    onSuccess: (res) => {
      showToast(`Proyecto radicado: ${res.data.numeroRadicado}`, 'success')
      navigate('/proyectos')
    },
  })

  const handleNext = () => setStep((s) => Math.min(s + 1, STEPS.length - 1))
  const handleBack = () => setStep((s) => Math.max(s - 1, 0))

  const canNext = () => {
    if (step === 0) return nombre.trim() && organismoId && vigenciaId
    if (step === 3) return bienes.length > 0 && bienes.every(b => b.categoria && b.necesidadGeneral && b.valorUnitario > 0) && !excede
    return true
  }

  const updateBien = (idx: number, field: string, value: string | number) => {
    setBienes((prev) => prev.map((b, i) => i === idx ? { ...b, [field]: value } : b))
  }

  const handleSubmitAndRadicar = async () => {
    const payload = {
      nombre,
      organismoId,
      vigenciaId,
      comunas,
      lineasIds,
      bienesServicios: bienes.map(b => ({ ...b, total: b.valorUnitario * b.cantidad })),
      repLegalAprobacion: repLegal,
    }
    const res = await mutation.mutateAsync(payload)
    if (repLegal && res.data.id) {
      await radicarMutation.mutateAsync(res.data.id)
    }
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <button onClick={() => navigate('/proyectos')} className="text-gray-500 hover:text-gray-700">
          <ChevronLeft size={20} />
        </button>
        <h1 className="text-2xl font-bold text-gray-900">Nuevo Proyecto</h1>
      </div>

      <div className="card">
        <WizardStepper steps={STEPS} current={step} />
      </div>

      <div className="card space-y-6">
        {/* Paso 1 — Información general */}
        {step === 0 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold">Información General</h2>
            <div>
              <label className="label">Nombre del proyecto *</label>
              <input
                className="input-field"
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                placeholder="Describe el proyecto de manera clara y concisa"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Organismo *</label>
                <select className="input-field" value={organismoId} onChange={(e) => setOrganismoId(Number(e.target.value))}>
                  <option value="">Seleccionar organismo</option>
                  {organismos.map((o) => <option key={o.id} value={o.id}>{o.nombre}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Vigencia fiscal *</label>
                <select className="input-field" value={vigenciaId} onChange={(e) => setVigenciaId(Number(e.target.value))}>
                  <option value="">Seleccionar vigencia</option>
                  {vigencias.map((v) => <option key={v.id} value={v.id}>{v.anio}</option>)}
                </select>
              </div>
            </div>
            {techoData != null && (
              <div className="text-sm text-gray-600 bg-blue-50 border border-blue-100 rounded-lg p-3">
                Saldo disponible del organismo: <strong>{formatCOP(techoData)}</strong>
              </div>
            )}
          </div>
        )}

        {/* Paso 2 — Comunas */}
        {step === 1 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold">Comunas de Impacto</h2>
            <button
              className="btn-secondary text-sm"
              onClick={() => setComunas(comunas.length === 16 ? [] : COMUNAS)}
            >
              {comunas.length === 16 ? 'Deseleccionar todas' : 'Seleccionar todas (16 comunas)'}
            </button>
            <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
              {COMUNAS.map((c) => (
                <button
                  key={c}
                  onClick={() => setComunas(prev => prev.includes(c) ? prev.filter(x => x !== c) : [...prev, c])}
                  className={`py-2 rounded-lg text-sm font-medium border transition-all
                    ${comunas.includes(c)
                      ? 'bg-primary text-white border-primary'
                      : 'bg-white text-gray-700 border-gray-300 hover:border-primary'
                    }`}
                >
                  {c}
                </button>
              ))}
            </div>
            <p className="text-sm text-gray-500">{comunas.length} comunas seleccionadas</p>
          </div>
        )}

        {/* Paso 3 — PISCC */}
        {step === 2 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold">Alineación PISCC</h2>
            <p className="text-sm text-gray-500">
              Seleccione las líneas estratégicas del Plan Integral de Seguridad y Convivencia Ciudadana
              a las que se alinea el proyecto.
            </p>
            <div className="space-y-3">
              {lineas.map((linea) => (
                <label
                  key={linea.id}
                  className={`flex items-start gap-3 p-4 rounded-xl border cursor-pointer transition-all
                    ${lineasIds.includes(linea.id)
                      ? 'border-primary bg-blue-50'
                      : 'border-gray-200 hover:border-gray-300'
                    }`}
                >
                  <input
                    type="checkbox"
                    className="mt-0.5"
                    checked={lineasIds.includes(linea.id)}
                    onChange={() => setLineasIds(prev =>
                      prev.includes(linea.id) ? prev.filter(x => x !== linea.id) : [...prev, linea.id]
                    )}
                  />
                  <div>
                    <p className="text-sm font-medium">
                      Línea {linea.numero}: {linea.nombre}
                    </p>
                    <p className="text-xs text-gray-500 mt-0.5">{linea.descripcion}</p>
                  </div>
                </label>
              ))}
            </div>
          </div>
        )}

        {/* Paso 4 — Bienes y servicios */}
        {step === 3 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Bienes y Servicios</h2>
              <button
                className="btn-secondary text-sm flex items-center gap-1"
                onClick={() => setBienes(prev => [...prev, { ...BS_VACÍO }])}
              >
                <Plus size={14} /> Agregar ítem
              </button>
            </div>

            {excede && (
              <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
                <AlertCircle size={16} />
                El valor total ({formatCOP(totalSolicitado)}) supera el saldo disponible ({formatCOP(techoData ?? 0)}).
                Exceso: {formatCOP(totalSolicitado - (techoData ?? 0))}
              </div>
            )}

            <div className="space-y-4">
              {bienes.map((b, idx) => (
                <div key={idx} className="p-4 border border-gray-200 rounded-xl space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-gray-500">Ítem {idx + 1}</span>
                    {bienes.length > 1 && (
                      <button
                        onClick={() => setBienes(prev => prev.filter((_, i) => i !== idx))}
                        className="text-red-500 hover:text-red-700"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="label">Categoría</label>
                      <input className="input-field" value={b.categoria} onChange={(e) => updateBien(idx, 'categoria', e.target.value)} placeholder="Ej: Equipo de cómputo" />
                    </div>
                    <div>
                      <label className="label">Necesidad General</label>
                      <input className="input-field" value={b.necesidadGeneral} onChange={(e) => updateBien(idx, 'necesidadGeneral', e.target.value)} />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="label">Necesidad Específica</label>
                      <input className="input-field" value={b.necesidadEspecifica} onChange={(e) => updateBien(idx, 'necesidadEspecifica', e.target.value)} />
                    </div>
                    <div>
                      <label className="label">Valor Unitario (COP)</label>
                      <input type="number" className="input-field" value={b.valorUnitario} onChange={(e) => updateBien(idx, 'valorUnitario', Number(e.target.value))} min={0} />
                    </div>
                    <div>
                      <label className="label">Cantidad</label>
                      <input type="number" className="input-field" value={b.cantidad} onChange={(e) => updateBien(idx, 'cantidad', Number(e.target.value))} min={1} />
                    </div>
                  </div>
                  <div className="text-right text-sm font-semibold text-gray-700">
                    Subtotal: {formatCOP(b.valorUnitario * b.cantidad)}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-end">
              <div className={`px-4 py-2 rounded-lg text-sm font-bold ${excede ? 'bg-red-100 text-red-700' : 'bg-green-50 text-green-700'}`}>
                Total: {formatCOP(totalSolicitado)}
              </div>
            </div>
          </div>
        )}

        {/* Paso 5 — Resumen */}
        {step === 4 && (
          <div className="space-y-5">
            <h2 className="text-lg font-semibold">Resumen y Radicación</h2>

            <div className="bg-gray-50 rounded-xl p-4 space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-2">
                <span className="text-gray-500">Nombre:</span>
                <span className="font-medium">{nombre}</span>
                <span className="text-gray-500">Organismo:</span>
                <span>{organismos.find(o => o.id === organismoId)?.nombre ?? '—'}</span>
                <span className="text-gray-500">Vigencia:</span>
                <span>{vigencias.find(v => v.id === vigenciaId)?.anio ?? '—'}</span>
                <span className="text-gray-500">Comunas:</span>
                <span>{comunas.length === 16 ? 'Todas las comunas' : comunas.join(', ') || 'Sin seleccionar'}</span>
                <span className="text-gray-500">Líneas PISCC:</span>
                <span>{lineas.filter(l => lineasIds.includes(l.id)).map(l => `Línea ${l.numero}`).join(', ') || 'Sin seleccionar'}</span>
                <span className="text-gray-500">Total Solicitado:</span>
                <span className="font-bold text-primary">{formatCOP(totalSolicitado)}</span>
              </div>
            </div>

            <div className="flex items-start gap-3 p-4 border border-yellow-200 bg-yellow-50 rounded-xl">
              <input
                type="checkbox"
                id="rep-legal"
                checked={repLegal}
                onChange={(e) => setRepLegal(e.target.checked)}
                className="mt-0.5"
              />
              <label htmlFor="rep-legal" className="text-sm text-yellow-800 cursor-pointer">
                <strong>Aprobación del Representante Legal:</strong> Declaro que el representante legal
                del organismo ha revisado y aprobado la información del presente proyecto y autoriza
                su radicación formal ante el FONSET.
              </label>
            </div>

            <button
              className={`btn-primary w-full ${!repLegal ? 'opacity-50 cursor-not-allowed' : ''}`}
              disabled={!repLegal || mutation.isPending || radicarMutation.isPending}
              onClick={handleSubmitAndRadicar}
            >
              {mutation.isPending || radicarMutation.isPending
                ? 'Procesando...'
                : repLegal
                  ? 'Guardar y Radicar Formalmente'
                  : 'Marque la aprobación del representante legal para radicar'
              }
            </button>

            <button
              className="btn-secondary w-full"
              disabled={mutation.isPending}
              onClick={() => mutation.mutate({
                nombre, organismoId, vigenciaId, comunas, lineasIds,
                bienesServicios: bienes.map(b => ({ ...b, total: b.valorUnitario * b.cantidad })),
                repLegalAprobacion: false,
              })}
            >
              Guardar como Borrador
            </button>
          </div>
        )}
      </div>

      {/* Navigation */}
      <div className="flex justify-between">
        <button
          onClick={handleBack}
          disabled={step === 0}
          className="btn-secondary flex items-center gap-2"
        >
          <ChevronLeft size={16} /> Anterior
        </button>

        {step < STEPS.length - 1 && (
          <button
            onClick={handleNext}
            disabled={!canNext()}
            className="btn-primary flex items-center gap-2"
          >
            Siguiente <ChevronRight size={16} />
          </button>
        )}
      </div>
    </div>
  )
}
