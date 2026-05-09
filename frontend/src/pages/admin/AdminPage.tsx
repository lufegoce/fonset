import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Edit2, Save, X } from 'lucide-react'
import api from '@/services/api'
import type { ParametroSistema, User, Organismo, AuditLogEntry } from '@/types'
import { formatDateTime } from '@/utils/format'
import { showToast } from '@/components/Toast'

type Tab = 'parametros' | 'usuarios' | 'organismos' | 'auditlog'

export default function AdminPage() {
  const [tab, setTab] = useState<Tab>('parametros')
  const qc = useQueryClient()

  const TABS: { key: Tab; label: string }[] = [
    { key: 'parametros', label: 'Parámetros' },
    { key: 'usuarios', label: 'Usuarios' },
    { key: 'organismos', label: 'Organismos' },
    { key: 'auditlog', label: 'Log de Auditoría' },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Administración</h1>
        <p className="text-sm text-gray-500">Gestión de parámetros, usuarios y organismos del sistema</p>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-200 gap-0">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`px-5 py-2.5 text-sm font-medium border-b-2 transition-colors
              ${tab === t.key
                ? 'border-primary text-primary'
                : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'parametros' && <ParametrosTab qc={qc} />}
      {tab === 'usuarios' && <UsuariosTab qc={qc} />}
      {tab === 'organismos' && <OrganismosTab qc={qc} />}
      {tab === 'auditlog' && <AuditLogTab />}
    </div>
  )
}

