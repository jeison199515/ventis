import { useState } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import { Plus, Pencil, Trash2, Search, X, Check } from 'lucide-react'
import { toast } from 'sonner'
import { api } from '../lib/axios'
import { queryClient } from '../lib/queryClient'
import { formatCurrency, getErrorMessage } from '../lib/utils'

const EMPTY = { nombre: '', precio_venta: '', precio_costo: '', categoria_id: '', codigo_barras: '', unidad: 'UND', stock_inicial: '0', stock_minimo: '5' }

export default function Productos() {
    const [search, setSearch] = useState('')
    const [modal, setModal] = useState<null | typeof EMPTY & { id?: string }>(null)

    const { data: prods = [], isLoading } = useQuery({
        queryKey: ['productos', search],
        queryFn: async () => { const r = await api.get('/productos', { params: { search: search || undefined } }); return r.data.data },
    })
    const { data: cats = [] } = useQuery({ queryKey: ['categorias'], queryFn: async () => { const r = await api.get('/categorias'); return r.data.data } })

    const saveMutation = useMutation({
        mutationFn: async (form: any) => {
            if (form.id) return api.put(`/productos/${form.id}`, form)
            return api.post('/productos', form)
        },
        onSuccess: () => { toast.success('Producto guardado'); queryClient.invalidateQueries({ queryKey: ['productos'] }); setModal(null) },
        onError: (err) => toast.error(getErrorMessage(err)),
    })

    const deleteMutation = useMutation({
        mutationFn: async (id: string) => api.delete(`/productos/${id}`),
        onSuccess: () => { toast.success('Producto eliminado'); queryClient.invalidateQueries({ queryKey: ['productos'] }) },
        onError: (err) => toast.error(getErrorMessage(err)),
    })

    return (
        <div className="space-y-5">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-white">Productos</h1>
                    <p className="text-slate-400 text-sm">{(prods as any[]).length} productos</p>
                </div>
                <button onClick={() => setModal({ ...EMPTY })} className="btn-primary flex items-center gap-2"><Plus size={18} /> Nuevo</button>
            </div>

            <div className="relative">
                <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                <input className="input-base pl-11" placeholder="Buscar productos..." value={search} onChange={e => setSearch(e.target.value)} />
            </div>

            {isLoading ? <div className="flex justify-center py-12"><div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" /></div> : (
                <div className="card p-0 overflow-hidden">
                    <table className="w-full text-sm">
                        <thead className="border-b border-slate-700">
                            <tr className="text-slate-400 text-left">
                                <th className="p-4 font-medium">Nombre</th>
                                <th className="p-4 font-medium">Categoría</th>
                                <th className="p-4 font-medium text-right">Precio</th>
                                <th className="p-4 font-medium text-right">Costo</th>
                                <th className="p-4 font-medium text-center">Stock</th>
                                <th className="p-4"></th>
                            </tr>
                        </thead>
                        <tbody>
                            {(prods as any[]).map((p: any) => (
                                <tr key={p.id} className="border-b border-slate-800 hover:bg-slate-800/50">
                                    <td className="p-4">
                                        <div className="font-medium text-white">{p.nombre}</div>
                                        <div className="text-xs text-slate-500">{p.codigo_barras || '—'}</div>
                                    </td>
                                    <td className="p-4 text-slate-400 text-xs">{p.categoria_icono} {p.categoria_nombre || '—'}</td>
                                    <td className="p-4 text-right font-semibold text-indigo-400">{formatCurrency(p.precio_venta)}</td>
                                    <td className="p-4 text-right text-slate-400">{formatCurrency(p.precio_costo)}</td>
                                    <td className="p-4 text-center">
                                        <span className={`badge ${parseFloat(p.stock_actual) <= parseFloat(p.stock_minimo) ? 'bg-red-500/20 text-red-400' : 'bg-emerald-500/20 text-emerald-400'}`}>{p.stock_actual}</span>
                                    </td>
                                    <td className="p-4">
                                        <div className="flex gap-2 justify-end">
                                            <button onClick={() => setModal({ id: p.id, nombre: p.nombre, precio_venta: p.precio_venta, precio_costo: p.precio_costo, categoria_id: p.categoria_id || '', codigo_barras: p.codigo_barras || '', unidad: p.unidad, stock_inicial: p.stock_actual, stock_minimo: p.stock_minimo })}
                                                className="p-2 hover:bg-slate-700 rounded-lg text-slate-400 hover:text-white transition-all"><Pencil size={15} /></button>
                                            <button onClick={() => confirm('¿Eliminar producto?') && deleteMutation.mutate(p.id)}
                                                className="p-2 hover:bg-red-500/10 rounded-lg text-slate-400 hover:text-red-400 transition-all"><Trash2 size={15} /></button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {/* Modal */}
            {modal && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-end md:items-center justify-center z-50 p-4">
                    <div className="bg-slate-800 rounded-3xl w-full max-w-md p-6 border border-slate-700 space-y-4">
                        <div className="flex items-center justify-between">
                            <h2 className="text-lg font-bold text-white">{modal.id ? 'Editar' : 'Nuevo'} Producto</h2>
                            <button onClick={() => setModal(null)} className="text-slate-400 hover:text-white"><X size={20} /></button>
                        </div>
                        {([
                            { field: 'nombre', label: 'Nombre', type: 'text', required: true },
                            { field: 'codigo_barras', label: 'Código de Barras', type: 'text' },
                            { field: 'precio_venta', label: 'Precio Venta', type: 'number' },
                            { field: 'precio_costo', label: 'Precio Costo', type: 'number' },
                            { field: 'stock_inicial', label: 'Stock Inicial', type: 'number' },
                            { field: 'stock_minimo', label: 'Stock Mínimo', type: 'number' },
                        ] as const).map(({ field, label, type }) => (
                            <div key={field}>
                                <label className="text-xs text-slate-400 mb-1 block">{label}</label>
                                <input className="input-base" type={type} value={(modal as any)[field]}
                                    onChange={e => setModal((m: any) => ({ ...m, [field]: e.target.value }))} />
                            </div>
                        ))}
                        <div>
                            <label className="text-xs text-slate-400 mb-1 block">Categoría</label>
                            <select className="input-base" value={modal.categoria_id}
                                onChange={e => setModal((m: any) => ({ ...m, categoria_id: e.target.value }))}>
                                <option value="">Sin categoría</option>
                                {(cats as any[]).map((c: any) => <option key={c.id} value={c.id}>{c.icono} {c.nombre}</option>)}
                            </select>
                        </div>
                        <div className="flex gap-2 pt-2">
                            <button onClick={() => setModal(null)} className="btn-ghost flex-1">Cancelar</button>
                            <button onClick={() => saveMutation.mutate(modal)} disabled={saveMutation.isPending}
                                className="btn-primary flex-1 flex items-center justify-center gap-2">
                                {saveMutation.isPending ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <><Check size={16} /> Guardar</>}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
