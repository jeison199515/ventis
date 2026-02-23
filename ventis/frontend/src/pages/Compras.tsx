import { useState } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import { Plus, ShoppingBag, X, Check } from 'lucide-react'
import { toast } from 'sonner'
import { api } from '../lib/axios'
import { queryClient } from '../lib/queryClient'
import { formatCurrency, formatDateTime, getErrorMessage } from '../lib/utils'

export default function Compras() {
    const [showModal, setShowModal] = useState(false)
    const [proveedor, setProveedor] = useState('')
    const [nroFact, setNroFact] = useState('')
    const [items, setItems] = useState([{ producto_id: '', cantidad: 1, precio_costo: 0 }])

    const { data: compras = [], isLoading } = useQuery({ queryKey: ['compras'], queryFn: async () => { const r = await api.get('/compras'); return r.data.data } })
    const { data: proveedores = [] } = useQuery({ queryKey: ['proveedores'], queryFn: async () => { const r = await api.get('/proveedores'); return r.data.data } })
    const { data: productos = [] } = useQuery({ queryKey: ['productos', ''], queryFn: async () => { const r = await api.get('/productos'); return r.data.data } })

    const saveMutation = useMutation({
        mutationFn: () => api.post('/compras', { proveedor_id: proveedor, nro_factura: nroFact, items }),
        onSuccess: () => { toast.success('Compra registrada'); queryClient.invalidateQueries({ queryKey: ['compras', 'inventario'] }); setShowModal(false); setItems([{ producto_id: '', cantidad: 1, precio_costo: 0 }]); setProveedor(''); setNroFact('') },
        onError: (err) => toast.error(getErrorMessage(err)),
    })

    const totalCompra = items.reduce((s, i) => s + i.cantidad * i.precio_costo, 0)

    return (
        <div className="space-y-5">
            <div className="flex items-center justify-between">
                <div><h1 className="text-2xl font-bold text-white">Compras</h1></div>
                <button onClick={() => setShowModal(true)} className="btn-primary flex items-center gap-2"><Plus size={18} />Nueva Compra</button>
            </div>
            {isLoading ? <div className="flex justify-center py-12"><div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" /></div> : (
                <div className="space-y-3">
                    {(compras as any[]).map((c: any) => (
                        <div key={c.id} className="card flex flex-col md:flex-row md:items-center gap-3">
                            <div className="w-10 h-10 bg-blue-500/20 rounded-xl flex items-center justify-center shrink-0"><ShoppingBag size={18} className="text-blue-400" /></div>
                            <div className="flex-1">
                                <div className="flex gap-2 items-center"><span className="font-semibold text-white">{c.proveedor_nombre || 'Sin proveedor'}</span>{c.nro_factura && <span className="badge bg-slate-700 text-slate-400">F: {c.nro_factura}</span>}</div>
                                <div className="text-xs text-slate-400 mt-0.5">{formatDateTime(c.created_at)} — {c.usuario_nombre}</div>
                                <div className="text-xs text-slate-400 mt-1">{(c.items || []).map((i: any) => i.nombre).join(', ')}</div>
                            </div>
                            <div className="text-right"><div className="text-lg font-bold text-white">{formatCurrency(c.total)}</div></div>
                        </div>
                    ))}
                    {(compras as any[]).length === 0 && <div className="text-center py-12 text-slate-500">Sin compras registradas</div>}
                </div>
            )}
            {showModal && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-start justify-center z-50 p-4 overflow-y-auto">
                    <div className="bg-slate-800 rounded-3xl w-full max-w-lg p-6 border border-slate-700 space-y-4 my-4">
                        <div className="flex items-center justify-between"><h2 className="text-lg font-bold text-white">Nueva Compra</h2><button onClick={() => setShowModal(false)}><X size={20} className="text-slate-400" /></button></div>
                        <div><label className="text-xs text-slate-400 mb-1 block">Proveedor</label>
                            <select className="input-base" value={proveedor} onChange={e => setProveedor(e.target.value)}>
                                <option value="">Sin proveedor</option>
                                {(proveedores as any[]).map((p: any) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
                            </select>
                        </div>
                        <div><label className="text-xs text-slate-400 mb-1 block">Nro. Factura</label><input className="input-base" value={nroFact} onChange={e => setNroFact(e.target.value)} /></div>
                        <div className="space-y-2">
                            <label className="text-xs text-slate-400 block">Productos</label>
                            {items.map((item, idx) => (
                                <div key={idx} className="flex gap-2">
                                    <select className="input-base flex-1 text-sm" value={item.producto_id} onChange={e => setItems(it => it.map((i, j) => j === idx ? { ...i, producto_id: e.target.value } : i))}>
                                        <option value="">Seleccionar</option>
                                        {(productos as any[]).map((p: any) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
                                    </select>
                                    <input className="input-base w-20 text-sm text-center" type="number" placeholder="Cant." min="1" value={item.cantidad} onChange={e => setItems(it => it.map((i, j) => j === idx ? { ...i, cantidad: parseInt(e.target.value) || 1 } : i))} />
                                    <input className="input-base w-28 text-sm text-right" type="number" step="0.01" placeholder="Costo" value={item.precio_costo || ''} onChange={e => setItems(it => it.map((i, j) => j === idx ? { ...i, precio_costo: parseFloat(e.target.value) || 0 } : i))} />
                                    {items.length > 1 && <button onClick={() => setItems(it => it.filter((_, j) => j !== idx))} className="text-red-400 hover:text-red-300"><X size={18} /></button>}
                                </div>
                            ))}
                            <button onClick={() => setItems(it => [...it, { producto_id: '', cantidad: 1, precio_costo: 0 }])} className="btn-ghost text-xs flex items-center gap-1"><Plus size={14} />Agregar ítem</button>
                        </div>
                        <div className="flex justify-between items-center text-sm font-semibold"><span className="text-slate-400">Total</span><span className="text-xl text-white">{formatCurrency(totalCompra)}</span></div>
                        <button onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending || items.some(i => !i.producto_id)} className="btn-primary w-full flex items-center justify-center gap-2">
                            {saveMutation.isPending ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <><Check size={16} />Registrar Compra</>}
                        </button>
                    </div>
                </div>
            )}
        </div>
    )
}
