import { useState, useRef } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import { Search, Plus, Minus, Trash2, ShoppingCart, Check, X, ChevronLeft } from 'lucide-react'
import { toast } from 'sonner'
import { api } from '../lib/axios'
import { useCartStore } from '../store/cartStore'
import { useAuthStore } from '../store/authStore'
import { queryClient } from '../lib/queryClient'
import { formatCurrency, getErrorMessage } from '../lib/utils'

type Step = 1 | 2 | 3

export default function POS() {
    const [step, setStep] = useState<Step>(1)
    const [search, setSearch] = useState('')
    const [metodo, setMetodo] = useState('EFECTIVO')
    const [montoRecibido, setMontoRecibido] = useState('')
    const [catFilter, setCatFilter] = useState('')
    const searchRef = useRef<HTMLInputElement>(null)
    useAuthStore()
    const cart = useCartStore()

    const { data: sesionData } = useQuery({
        queryKey: ['caja-activa'],
        queryFn: async () => { const r = await api.get('/caja/activa'); return r.data.data },
        staleTime: 60000,
    })

    const { data: productosData } = useQuery({
        queryKey: ['productos', search, catFilter],
        queryFn: async () => { const r = await api.get('/productos', { params: { search, categoria_id: catFilter || undefined } }); return r.data.data },
        staleTime: search ? 0 : 300000,
    })

    const { data: categoriasData } = useQuery({
        queryKey: ['categorias'],
        queryFn: async () => { const r = await api.get('/categorias'); return r.data.data },
        staleTime: 600000,
    })

    const registrarMutation = useMutation({
        mutationFn: async () => {
            if (!sesionData?.id) throw new Error('Debes abrir una caja antes de vender')
            const items = cart.items.map(i => ({
                producto_id: i.productId, cantidad: i.qty,
                precio_unitario: i.precio_venta, precio_costo: i.precio_costo
            }))
            const r = await api.post('/ventas', {
                sesion_caja_id: sesionData.id, metodo_pago: metodo, items,
                monto_recibido: parseFloat(montoRecibido) || cart.total(),
            })
            return r.data.data
        },
        onSuccess: (data) => {
            toast.success(`✅ Venta ${data.nro_comprobante} — Total: ${formatCurrency(data.total)}`)
            cart.clear()
            setStep(1)
            setMontoRecibido('')
            queryClient.invalidateQueries({ queryKey: ['inventario'] })
            queryClient.invalidateQueries({ queryKey: ['dashboard'] })
            queryClient.invalidateQueries({ queryKey: ['productos'] })
        },
        onError: (err) => toast.error(getErrorMessage(err)),
    })

    const total = cart.total()
    const vuelto = (parseFloat(montoRecibido) || 0) - total

    return (
        <div className="flex flex-col h-screen bg-slate-900">
            {/* Step indicator */}
            <div className="flex items-center gap-2 p-4 bg-slate-800 border-b border-slate-700">
                {[1, 2, 3].map(s => (
                    <div key={s} className="flex items-center gap-2">
                        <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-all ${step === s ? 'bg-indigo-500 text-white' : step > s ? 'bg-emerald-500 text-white' : 'bg-slate-700 text-slate-400'
                            }`}>{step > s ? <Check size={14} /> : s}</div>
                        {s < 3 && <div className={`flex-1 h-0.5 w-8 ${step > s ? 'bg-emerald-500' : 'bg-slate-700'}`} />}
                    </div>
                ))}
                <span className="ml-auto text-sm font-medium text-slate-300">
                    {step === 1 ? 'Seleccionar Productos' : step === 2 ? 'Revisar Carrito' : 'Cobrar'}
                </span>
            </div>

            {/* STEP 1: Products */}
            {step === 1 && (
                <div className="flex-1 flex flex-col overflow-hidden">
                    {/* Search */}
                    <div className="p-3 bg-slate-800/50">
                        <div className="relative">
                            <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                            <input ref={searchRef} className="input-base pl-11" placeholder="Buscar producto o código de barras..."
                                value={search} onChange={e => setSearch(e.target.value)} autoFocus />
                        </div>
                        {/* Category filter */}
                        <div className="flex gap-2 mt-2 overflow-x-auto pb-1">
                            <button onClick={() => setCatFilter('')}
                                className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all ${!catFilter ? 'bg-indigo-600 text-white' : 'bg-slate-700 text-slate-400'}`}>
                                Todos
                            </button>
                            {(categoriasData || []).map((c: any) => (
                                <button key={c.id} onClick={() => setCatFilter(c.id === catFilter ? '' : c.id)}
                                    className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all ${catFilter === c.id ? 'bg-indigo-600 text-white' : 'bg-slate-700 text-slate-400'}`}>
                                    {c.icono} {c.nombre}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Products Grid */}
                    <div className="flex-1 overflow-y-auto p-3">
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2">
                            {(productosData || []).map((p: any) => (
                                <button key={p.id} onClick={() => {
                                    cart.addItem({ productId: p.id, nombre: p.nombre, precio_venta: parseFloat(p.precio_venta), precio_costo: parseFloat(p.precio_costo), unidad: p.unidad })
                                    toast.success(`${p.nombre} añadido`, { duration: 1000 })
                                }}
                                    className="flex flex-col items-center justify-center bg-slate-800 hover:bg-slate-700 active:scale-95 border border-slate-700 hover:border-indigo-500/50 rounded-2xl p-3 text-center transition-all duration-150 min-h-[90px] group"
                                >
                                    <span className="text-2xl mb-1">{p.categoria_icono || '📦'}</span>
                                    <span className="text-xs font-medium text-slate-200 leading-tight line-clamp-2">{p.nombre}</span>
                                    <span className="text-sm font-bold text-indigo-400 mt-1">{formatCurrency(p.precio_venta)}</span>
                                    {p.stock_actual <= p.stock_minimo && (
                                        <span className="text-[10px] text-amber-400 mt-0.5">⚠ Stock bajo</span>
                                    )}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Cart preview */}
                    {cart.items.length > 0 && (
                        <div className="p-3 bg-slate-800 border-t border-slate-700">
                            <button onClick={() => setStep(2)}
                                className="btn-primary w-full flex items-center justify-between">
                                <span className="flex items-center gap-2">
                                    <ShoppingCart size={18} />
                                    Ver Carrito ({cart.itemCount()})
                                </span>
                                <span className="font-bold">{formatCurrency(total)}</span>
                            </button>
                        </div>
                    )}
                </div>
            )}

            {/* STEP 2: Cart Review */}
            {step === 2 && (
                <div className="flex-1 flex flex-col overflow-hidden">
                    <div className="flex-1 overflow-y-auto">
                        {cart.items.length === 0 ? (
                            <div className="flex items-center justify-center h-full text-slate-500">
                                <div className="text-center"><ShoppingCart size={48} className="mx-auto mb-2 opacity-30" /><p>Carrito vacío</p></div>
                            </div>
                        ) : (
                            <div className="p-3 space-y-2">
                                {cart.items.map(item => (
                                    <div key={item.productId} className="card bg-slate-800 flex items-center gap-3">
                                        <div className="flex-1 min-w-0">
                                            <div className="text-sm font-medium text-white truncate">{item.nombre}</div>
                                            <div className="text-xs text-slate-400">{formatCurrency(item.precio_venta)} c/u</div>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <button onClick={() => cart.updateQty(item.productId, item.qty - 1)}
                                                className="w-8 h-8 bg-slate-700 rounded-lg flex items-center justify-center text-slate-300 hover:bg-slate-600 active:scale-95">
                                                <Minus size={14} />
                                            </button>
                                            <span className="w-8 text-center text-sm font-bold text-white">{item.qty}</span>
                                            <button onClick={() => cart.updateQty(item.productId, item.qty + 1)}
                                                className="w-8 h-8 bg-slate-700 rounded-lg flex items-center justify-center text-slate-300 hover:bg-slate-600 active:scale-95">
                                                <Plus size={14} />
                                            </button>
                                        </div>
                                        <div className="text-sm font-bold text-indigo-400 w-20 text-right">{formatCurrency(item.precio_venta * item.qty)}</div>
                                        <button onClick={() => cart.removeItem(item.productId)}
                                            className="text-red-400 hover:text-red-300 ml-1"><Trash2 size={16} /></button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                    {/* Total + actions */}
                    <div className="p-3 bg-slate-800 border-t border-slate-700 space-y-3">
                        <div className="flex justify-between items-center">
                            <span className="text-slate-400">Total</span>
                            <span className="text-2xl font-bold text-white">{formatCurrency(total)}</span>
                        </div>
                        <div className="flex gap-2">
                            <button onClick={() => setStep(1)} className="btn-ghost flex-1 flex items-center justify-center gap-2">
                                <ChevronLeft size={18} />Agregar
                            </button>
                            <button onClick={() => setStep(3)} disabled={cart.items.length === 0}
                                className="btn-primary flex-2 flex-1 flex items-center justify-center gap-2">
                                Cobrar <span className="font-bold">{formatCurrency(total)}</span>
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* STEP 3: Payment */}
            {step === 3 && (
                <div className="flex-1 flex flex-col overflow-y-auto p-4 space-y-4">
                    <div className="card text-center">
                        <div className="text-slate-400 text-sm mb-1">Total a cobrar</div>
                        <div className="text-4xl font-bold text-white">{formatCurrency(total)}</div>
                    </div>

                    {/* Payment method */}
                    <div>
                        <label className="block text-sm text-slate-400 mb-2">Método de pago</label>
                        <div className="grid grid-cols-3 gap-2">
                            {[
                                { value: 'EFECTIVO', label: '💵 Efectivo' },
                                { value: 'YAPE', label: '📱 Yape' },
                                { value: 'TARJETA', label: '💳 Tarjeta' },
                                { value: 'PLIN', label: '📲 Plin' },
                                { value: 'MIXTO', label: '🔀 Mixto' },
                                { value: 'CREDITO', label: '📋 Crédito' },
                            ].map(({ value, label }) => (
                                <button key={value} onClick={() => setMetodo(value)}
                                    className={`py-3 rounded-xl text-sm font-medium transition-all active:scale-95 ${metodo === value ? 'bg-indigo-600 text-white border border-indigo-400' : 'bg-slate-800 text-slate-400 border border-slate-700 hover:border-slate-500'}`}>
                                    {label}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Received amount */}
                    {metodo === 'EFECTIVO' && (
                        <div>
                            <label className="block text-sm text-slate-400 mb-2">Monto recibido</label>
                            <input className="input-base text-2xl text-center font-bold" type="number" step="0.50" placeholder="0.00"
                                value={montoRecibido} onChange={e => setMontoRecibido(e.target.value)} />
                            {parseFloat(montoRecibido) > 0 && (
                                <div className={`mt-2 p-3 rounded-xl text-center text-sm font-semibold ${vuelto >= 0 ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'}`}>
                                    Vuelto: {formatCurrency(Math.max(0, vuelto))}
                                </div>
                            )}
                        </div>
                    )}

                    <div className="flex gap-2 mt-auto">
                        <button onClick={() => setStep(2)} className="btn-ghost flex items-center justify-center gap-2 w-12 shrink-0">
                            <ChevronLeft size={20} />
                        </button>
                        <button onClick={() => { cart.clear(); setStep(1) }} className="btn-danger flex items-center justify-center gap-2 flex-1">
                            <X size={18} /> Cancelar
                        </button>
                        <button onClick={() => registrarMutation.mutate()} disabled={registrarMutation.isPending}
                            className="btn-success flex items-center justify-center gap-2 flex-1">
                            {registrarMutation.isPending ? <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <><Check size={18} /> Confirmar</>}
                        </button>
                    </div>
                </div>
            )}
        </div>
    )
}
