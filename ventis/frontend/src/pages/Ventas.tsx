import { useQuery, useMutation } from '@tanstack/react-query'
import { api } from '../lib/axios'
import { formatCurrency, formatDateTime, getErrorMessage } from '../lib/utils'
import { toast } from 'sonner'
import { queryClient } from '../lib/queryClient'
import { XCircle } from 'lucide-react'

export default function Ventas() {
    const { data: ventas = [], isLoading } = useQuery({
        queryKey: ['ventas'],
        queryFn: async () => { const r = await api.get('/ventas'); return r.data.data },
        refetchInterval: 30000,
    })

    const anularMutation = useMutation({
        mutationFn: async (id: string) => api.patch(`/ventas/${id}/anular`, { motivo: 'Anulación manual' }),
        onSuccess: () => { toast.success('Venta anulada'); queryClient.invalidateQueries({ queryKey: ['ventas'] }) },
        onError: (err: any) => toast.error(getErrorMessage(err)),
    })

    return (
        <div className="space-y-5">
            <div><h1 className="text-2xl font-bold text-white">Historial de Ventas</h1></div>
            {isLoading ? <div className="flex justify-center py-12"><div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" /></div> : (
                <div className="card p-0 overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="border-b border-slate-700">
                                <tr className="text-slate-400 text-left">
                                    <th className="p-4 font-medium">Comprobante</th>
                                    <th className="p-4 font-medium">Cliente</th>
                                    <th className="p-4 font-medium">Cajero</th>
                                    <th className="p-4 font-medium text-center">Método</th>
                                    <th className="p-4 font-medium text-right">Total</th>
                                    <th className="p-4 font-medium text-center">Estado</th>
                                    <th className="p-4 font-medium">Fecha</th>
                                    <th className="p-4"></th>
                                </tr>
                            </thead>
                            <tbody>
                                {(ventas as any[]).map((v: any) => (
                                    <tr key={v.id} className="border-b border-slate-800 hover:bg-slate-800/50">
                                        <td className="p-4 font-medium text-indigo-400">{v.nro_comprobante}</td>
                                        <td className="p-4 text-slate-300">{v.cliente_nombre || '—'}</td>
                                        <td className="p-4 text-slate-400">{v.cajero_nombre}</td>
                                        <td className="p-4 text-center"><span className="badge bg-slate-700 text-slate-300">{v.metodo_pago}</span></td>
                                        <td className="p-4 text-right font-bold text-white">{formatCurrency(v.total)}</td>
                                        <td className="p-4 text-center">
                                            <span className={`badge ${v.estado === 'COMPLETADA' ? 'bg-emerald-500/20 text-emerald-400' : v.estado === 'ANULADA' ? 'bg-red-500/20 text-red-400' : 'bg-amber-500/20 text-amber-400'}`}>{v.estado}</span>
                                        </td>
                                        <td className="p-4 text-slate-400 text-xs">{formatDateTime(v.created_at)}</td>
                                        <td className="p-4">
                                            {v.estado === 'COMPLETADA' && (
                                                <button onClick={() => confirm('¿Anular venta?') && anularMutation.mutate(v.id)}
                                                    className="p-2 hover:bg-red-500/10 rounded-lg text-slate-400 hover:text-red-400 transition-all"><XCircle size={16} /></button>
                                            )}
                                        </td>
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
