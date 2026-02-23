import { useState } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import { Plus, UserCheck, UserX, X, Check } from 'lucide-react'
import { toast } from 'sonner'
import { api } from '../lib/axios'
import { queryClient } from '../lib/queryClient'
import { formatDateTime, getErrorMessage } from '../lib/utils'

const EMPTY = { nombre: '', email: '', password: '', rol_nombre: 'CAJERO', telefono: '' }

export default function Usuarios() {
    const [modal, setModal] = useState<null | typeof EMPTY>(null)
    const { data: usuarios = [], isLoading } = useQuery({ queryKey: ['usuarios'], queryFn: async () => { const r = await api.get('/usuarios'); return r.data.data } })

    const saveMutation = useMutation({
        mutationFn: async (form: any) => api.post('/usuarios', form),
        onSuccess: () => { toast.success('Usuario creado'); queryClient.invalidateQueries({ queryKey: ['usuarios'] }); setModal(null) },
        onError: (err) => toast.error(getErrorMessage(err)),
    })
    const toggleMutation = useMutation({
        mutationFn: async ({ id, activo }: { id: string, activo: boolean }) => api.patch(`/usuarios/${id}`, { activo }),
        onSuccess: () => { toast.success('Usuario actualizado'); queryClient.invalidateQueries({ queryKey: ['usuarios'] }) },
        onError: (err) => toast.error(getErrorMessage(err)),
    })

    return (
        <div className="space-y-5">
            <div className="flex items-center justify-between">
                <div><h1 className="text-2xl font-bold text-white">Usuarios</h1><p className="text-slate-400 text-sm">{(usuarios as any[]).length} usuarios</p></div>
                <button onClick={() => setModal({ ...EMPTY })} className="btn-primary flex items-center gap-2"><Plus size={18} />Nuevo</button>
            </div>

            {isLoading ? <div className="flex justify-center py-12"><div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" /></div> : (
                <div className="card p-0 overflow-hidden">
                    <table className="w-full text-sm">
                        <thead className="border-b border-slate-700">
                            <tr className="text-slate-400 text-left">
                                <th className="p-4 font-medium">Nombre</th>
                                <th className="p-4 font-medium">Rol</th>
                                <th className="p-4 font-medium">Último acceso</th>
                                <th className="p-4 font-medium text-center">Estado</th>
                                <th className="p-4"></th>
                            </tr>
                        </thead>
                        <tbody>
                            {(usuarios as any[]).map((u: any) => (
                                <tr key={u.id} className="border-b border-slate-800 hover:bg-slate-800/50">
                                    <td className="p-4">
                                        <div className="flex items-center gap-3">
                                            <div className="w-8 h-8 bg-indigo-500/20 rounded-full flex items-center justify-center text-indigo-400 font-bold text-sm">{u.nombre.charAt(0)}</div>
                                            <div><div className="font-medium text-white">{u.nombre}</div><div className="text-xs text-slate-400">{u.email}</div></div>
                                        </div>
                                    </td>
                                    <td className="p-4"><span className="badge bg-indigo-500/20 text-indigo-400">{u.rol}</span></td>
                                    <td className="p-4 text-slate-400 text-xs">{u.ultimo_login ? formatDateTime(u.ultimo_login) : 'Nunca'}</td>
                                    <td className="p-4 text-center">
                                        <span className={`badge ${u.activo ? 'bg-emerald-500/20 text-emerald-400' : 'bg-slate-700 text-slate-400'}`}>{u.activo ? 'Activo' : 'Inactivo'}</span>
                                    </td>
                                    <td className="p-4">
                                        <button onClick={() => toggleMutation.mutate({ id: u.id, activo: !u.activo })}
                                            className={`p-2 rounded-lg transition-all ${u.activo ? 'hover:bg-red-500/10 text-slate-400 hover:text-red-400' : 'hover:bg-emerald-500/10 text-slate-400 hover:text-emerald-400'}`}>
                                            {u.activo ? <UserX size={16} /> : <UserCheck size={16} />}
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {modal && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-end md:items-center justify-center z-50 p-4">
                    <div className="bg-slate-800 rounded-3xl w-full max-w-md p-6 border border-slate-700 space-y-4">
                        <div className="flex items-center justify-between"><h2 className="text-lg font-bold text-white">Nuevo Usuario</h2><button onClick={() => setModal(null)}><X size={20} className="text-slate-400" /></button></div>
                        {[['nombre', 'Nombre', 'text'], ['email', 'Email', 'email'], ['password', 'Contraseña', 'password'], ['telefono', 'Teléfono', 'text']].map(([f, l, t]) => (
                            <div key={f}><label className="text-xs text-slate-400 mb-1 block">{l}</label><input className="input-base" type={t} value={(modal as any)[f]} onChange={e => setModal((m: any) => ({ ...m, [f]: e.target.value }))} /></div>
                        ))}
                        <div><label className="text-xs text-slate-400 mb-1 block">Rol</label>
                            <select className="input-base" value={modal.rol_nombre} onChange={e => setModal((m: any) => ({ ...m, rol_nombre: e.target.value }))}>
                                {['ADMIN', 'GERENTE', 'CAJERO', 'VENDEDOR'].map(r => <option key={r}>{r}</option>)}
                            </select>
                        </div>
                        <div className="flex gap-2"><button onClick={() => setModal(null)} className="btn-ghost flex-1">Cancelar</button>
                            <button onClick={() => saveMutation.mutate(modal)} disabled={saveMutation.isPending} className="btn-primary flex-1 flex items-center justify-center gap-2">
                                {saveMutation.isPending ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <><Check size={16} />Crear</>}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
