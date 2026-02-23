import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Eye, EyeOff, Store } from 'lucide-react'
import { api } from '../lib/axios'
import { useAuthStore } from '../store/authStore'
import { getErrorMessage } from '../lib/utils'

export default function Login() {
    const navigate = useNavigate()
    const { setAuth } = useAuthStore()
    const [showPwd, setShowPwd] = useState(false)
    const [form, setForm] = useState({ email: 'admin@ventis.com', password: '123456', businessSlug: 'ventis' })

    const mutation = useMutation({
        mutationFn: async (data: typeof form) => {
            const res = await api.post('/auth/login', data)
            return res.data.data
        },
        onSuccess: (data) => {
            setAuth(data.user, data.accessToken, data.refreshToken)
            toast.success(`¡Bienvenido, ${data.user.nombre}!`)
            navigate('/dashboard')
        },
        onError: (err) => toast.error(getErrorMessage(err)),
    })

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()
        mutation.mutate(form)
    }

    return (
        <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
            <div className="w-full max-w-md">
                {/* Logo */}
                <div className="text-center mb-8">
                    <div className="inline-flex items-center justify-center w-20 h-20 bg-indigo-600 rounded-3xl mb-4 shadow-xl shadow-indigo-900/40">
                        <Store size={36} className="text-white" />
                    </div>
                    <h1 className="text-3xl font-bold text-white">VentisPOS</h1>
                    <p className="text-slate-400 mt-1 text-sm">Sistema POS para tu negocio</p>
                </div>

                {/* Card */}
                <div className="card bg-slate-800 border-slate-700 p-6 shadow-2xl">
                    <h2 className="text-xl font-semibold text-white mb-6">Iniciar Sesión</h2>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <label className="block text-sm text-slate-400 mb-1">Negocio (slug)</label>
                            <input className="input-base" placeholder="bodega-el-sol"
                                value={form.businessSlug} onChange={e => setForm(f => ({ ...f, businessSlug: e.target.value }))} />
                        </div>
                        <div>
                            <label className="block text-sm text-slate-400 mb-1">Correo electrónico</label>
                            <input className="input-base" type="email" placeholder="admin@ventis.demo"
                                value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
                        </div>
                        <div>
                            <label className="block text-sm text-slate-400 mb-1">Contraseña</label>
                            <div className="relative">
                                <input className="input-base pr-12" type={showPwd ? 'text' : 'password'} placeholder="••••••••"
                                    value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} />
                                <button type="button" onClick={() => setShowPwd(v => !v)}
                                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200">
                                    {showPwd ? <EyeOff size={18} /> : <Eye size={18} />}
                                </button>
                            </div>
                        </div>
                        <button type="submit" disabled={mutation.isPending}
                            className="btn-primary w-full flex items-center justify-center gap-2 mt-2">
                            {mutation.isPending ? <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" /> : 'Entrar'}
                        </button>
                    </form>

                    <div className="mt-4 p-3 bg-slate-700/50 rounded-xl text-xs text-slate-400">
                        <strong className="text-slate-300">Demo:</strong> admin@ventis.demo / password<br />
                        <strong className="text-slate-300">Negocio:</strong> bodega-el-sol
                    </div>
                </div>
            </div>
        </div>
    )
}
