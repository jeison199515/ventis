import { useState } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import { Wallet, Plus, X, Check } from 'lucide-react'
import { toast } from 'sonner'
import { api } from '../lib/axios'
import { queryClient } from '../lib/queryClient'
import { formatCurrency, formatDateTime, getErrorMessage } from '../lib/utils'

export default function Caja() {
    const [showOpen, setShowOpen] = useState(false)
    const [showMovimiento, setShowMovimiento] = useState(false)
    const [apertura, setApertura] = useState('0')
    const [movForm, setMovForm] = useState({ tipo: 'INGRESO_EXTRA', concepto: '', monto: '' })

    const { data: sesion } = useQuery({ queryKey: ['caja-activa'], queryFn: async () => { const r = await api.get('/caja/activa'); return r.data.data }, refetchInterval: 30000 })
    const { data: cajas = [] } = useQuery({ queryKey: ['cajas'], queryFn: async () => { const r = await api.get('/caja/cajas'); return r.data.data } })
    const { data: movimientos = [] } = useQuery({
        queryKey: ['movimientos', sesion?.id],
        queryFn: async () => { if (!sesion?.id) return []; const r = await api.get(`/caja/${sesion.id}/movimientos`); return r.data.data },
        enabled: !!sesion?.id,
    })
    const { data: historial = [] } = useQuery({ queryKey: ['caja-historial'], queryFn: async () => { const r = await api.get('/caja/historial'); return r.data.data } })

    const [selectedCaja, setSelectedCaja] = useState('')

    const openMutation = useMutation({
        mutationFn: () => api.post('/caja/abrir', { caja_id: selectedCaja, monto_apertura: parseFloat(apertura) }),
        onSuccess: () => { toast.success('Caja abierta'); queryClient.invalidateQueries({ queryKey: ['caja-activa'] }); setShowOpen(false) },
        onError: (err) => toast.error(getErrorMessage(err)),
    })
    const closeMutation = useMutation({
        mutationFn: () => api.post(`/caja/${sesion?.id}/cerrar`, { monto_cierre: 0 }),
        onSuccess: (res) => { const d = res.data.data; toast.success(`Caja cerrada. Total: ${formatCurrency(d?.total_ingresos || 0)}`); queryClient.invalidateQueries({ queryKey: ['caja-activa', 'caja-historial'] }) },
        onError: (err) => toast.error(getErrorMessage(err)),
    })
    const movMutation = useMutation({
        mutationFn: () => api.post('/caja/movimiento', { ...movForm, monto: parseFloat(movForm.monto), sesion_caja_id: sesion?.id }),
        onSuccess: () => { toast.success('Movimiento registrado'); queryClient.invalidateQueries({ queryKey: ['movimientos'] }); setShowMovimiento(false); setMovForm({ tipo: 'INGRESO_EXTRA', concepto: '', monto: '' }) },
        onError: (err) => toast.error(getErrorMessage(err)),
    })

    return (
        <div className="space-y-5">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-white">Caja</h1>
                    <p className="text-slate-400 text-sm">Control de apertura y cierre</p>
                </div>
                {!sesion && <button onClick={() => setShowOpen(true)} className="btn-primary flex items-center gap-2"><Plus size={18} />Abrir Caja</button>}
                {sesion && (
                    <div className="flex gap-2">
                        <button onClick={() => setShowMovimiento(true)} className="btn-ghost flex items-center gap-2">+ Movimiento</button>
                        <button onClick={() => confirm('¿Cerrar caja?') && closeMutation.mutate()} disabled={closeMutation.isPending} className="btn-danger">Cerrar Caja</button>
                    </div>
                )}
            </div>

            {sesion ? (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="card col-span-2">
                        <div className="flex items-center gap-3 mb-4">
                            <div className="w-10 h-10 bg-emerald-500/20 rounded-xl flex items-center justify-center"><Wallet size={20} className="text-emerald-400" /></div>
                            <div>
                                <div className="font-semibold text-white">{sesion.caja_nombre}</div>
                                <div className="text-xs text-emerald-400">ABIERTA — desde {formatDateTime(sesion.apertura_at)}</div>
                            </div>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            <div className="bg-slate-700/50 rounded-xl p-3"><div className="text-xs text-slate-400">Apertura</div><div className="text-lg font-bold text-white">{formatCurrency(sesion.monto_apertura)}</div></div>
                            <div className="bg-slate-700/50 rounded-xl p-3"><div className="text-xs text-slate-400">Cajero</div><div className="text-lg font-bold text-white">{sesion.cajero_nombre}</div></div>
                        </div>
                    </div>
                    <div className="card">
                        <h3 className="font-semibold text-white mb-3">Movimientos</h3>
                        <div className="space-y-2 max-h-48 overflow-y-auto">
                            {(movimientos as any[]).map((m: any) => (
                                <div key={m.id} className="flex justify-between items-center text-sm">
                                    <div><div className="text-slate-300">{m.concepto}</div><div className="text-xs text-slate-500">{m.tipo}</div></div>
                                    <span className={`font-semibold ${m.tipo.startsWith('INGRESO') || m.tipo === 'VENTA' ? 'text-emerald-400' : 'text-red-400'}`}>{m.tipo.startsWith('INGRESO') || m.tipo === 'VENTA' ? '+' : '-'}{formatCurrency(m.monto)}</span>
                                </div>
                            ))}
                            {(movimientos as any[]).length === 0 && <p className="text-slate-500 text-sm">Sin movimientos</p>}
                        </div>
                    </div>
                </div>
            ) : (
                <div className="card text-center py-12">
                    <Wallet size={48} className="mx-auto mb-4 text-slate-600" />
                    <div className="text-slate-400">No hay caja abierta. Abre una caja para empezar a vender.</div>
                </div>
            )}

            {/* Historial */}
            {(historial as any[]).length > 0 && (
                <div className="card">
                    <h3 className="font-semibold text-white mb-4">Historial de Sesiones</h3>
                    <div className="space-y-2">
                        {(historial as any[]).slice(0, 5).map((s: any) => (
                            <div key={s.id} className="flex justify-between items-center py-2 border-b border-slate-800 last:border-0">
                                <div>
                                    <div className="text-sm font-medium text-white">{s.caja_nombre}</div>
                                    <div className="text-xs text-slate-400">{formatDateTime(s.apertura_at)} — {s.cajero_nombre}</div>
                                </div>
                                <span className={`badge ${s.estado === 'ABIERTA' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-slate-700 text-slate-400'}`}>{s.estado}</span>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Modal Abrir */}
            {showOpen && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-end md:items-center justify-center z-50 p-4">
                    <div className="bg-slate-800 rounded-3xl w-full max-w-sm p-6 border border-slate-700 space-y-4">
                        <div className="flex items-center justify-between"><h2 className="text-lg font-bold text-white">Abrir Caja</h2><button onClick={() => setShowOpen(false)}><X size={20} className="text-slate-400" /></button></div>
                        <div><label className="text-xs text-slate-400 block mb-1">Caja</label>
                            <select className="input-base" value={selectedCaja} onChange={e => setSelectedCaja(e.target.value)}>
                                <option value="">Seleccionar caja</option>
                                {(cajas as any[]).map((c: any) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
                            </select>
                        </div>
                        <div><label className="text-xs text-slate-400 block mb-1">Monto de Apertura (S/.)</label><input className="input-base" type="number" value={apertura} onChange={e => setApertura(e.target.value)} /></div>
                        <button onClick={() => openMutation.mutate()} disabled={!selectedCaja || openMutation.isPending} className="btn-success w-full flex items-center justify-center gap-2">
                            {openMutation.isPending ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <><Check size={16} /> Abrir Caja</>}
                        </button>
                    </div>
                </div>
            )}

            {/* Modal Movimiento */}
            {showMovimiento && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-end md:items-center justify-center z-50 p-4">
                    <div className="bg-slate-800 rounded-3xl w-full max-w-sm p-6 border border-slate-700 space-y-4">
                        <div className="flex items-center justify-between"><h2 className="text-lg font-bold text-white">Registrar Movimiento</h2><button onClick={() => setShowMovimiento(false)}><X size={20} className="text-slate-400" /></button></div>
                        <div><label className="text-xs text-slate-400 block mb-1">Tipo</label>
                            <select className="input-base" value={movForm.tipo} onChange={e => setMovForm(f => ({ ...f, tipo: e.target.value }))}>
                                <option value="INGRESO_EXTRA">Ingreso Extra</option>
                                <option value="EGRESO">Egreso / Gasto</option>
                            </select>
                        </div>
                        <div><label className="text-xs text-slate-400 block mb-1">Concepto</label><input className="input-base" placeholder="Descripción..." value={movForm.concepto} onChange={e => setMovForm(f => ({ ...f, concepto: e.target.value }))} /></div>
                        <div><label className="text-xs text-slate-400 block mb-1">Monto (S/.)</label><input className="input-base" type="number" value={movForm.monto} onChange={e => setMovForm(f => ({ ...f, monto: e.target.value }))} /></div>
                        <button onClick={() => movMutation.mutate()} disabled={!movForm.concepto || !movForm.monto || movMutation.isPending} className="btn-primary w-full flex items-center justify-center gap-2">
                            {movMutation.isPending ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <><Check size={16} /> Guardar</>}
                        </button>
                    </div>
                </div>
            )}
        </div>
    )
}
