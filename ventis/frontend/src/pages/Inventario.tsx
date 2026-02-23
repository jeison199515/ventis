import { useQuery } from '@tanstack/react-query'
import { AlertTriangle } from 'lucide-react'
import { api } from '../lib/axios'
import { formatCurrency } from '../lib/utils'

export default function Inventario() {
    const { data = [], isLoading } = useQuery({
        queryKey: ['inventario'],
        queryFn: async () => { const r = await api.get('/inventario'); return r.data.data },
        refetchInterval: 60000,
    })

    const bajo = (data as any[]).filter((i: any) => i.stock_actual <= i.stock_minimo)

    return (
        <div className="space-y-5">
            <div>
                <h1 className="text-2xl font-bold text-white">Inventario</h1>
                <p className="text-slate-400 text-sm">{(data as any[]).length} productos registrados</p>
            </div>

            {bajo.length > 0 && (
                <div className="p-4 bg-amber-500/10 border border-amber-500/30 rounded-2xl flex items-center gap-3">
                    <AlertTriangle size={20} className="text-amber-400 shrink-0" />
                    <div>
                        <div className="text-sm font-semibold text-amber-400">{bajo.length} producto(s) con stock bajo</div>
                        <div className="text-xs text-amber-400/70">{bajo.map((p: any) => p.nombre).slice(0, 3).join(', ')}{bajo.length > 3 ? '...' : ''}</div>
                    </div>
                </div>
            )}

            {isLoading ? (
                <div className="flex justify-center py-12"><div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" /></div>
            ) : (
                <div className="card p-0 overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="border-b border-slate-700">
                                <tr className="text-left text-slate-400">
                                    <th className="p-4 font-medium">Producto</th>
                                    <th className="p-4 font-medium text-center">Stock</th>
                                    <th className="p-4 font-medium text-center">Mínimo</th>
                                    <th className="p-4 font-medium text-right">Precio</th>
                                    <th className="p-4 font-medium text-right">Valor</th>
                                </tr>
                            </thead>
                            <tbody>
                                {(data as any[]).map((item: any) => (
                                    <tr key={item.producto_id} className="border-b border-slate-800 hover:bg-slate-800/50 transition-colors">
                                        <td className="p-4">
                                            <div className="font-medium text-white">{item.nombre}</div>
                                            <div className="text-xs text-slate-400">{item.categoria_icono} {item.categoria_nombre || 'Sin categoría'}</div>
                                        </td>
                                        <td className="p-4 text-center">
                                            <span className={`badge ${item.stock_actual <= item.stock_minimo ? 'bg-red-500/20 text-red-400' : 'bg-emerald-500/20 text-emerald-400'}`}>
                                                {item.stock_actual} {item.unidad}
                                            </span>
                                        </td>
                                        <td className="p-4 text-center text-slate-400">{item.stock_minimo}</td>
                                        <td className="p-4 text-right text-slate-300">{formatCurrency(item.precio_venta)}</td>
                                        <td className="p-4 text-right font-semibold text-white">{formatCurrency(item.stock_actual * parseFloat(item.precio_costo))}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    )
}
