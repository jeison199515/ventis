import { useQuery } from '@tanstack/react-query'
import { TrendingUp, ShoppingBag, AlertTriangle, DollarSign, BarChart2 } from 'lucide-react'
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import { api } from '../lib/axios'
import { formatCurrency, formatDate } from '../lib/utils'

export default function Dashboard() {
    const { data, isLoading } = useQuery({
        queryKey: ['dashboard'],
        queryFn: async () => { const r = await api.get('/dashboard'); return r.data.data },
        refetchInterval: 30000,
    })

    if (isLoading) return (
        <div className="flex items-center justify-center h-64">
            <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
        </div>
    )

    const d = data || {}
    const graficoDatos = (d.ventas_grafico || []).map((v: any) => ({
        fecha: formatDate(v.fecha),
        total: parseFloat(v.total),
    }))

    return (
        <div className="space-y-5">
            <div>
                <h1 className="text-2xl font-bold text-white">Dashboard</h1>
                <p className="text-slate-400 text-sm">Hoy, {new Date().toLocaleDateString('es-PE', { weekday: 'long', day: '2-digit', month: 'long' })}</p>
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {[
                    { label: 'Ventas Hoy', value: formatCurrency(d.ventas_hoy?.total || 0), sub: `${d.ventas_hoy?.cantidad || 0} transacciones`, icon: ShoppingBag, color: 'indigo' },
                    { label: 'Utilidad Hoy', value: formatCurrency(d.utilidad_hoy || 0), sub: 'Ganancia bruta', icon: TrendingUp, color: 'emerald' },
                    { label: 'Ventas del Mes', value: formatCurrency(d.ventas_mes?.total || 0), sub: `${d.ventas_mes?.cantidad || 0} ventas`, icon: DollarSign, color: 'blue' },
                    { label: 'Stock Bajo', value: d.stock_bajo || 0, sub: 'productos bajo mínimo', icon: AlertTriangle, color: 'amber' },
                ].map(({ label, value, sub, icon: Icon, color }) => (
                    <div key={label} className="card">
                        <div className={`w-10 h-10 rounded-xl mb-3 flex items-center justify-center bg-${color}-500/20`}>
                            <Icon size={20} className={`text-${color}-400`} />
                        </div>
                        <div className="text-xl font-bold text-white">{value}</div>
                        <div className="text-sm text-slate-300 font-medium">{label}</div>
                        <div className="text-xs text-slate-500 mt-0.5">{sub}</div>
                    </div>
                ))}
            </div>

            {/* Chart */}
            {graficoDatos.length > 0 && (
                <div className="card">
                    <div className="flex items-center gap-2 mb-4">
                        <BarChart2 size={18} className="text-indigo-400" />
                        <h2 className="font-semibold text-white">Ventas Últimos 7 Días</h2>
                    </div>
                    <ResponsiveContainer width="100%" height={200}>
                        <AreaChart data={graficoDatos}>
                            <defs>
                                <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                                </linearGradient>
                            </defs>
                            <XAxis dataKey="fecha" tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
                            <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={v => `S/.${v}`} />
                            <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: '12px', color: '#f1f5f9' }}
                                formatter={(v: any) => [formatCurrency(v), 'Total']} />
                            <Area type="monotone" dataKey="total" stroke="#6366f1" strokeWidth={2} fill="url(#colorTotal)" />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>
            )}

            {/* Top Productos */}
            {d.top_productos?.length > 0 && (
                <div className="card">
                    <h2 className="font-semibold text-white mb-4">🏆 Top Productos Hoy</h2>
                    <div className="space-y-3">
                        {d.top_productos.map((p: any, i: number) => (
                            <div key={p.nombre} className="flex items-center gap-3">
                                <span className="text-lg font-bold text-slate-500 w-6">{i + 1}</span>
                                <div className="flex-1">
                                    <div className="text-sm font-medium text-white">{p.nombre}</div>
                                    <div className="text-xs text-slate-400">{p.total_vendido} unidades</div>
                                </div>
                                <div className="text-sm font-semibold text-emerald-400">{formatCurrency(p.total_ingresos)}</div>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    )
}
