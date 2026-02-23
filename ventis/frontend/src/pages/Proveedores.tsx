import { useState } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import { Plus, Pencil, X, Check, Truck } from 'lucide-react'
import { toast } from 'sonner'
import { api } from '../lib/axios'
import { queryClient } from '../lib/queryClient'
import { getErrorMessage } from '../lib/utils'

const EMPTY = { nombre: '', ruc: '', contacto: '', telefono: '', email: '' }

export default function Proveedores() {
    const [modal, setModal] = useState<null | typeof EMPTY & { id?: string }>(null)
    const { data: provs = [], isLoading } = useQuery({ queryKey: ['proveedores'], queryFn: async () => { const r = await api.get('/proveedores'); return r.data.data } })
    const saveMutation = useMutation({
        mutationFn: async (form: any) => form.id ? api.put(`/proveedores/${form.id}`, form) : api.post('/proveedores', form),
        onSuccess: () => { toast.success('Proveedor guardado'); queryClient.invalidateQueries({ queryKey: ['proveedores'] }); setModal(null) },
        onError: (err) => toast.error(getErrorMessage(err)),
    })

    return (
        <div className="space-y-5">
            <div className="flex items-center justify-between">
                <div><h1 className="text-2xl font-bold text-white">Proveedores</h1></div>
                <button onClick={() => setModal({ ...EMPTY })} className="btn-primary flex items-center gap-2"><Plus size={18} />Nuevo</button>
            </div>
            {isLoading ? <div className="flex justify-center py-12"><div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" /></div> : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {(provs as any[]).map((p: any) => (
                        <div key={p.id} className="card flex flex-col gap-2">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 bg-blue-500/20 rounded-xl flex items-center justify-center"><Truck size={18} className="text-blue-400" /></div>
                                <div><div className="font-semibold text-white">{p.nombre}</div>{p.ruc && <div className="text-xs text-slate-400">RUC: {p.ruc}</div>}</div>
                            </div>
                            {p.contacto && <div className="text-xs text-slate-400">Contacto: {p.contacto}</div>}
                            {p.telefono && <div className="text-xs text-slate-400">📞 {p.telefono}</div>}
                            <button onClick={() => setModal({ id: p.id, nombre: p.nombre, ruc: p.ruc || '', contacto: p.contacto || '', telefono: p.telefono || '', email: p.email || '' })}
                                className="btn-ghost text-xs flex items-center justify-center gap-1 mt-auto"><Pencil size={13} />Editar</button>
                        </div>
                    ))}
                </div>
            )}
            {modal && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-end md:items-center justify-center z-50 p-4">
                    <div className="bg-slate-800 rounded-3xl w-full max-w-md p-6 border border-slate-700 space-y-4">
                        <div className="flex items-center justify-between"><h2 className="text-lg font-bold text-white">{modal.id ? 'Editar' : 'Nuevo'} Proveedor</h2><button onClick={() => setModal(null)}><X size={20} className="text-slate-400" /></button></div>
                        {[['nombre', 'Nombre', 'text'], ['ruc', 'RUC', 'text'], ['contacto', 'Contacto', 'text'], ['telefono', 'Teléfono', 'text'], ['email', 'Email', 'email']].map(([f, l, t]) => (
                            <div key={f}><label className="text-xs text-slate-400 mb-1 block">{l}</label><input className="input-base" type={t} value={(modal as any)[f]} onChange={e => setModal((m: any) => ({ ...m, [f]: e.target.value }))} /></div>
                        ))}
                        <div className="flex gap-2"><button onClick={() => setModal(null)} className="btn-ghost flex-1">Cancelar</button>
                            <button onClick={() => saveMutation.mutate(modal)} disabled={saveMutation.isPending} className="btn-primary flex-1 flex items-center justify-center gap-2">
                                {saveMutation.isPending ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <><Check size={16} />Guardar</>}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
