import { NavLink, useNavigate } from 'react-router-dom'
import { ShoppingCart, LayoutDashboard, Package, Wallet, FileText, BarChart3, Users, ShoppingBag, BookOpen, Store, LogOut, Layers, Truck } from 'lucide-react'
import { useAuthStore } from '../../store/authStore'
import { api } from '../../lib/axios'

const navItems = [
    { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/pos', icon: ShoppingCart, label: 'Vender' },
    { to: '/inventario', icon: Layers, label: 'Inventario' },
    { to: '/productos', icon: Package, label: 'Productos' },
    { to: '/caja', icon: Wallet, label: 'Caja' },
    { to: '/ventas', icon: ShoppingBag, label: 'Ventas' },
    { to: '/clientes', icon: Users, label: 'Clientes' },
    { to: '/proveedores', icon: Truck, label: 'Proveedores' },
    { to: '/compras', icon: Store, label: 'Compras' },
    { to: '/proformas', icon: FileText, label: 'Proformas' },
    { to: '/reportes', icon: BarChart3, label: 'Reportes' },
    { to: '/usuarios', icon: BookOpen, label: 'Usuarios' },
]

export default function Sidebar() {
    const { user, logout } = useAuthStore()
    const navigate = useNavigate()

    const handleLogout = async () => {
        try { await api.post('/auth/logout') } catch { }
        logout()
        navigate('/login')
    }

    return (
        <aside className="w-64 bg-slate-800 border-r border-slate-700 flex flex-col min-h-screen">
            {/* Logo */}
            <div className="p-5 border-b border-slate-700">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-xl font-bold">V</div>
                    <div>
                        <div className="font-bold text-white text-sm">VentisPOS</div>
                        <div className="text-xs text-slate-400 truncate max-w-[140px]">{user?.businessNombre}</div>
                    </div>
                </div>
            </div>

            {/* Nav Items */}
            <nav className="flex-1 overflow-y-auto p-3 space-y-1">
                {navItems.map(({ to, icon: Icon, label }) => (
                    <NavLink key={to} to={to}
                        className={({ isActive }) =>
                            `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 ${isActive
                                ? 'bg-indigo-600/20 text-indigo-400 border border-indigo-500/30'
                                : 'text-slate-400 hover:bg-slate-700 hover:text-white'
                            }`
                        }
                    >
                        <Icon size={18} />
                        {label}
                    </NavLink>
                ))}
            </nav>

            {/* User */}
            <div className="p-3 border-t border-slate-700">
                <div className="flex items-center gap-3 px-3 py-2 mb-2">
                    <div className="w-8 h-8 bg-indigo-500 rounded-full flex items-center justify-center text-xs font-bold">
                        {user?.nombre?.charAt(0) || 'U'}
                    </div>
                    <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium text-white truncate">{user?.nombre}</div>
                        <div className="text-xs text-slate-400">{user?.role}</div>
                    </div>
                </div>
                <button onClick={handleLogout}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-red-400 hover:bg-red-500/10 transition-all">
                    <LogOut size={16} />
                    Cerrar Sesión
                </button>
            </div>
        </aside>
    )
}
