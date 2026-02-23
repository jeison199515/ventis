import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { BarChart3, Calendar } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import { api } from '../lib/axios'
import { formatCurrency, formatDate } from '../lib/utils'

export default function Reportes() {
    const [tipo, setTipo] = useState<'diario' | 'rango'>('diario')
    const [fecha, setFecha] = useState(new Date().toISOString().split('T')[0])
    const [inicio, setInicio] = useState(new Date(Date.now() - 7 * 86400000).toISOString().split('T')[0])
    const [fin, setFin] = useState(new Date().toISOString().split('T')[0])

    const { data: reporte, isLoading } = useQuery({
        queryKey: ['reporte', tipo, fecha, inicio, fin],
        queryFn: async () => {
            const url = tipo === 'diario' ? `/reportes/diario?fecha=${fecha}` : `/reportes/rango?fecha_inicio=${inicio}&fecha_fin=${fin}`
            const r = await api.get(url)
            return r.data.data
        },
    })

    const grafDatos = (tipo === 'rango' ? reporte?.por_dia || [] : []).map((d: any) => ({
        fecha: formatDate(d.fecha), total: parseFloat(d.total),
    }))

    return (
        <div className="space-y-5">
            <div>
                <h1 className="text-2xl font-bold text-white">Reportes</h1>
                <p className="text-slate-400 text-sm">Análisis de ventas</p>
            </div>

            {/* Controls */}
            <div className="card flex flex-wrap gap-3 items-center">
                <div className="flex gap-2">
                    {[['diario', 'Diario'], ['rango', 'Por Rango']].map(([v, l]) => (
                        <button key={v} onClick={() => setTipo(v as any)}
                            className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${tipo === v ? 'bg-indigo-600 text-white' : 'bg-slate-700 text-slate-400 hover:text-white'}`}>{l}</button>
                    ))}
                </div>
                {tipo === 'diario' ? (
                    <div className="flex items-center gap-2 flex-1">
                        <Calendar size={16} className="text-slate-400" />
                        <input type="date" className="input-base" value={fecha} onChange={e => setFecha(e.target.value)} />
                    </div>
                ) : (
                    <div className="flex items-center gap-2 flex-1 flex-wrap">
                        <input type="date" className="input-base flex-1" value={inicio} onChange={e => setInicio(e.target.value)} />
                        <span className="text-slate-400">—</span>
                        <input type="date" className="input-base flex-1" value={fin} onChange={e => setFin(e.target.value)} />
                    </div>
                )}
            </div>

            {isLoading ? <div className="flex justify-center py-12"><div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" /></div> : reporte ? (
                <>
                    {/* KPI row */}
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                        {[
                            { label: tipo === 'diario' ? 'Ventas del Día' : 'Total Ventas', value: formatCurrency(reporte.resumen?.total_ventas || reporte.resumen?.total || 0) },
                            { label: 'N° Transacciones', value: reporte.resumen?.nro_ventas || reporte.resumen?.cantidad || 0 },
                            { label: 'Utilidad Bruta', value: formatCurrency(reporte.utilidad?.utilidad_bruta || 0) },
                        ].map(({ label, value }) => (
                            <div key={label} className="card">
                                <div className="text-2xl font-bold text-white">{value}</div>
                                <div className="text-xs text-slate-400 mt-1">{label}</div>
                            </div>
                        ))}
                    </div>

                    {/* Chart (rango only) */}
                    {tipo === 'rango' && grafDatos.length > 0 && (
                        <div className="card">
                            <div className="flex items-center gap-2 mb-4"><BarChart3 size={18} className="text-indigo-400" /><h2 className="font-semibold text-white">Ventas por Día</h2></div>
                            <ResponsiveContainer width="100%" height={200}>
                                <BarChart data={grafDatos}>
                                    <XAxis dataKey="fecha" tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
                                    <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={v => `S/.${v}`} />
                                    <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: '12px' }} formatter={(v: any) => [formatCurrency(v), 'Total']} />
                                    <Bar dataKey="total" fill="#6366f1" radius={[6, 6, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    )}

                    {/* Payment methods */}
                    {(reporte.por_metodo_pago || []).length > 0 && (
                        <div className="card">
                            <h2 className="font-semibold text-white mb-4">Por Método de Pago</h2>
                            <div className="space-y-3">
                                {reporte.por_metodo_pago.map((m: any) => (
                                    <div key={m.metodo_pago} className="flex justify-between items-center">
                                        <span className="text-slate-300">{m.metodo_pago}</span>
                                        <div className="text-right"><div className="font-semibold text-white">{formatCurrency(m.total)}</div><div className="text-xs text-slate-400">{m.cantidad} ventas</div></div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Top products */}
                    {(reporte.top_productos || []).length > 0 && (
                        <div className="card">
                            <h2 className="font-semibold text-white mb-4">🏆 Top Productos</h2>
                            <div className="space-y-3">
                                {reporte.top_productos.map((p: any, i: number) => (
                                    <div key={p.nombre} className="flex items-center gap-3">
                                        <span className="text-slate-500 w-5 font-bold">{i + 1}</span>
                                        <div className="flex-1"><div className="text-sm text-white">{p.nombre}</div><div className="text-xs text-slate-400">{p.cantidad} unidades</div></div>
                                        <div className="text-sm font-semibold text-emerald-400">{formatCurrency(p.ingresos)}</div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </>
            ) : null}
        </div>
    )
}
