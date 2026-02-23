import { useState } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import { Plus, Pencil, Trash2, Search, X, Check, Users } from 'lucide-react'
import { toast } from 'sonner'
import { api } from '../lib/axios'
import { queryClient } from '../lib/queryClient'
import { getErrorMessage } from '../lib/utils'

const EMPTY = { nombre: '', tipo_doc: 'DNI', nro_doc: '', email: '', telefono: '', direccion: '' }

export default function Clientes() {
    const [search, setSearch] = useState('')
    const [modal, setModal] = useState<null | typeof EMPTY & { id?: string }>(null)

    const { data: clientes = [], isLoading } = useQuery({
        queryKey: ['clientes', search],
        queryFn: async () => { const r = await api.get('/clientes', { params: { search: search || undefined } }); return r.data.data },
    })

    const saveMutation = useMutation({
        mutationFn: async (form: any) => form.id ? api.put(`/clientes/${form.id}`, form) : api.post('/clientes', form),
        onSuccess: () => { toast.success('Cliente guardado'); queryClient.invalidateQueries({ queryKey: ['clientes'] }); setModal(null) },
        onError: (err) => toast.error(getErrorMessage(err)),
    })
    const deleteMutation = useMutation({
        mutationFn: async (id: string) => api.delete(`/clientes/${id}`),
        onSuccess: () => { toast.success('Cliente eliminado'); queryClient.invalidateQueries({ queryKey: ['clientes'] }) },
        onError: (err) => toast.error(getErrorMessage(err)),
    })

    return (
        <div className="space-y-5">
            <div className="flex items-center justify-between">
                <div><h1 className="text-2xl font-bold text-white">Clientes</h1><p className="text-slate-400 text-sm">{(clientes as any[]).length} registrados</p></div>
                <button onClick={() => setModal({ ...EMPTY })} className="btn-primary flex items-center gap-2"><Plus size={18} />Nuevo</button>
            </div>
            <div className="relative">
                <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                <input className="input-base pl-11" placeholder="Buscar por nombre o documento..." value={search} onChange={e => setSearch(e.target.value)} />
            </div>
            {isLoading ? <div className="flex justify-center py-12"><div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" /></div> : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {(clientes as any[]).map((c: any) => (
                        <div key={c.id} className="card flex flex-col gap-2">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 bg-indigo-500/20 rounded-xl flex items-center justify-center text-indigo-400 font-bold text-lg">{c.nombre.charAt(0)}</div>
                                <div className="flex-1 min-w-0">
                                    <div className="font-semibold text-white truncate">{c.nombre}</div>
                                    <div className="text-xs text-slate-400">{c.tipo_doc}: {c.nro_doc || '—'}</div>
                                </div>
                            </div>
                            {c.email && <div className="text-xs text-slate-400 truncate">{c.email}</div>}
                            {c.telefono && <div className="text-xs text-slate-400">{c.telefono}</div>}
                            <div className="flex gap-2 mt-2">
                                <button onClick={() => setModal({ id: c.id, nombre: c.nombre, tipo_doc: c.tipo_doc, nro_doc: c.nro_doc || '', email: c.email || '', telefono: c.telefono || '', direccion: c.direccion || '' })}
                                    className="flex-1 btn-ghost text-xs flex items-center justify-center gap-1"><Pencil size={13} />Editar</button>
                                <button onClick={() => confirm('¿Eliminar?') && deleteMutation.mutate(c.id)}
                                    className="p-2 hover:bg-red-500/10 rounded-lg text-slate-500 hover:text-red-400 transition-all"><Trash2 size={15} /></button>
                            </div>
                        </div>
                    ))}
                    {(clientes as any[]).length === 0 && !isLoading && (
                        <div className="col-span-3 text-center py-12 text-slate-500"><Users size={40} className="mx-auto mb-3 opacity-30" />Sin clientes registrados</div>
                    )}
                </div>
            )}

            {modal && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-end md:items-center justify-center z-50 p-4">
                    <div className="bg-slate-800 rounded-3xl w-full max-w-md p-6 border border-slate-700 space-y-4">
                        <div className="flex items-center justify-between"><h2 className="text-lg font-bold text-white">{modal.id ? 'Editar' : 'Nuevo'} Cliente</h2><button onClick={() => setModal(null)}><X size={20} className="text-slate-400" /></button></div>
                        {[['nombre', 'Nombre', 'text'], ['nro_doc', 'Nro. Documento', 'text'], ['email', 'Email', 'email'], ['telefono', 'Teléfono', 'text'], ['direccion', 'Dirección', 'text']].map(([f, l, t]) => (
                            <div key={f}><label className="text-xs text-slate-400 mb-1 block">{l}</label><input className="input-base" type={t} value={(modal as any)[f]} onChange={e => setModal((m: any) => ({ ...m, [f]: e.target.value }))} /></div>
                        ))}
                        <div><label className="text-xs text-slate-400 mb-1 block">Tipo Doc.</label>
                            <select className="input-base" value={modal.tipo_doc} onChange={e => setModal((m: any) => ({ ...m, tipo_doc: e.target.value }))}>
                                {['DNI', 'RUC', 'CE', 'PASAPORTE', 'OTRO'].map(v => <option key={v}>{v}</option>)}
                            </select>
                        </div>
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
