import { useState } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import { Plus, FileText, X, Check } from 'lucide-react'
import { toast } from 'sonner'
import { api } from '../lib/axios'
import { queryClient } from '../lib/queryClient'
import { formatCurrency, formatDateTime, getErrorMessage } from '../lib/utils'

export default function Proformas() {
    const [showModal, setShowModal] = useState(false)
    const [cliente, setCliente] = useState('')
    const [notas, setNotas] = useState('')
    const [items, setItems] = useState([{ producto_id: '', cantidad: 1, precio_unitario: 0 }])

    const { data: proformas = [], isLoading } = useQuery({ queryKey: ['proformas'], queryFn: async () => { const r = await api.get('/proformas'); return r.data.data } })
    const { data: clientes = [] } = useQuery({ queryKey: ['clientes', ''], queryFn: async () => { const r = await api.get('/clientes'); return r.data.data } })
    const { data: productos = [] } = useQuery({ queryKey: ['productos', ''], queryFn: async () => { const r = await api.get('/productos'); return r.data.data } })

    const saveMutation = useMutation({
        mutationFn: () => api.post('/proformas', { cliente_id: cliente || null, items, notas }),
        onSuccess: () => { toast.success('Proforma creada'); queryClient.invalidateQueries({ queryKey: ['proformas'] }); setShowModal(false); setItems([{ producto_id: '', cantidad: 1, precio_unitario: 0 }]) },
        onError: (err) => toast.error(getErrorMessage(err)),
    })

    const total = items.reduce((s, i) => s + i.cantidad * i.precio_unitario, 0)

    return (
        <div className="space-y-5">
            <div className="flex items-center justify-between">
                <div><h1 className="text-2xl font-bold text-white">Proformas / Cotizaciones</h1></div>
                <button onClick={() => setShowModal(true)} className="btn-primary flex items-center gap-2"><Plus size={18} />Nueva</button>
            </div>
            {isLoading ? <div className="flex justify-center py-12"><div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" /></div> : (
                <div className="space-y-3">
                    {(proformas as any[]).map((p: any) => (
                        <div key={p.id} className="card flex items-center gap-4">
                            <div className="w-10 h-10 bg-purple-500/20 rounded-xl flex items-center justify-center shrink-0"><FileText size={18} className="text-purple-400" /></div>
                            <div className="flex-1">
                                <div className="flex gap-2 items-center"><span className="font-semibold text-indigo-400">{p.nro_proforma}</span><span className={`badge ${p.estado === 'ACEPTADA' ? 'bg-emerald-500/20 text-emerald-400' : p.estado === 'RECHAZADA' ? 'bg-red-500/20 text-red-400' : 'bg-amber-500/20 text-amber-400'}`}>{p.estado}</span></div>
                                <div className="text-xs text-slate-400">{p.cliente_nombre || 'Sin cliente'} — {formatDateTime(p.created_at)}</div>
                                {p.notas && <div className="text-xs text-slate-500 mt-0.5">{p.notas}</div>}
                            </div>
                            <div className="text-lg font-bold text-white">{formatCurrency(p.total)}</div>
                        </div>
                    ))}
                    {(proformas as any[]).length === 0 && <div className="text-center py-12 text-slate-500">Sin proformas</div>}
                </div>
            )}

            {showModal && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-start justify-center z-50 p-4 overflow-y-auto">
                    <div className="bg-slate-800 rounded-3xl w-full max-w-lg p-6 border border-slate-700 space-y-4 my-4">
                        <div className="flex items-center justify-between"><h2 className="text-lg font-bold text-white">Nueva Proforma</h2><button onClick={() => setShowModal(false)}><X size={20} className="text-slate-400" /></button></div>
                        <div><label className="text-xs text-slate-400 mb-1 block">Cliente</label>
                            <select className="input-base" value={cliente} onChange={e => setCliente(e.target.value)}>
                                <option value="">Sin cliente</option>
                                {(clientes as any[]).map((c: any) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
                            </select>
                        </div>
                        <div className="space-y-2">
                            <label className="text-xs text-slate-400 block">Productos</label>
                            {items.map((item, idx) => (
                                <div key={idx} className="flex gap-2">
                                    <select className="input-base flex-1 text-sm" value={item.producto_id} onChange={e => setItems(it => it.map((i, j) => j === idx ? { ...i, producto_id: e.target.value, precio_unitario: parseFloat((productos as any[]).find(p => p.id === e.target.value)?.precio_venta || '0') } : i))}>
                                        <option value="">Seleccionar</option>
                                        {(productos as any[]).map((p: any) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
                                    </select>
                                    <input className="input-base w-20 text-sm text-center" type="number" min="1" value={item.cantidad} onChange={e => setItems(it => it.map((i, j) => j === idx ? { ...i, cantidad: parseInt(e.target.value) || 1 } : i))} />
                                    <input className="input-base w-28 text-sm text-right" type="number" step="0.01" value={item.precio_unitario || ''} onChange={e => setItems(it => it.map((i, j) => j === idx ? { ...i, precio_unitario: parseFloat(e.target.value) || 0 } : i))} />
                                    {items.length > 1 && <button onClick={() => setItems(it => it.filter((_, j) => j !== idx))} className="text-red-400"><X size={18} /></button>}
                                </div>
                            ))}
                            <button onClick={() => setItems(it => [...it, { producto_id: '', cantidad: 1, precio_unitario: 0 }])} className="btn-ghost text-xs flex items-center gap-1"><Plus size={14} />Agregar</button>
                        </div>
                        <div><label className="text-xs text-slate-400 mb-1 block">Notas</label><textarea className="input-base" rows={2} value={notas} onChange={e => setNotas(e.target.value)} /></div>
                        <div className="flex justify-between text-sm font-semibold"><span className="text-slate-400">Total</span><span className="text-xl text-white">{formatCurrency(total)}</span></div>
                        <button onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending || items.some(i => !i.producto_id)} className="btn-primary w-full flex items-center justify-center gap-2">
                            {saveMutation.isPending ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <><Check size={16} />Crear Proforma</>}
                        </button>
                    </div>
                </div>
            )}
        </div>
    )
}