// ─── Parámetros ──────────────────────────────────────────────────────────────
function ParametrosTab({ qc }: { qc: ReturnType<typeof useQueryClient> }) {
  const [editId, setEditId] = useState<number | null>(null)
  const [editVal, setEditVal] = useState('')

  const { data: params = [], isLoading } = useQuery<ParametroSistema[]>({
    queryKey: ['parametros'],
    queryFn: () => api.get('/admin/parametros').then(r => r.data),
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, valor }: { id: number; valor: string }) =>
      api.put(`/admin/parametros/${id}`, { valor }),
    onSuccess: () => {
      showToast('Parámetro actualizado', 'success')
      qc.invalidateQueries({ queryKey: ['parametros'] })
      setEditId(null)
    },
    onError: () => showToast('Error al actualizar', 'error'),
  })

  const byCategory = params.reduce((acc: any, p) => {
    acc[p.categoria] = acc[p.categoria] ?? []
    acc[p.categoria].push(p)
    return acc
  }, {})

  return (
    <div className="space-y-4">
      {isLoading ? (
        <div className="card animate-pulse h-40" />
      ) : (
        Object.entries(byCategory).map(([cat, items]) => (
          <div key={cat} className="card p-0 overflow-hidden">
            <div className="px-6 py-3 bg-gray-50 border-b border-gray-100">
              <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">{cat}</h3>
            </div>
            <table className="w-full text-sm">
              <tbody>
                {(items as ParametroSistema[]).map((p) => (
                  <tr key={p.id} className="border-b border-gray-100 last:border-0">
                    <td className="px-6 py-3 text-gray-700 w-64">{p.nombre}</td>
                    <td className="px-3 py-3">
                      {editId === p.id ? (
                        <input
                          className="input-field"
                          value={editVal}
                          onChange={e => setEditVal(e.target.value)}
                          autoFocus
                        />
                      ) : (
                        <span className="font-mono font-semibold">{p.valor}</span>
                      )}
                    </td>
                    <td className="px-3 py-3 text-gray-400 text-xs">{p.unidad}</td>
                    <td className="px-4 py-3">
                      {editId === p.id ? (
                        <div className="flex gap-2">
                          <button
                            onClick={() => updateMutation.mutate({ id: p.id, valor: editVal })}
                            className="p-1 text-green-600 hover:text-green-700"
                          >
                            <Save size={14} />
                          </button>
                          <button onClick={() => setEditId(null)} className="p-1 text-gray-400">
                            <X size={14} />
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => { setEditId(p.id); setEditVal(p.valor) }}
                          className="p-1 text-gray-400 hover:text-primary"
                        >
                          <Edit2 size={14} />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))
      )}
    </div>
  )
}

// ─── Usuarios ─────────────────────────────────────────────────────────────────
function UsuariosTab({ qc }: { qc: ReturnType<typeof useQueryClient> }) {
  const [showForm, setShowForm] = useState(false)
  const [nombre, setNombre] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [rol, setRol] = useState('RADICADOR')

  const { data, isLoading } = useQuery({
    queryKey: ['usuarios'],
    queryFn: () => api.get('/admin/usuarios').then(r => r.data),
  })

  const createMutation = useMutation({
    mutationFn: (payload: any) => api.post('/admin/usuarios', payload),
    onSuccess: () => {
      showToast('Usuario creado', 'success')
      qc.invalidateQueries({ queryKey: ['usuarios'] })
      setShowForm(false)
      setNombre(''); setEmail(''); setPassword('')
    },
    onError: (err: any) => showToast(err.response?.data?.message ?? 'Error', 'error'),
  })

  const toggleActivoMutation = useMutation({
    mutationFn: ({ id, activo }: { id: number; activo: boolean }) =>
      api.put(`/admin/usuarios/${id}`, { activo }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['usuarios'] }),
  })

  const usuarios: User[] = data?.data ?? []

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button onClick={() => setShowForm(!showForm)} className="btn-primary flex items-center gap-2 text-sm">
          <Plus size={16} /> Nuevo Usuario
        </button>
      </div>

      {showForm && (
        <div className="card border-2 border-blue-100">
          <h3 className="font-semibold mb-4">Crear Usuario</h3>
          <div className="grid grid-cols-2 gap-4">
            <div><label className="label">Nombre</label><input className="input-field" value={nombre} onChange={e => setNombre(e.target.value)} /></div>
            <div><label className="label">Email</label><input type="email" className="input-field" value={email} onChange={e => setEmail(e.target.value)} /></div>
            <div><label className="label">Contraseña</label><input type="password" className="input-field" value={password} onChange={e => setPassword(e.target.value)} /></div>
            <div>
              <label className="label">Rol</label>
              <select className="input-field" value={rol} onChange={e => setRol(e.target.value)}>
                {['ADMIN', 'RADICADOR', 'VIABILIZADOR_TECNICO', 'VIABILIZADOR_FINANCIERO', 'SUPERVISOR_CONTRACTUAL', 'DIRECTIVO'].map(r => (
                  <option key={r} value={r}>{r.replace(/_/g, ' ')}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex gap-2 mt-4">
            <button
              onClick={() => createMutation.mutate({ nombre, email, password, rol })}
              disabled={!nombre || !email || !password || createMutation.isPending}
              className="btn-primary"
            >
              Crear
            </button>
            <button onClick={() => setShowForm(false)} className="btn-secondary">Cancelar</button>
          </div>
        </div>
      )}

      <div className="card p-0 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr>
              <th className="table-th">Nombre</th>
              <th className="table-th">Email</th>
              <th className="table-th">Rol</th>
              <th className="table-th">Estado</th>
              <th className="table-th">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? [...Array(3)].map((_, i) => (
              <tr key={i}>{[...Array(5)].map((_, j) => <td key={j} className="table-td"><div className="h-4 bg-gray-200 rounded animate-pulse" /></td>)}</tr>
            )) : usuarios.map((u) => (
              <tr key={u.id} className="hover:bg-gray-50">
                <td className="table-td font-medium">{u.nombre}</td>
                <td className="table-td text-gray-500 text-xs">{u.email}</td>
                <td className="table-td">
                  <span className="px-2 py-0.5 rounded-full text-xs bg-blue-100 text-blue-700">{u.rol.replace(/_/g, ' ')}</span>
                </td>
                <td className="table-td">
                  <span className={`px-2 py-0.5 rounded-full text-xs ${u.activo ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                    {u.activo ? 'Activo' : 'Inactivo'}
                  </span>
                </td>
                <td className="table-td">
                  <button
                    onClick={() => toggleActivoMutation.mutate({ id: u.id, activo: !u.activo })}
                    className={`text-xs ${u.activo ? 'text-red-600 hover:underline' : 'text-green-600 hover:underline'}`}
                  >
                    {u.activo ? 'Desactivar' : 'Activar'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// ─── Organismos ───────────────────────────────────────────────────────────────
function OrganismosTab({ qc }: { qc: ReturnType<typeof useQueryClient> }) {
  const { data } = useQuery({
    queryKey: ['organismos-admin'],
    queryFn: () => api.get('/admin/organismos').then(r => r.data),
  })
  const organismos: Organismo[] = data?.data ?? []

  return (
    <div className="card p-0 overflow-hidden">
      <table className="w-full text-sm">
        <thead>
          <tr>
            <th className="table-th">Organismo</th>
            <th className="table-th">Representante Legal</th>
            <th className="table-th">Contacto</th>
            <th className="table-th">Estado</th>
          </tr>
        </thead>
        <tbody>
          {organismos.map(o => (
            <tr key={o.id} className="hover:bg-gray-50">
              <td className="table-td font-medium">{o.nombre}</td>
              <td className="table-td text-gray-500">{o.representanteLegal}</td>
              <td className="table-td text-gray-500 text-xs">{o.contacto}</td>
              <td className="table-td">
                <span className={`px-2 py-0.5 rounded-full text-xs ${o.activo ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                  {o.activo ? 'Activo' : 'Inactivo'}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// ─── Audit Log ────────────────────────────────────────────────────────────────
function AuditLogTab() {
  const [fechaDesde, setFechaDesde] = useState('')
  const [fechaHasta, setFechaHasta] = useState('')
  const [page, setPage] = useState(1)

  const { data, isLoading } = useQuery({
    queryKey: ['audit-log', fechaDesde, fechaHasta, page],
    queryFn: () => {
      const params = new URLSearchParams({ page: String(page), limit: '50' })
      if (fechaDesde) params.set('fecha_desde', fechaDesde)
      if (fechaHasta) params.set('fecha_hasta', fechaHasta)
      return api.get(`/admin/audit-log?${params}`).then(r => r.data)
    },
  })

  const logs: AuditLogEntry[] = data?.data ?? []
  const meta = data?.meta

  return (
    <div className="space-y-4">
      <div className="flex gap-3">
        <div><label className="label text-xs">Desde</label><input type="date" className="input-field" value={fechaDesde} onChange={e => { setFechaDesde(e.target.value); setPage(1) }} /></div>
        <div><label className="label text-xs">Hasta</label><input type="date" className="input-field" value={fechaHasta} onChange={e => { setFechaHasta(e.target.value); setPage(1) }} /></div>
      </div>

      <div className="card p-0 overflow-hidden">
        <div className="px-6 py-3 bg-gray-50 border-b border-gray-100 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-gray-700">Log de Auditoría (solo lectura, inmutable)</h3>
          {meta && <p className="text-xs text-gray-400">{meta.total} registros</p>}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr>
                <th className="table-th">Fecha</th>
                <th className="table-th">Usuario</th>
                <th className="table-th">Acción</th>
                <th className="table-th">Entidad</th>
                <th className="table-th">ID Entidad</th>
                <th className="table-th">IP</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? [...Array(5)].map((_, i) => (
                <tr key={i}>{[...Array(6)].map((_, j) => <td key={j} className="table-td"><div className="h-3 bg-gray-200 rounded animate-pulse" /></td>)}</tr>
              )) : logs.map(log => (
                <tr key={log.id} className="hover:bg-gray-50">
                  <td className="table-td tabular-nums whitespace-nowrap">{formatDateTime(log.fecha)}</td>
                  <td className="table-td">{log.usuario?.nombre ?? `ID:${log.usuarioId}`}</td>
                  <td className="table-td"><span className="px-1.5 py-0.5 bg-blue-100 text-blue-700 rounded text-[10px] font-mono">{log.accion}</span></td>
                  <td className="table-td font-mono">{log.entidad}</td>
                  <td className="table-td text-gray-400">{log.entidadId ?? '—'}</td>
                  <td className="table-td text-gray-400 font-mono">{log.ipOrigen}</td>
                </tr>
              ))}
              {!isLoading && logs.length === 0 && (
                <tr><td colSpan={6} className="table-td text-center text-gray-400 py-8">Sin registros</td></tr>
              )}
            </tbody>
          </table>
        </div>
        {meta && meta.lastPage > 1 && (
          <div className="flex justify-between px-4 py-3 border-t border-gray-100">
            <p className="text-xs text-gray-500">Página {meta.currentPage} de {meta.lastPage}</p>
            <div className="flex gap-1">
              <button onClick={() => setPage(p => p - 1)} disabled={page === 1} className="btn-secondary text-xs px-2 py-1">‹</button>
              <button onClick={() => setPage(p => p + 1)} disabled={page === meta.lastPage} className="btn-secondary text-xs px-2 py-1">›</button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
