import { NavLink } from 'react-router-dom'
import { ShoppingCart, LayoutDashboard, Wallet, BarChart3, Package } from 'lucide-react'

const tabs = [
    { to: '/dashboard', icon: LayoutDashboard, label: 'Inicio' },
    { to: '/pos', icon: ShoppingCart, label: 'Vender' },
    { to: '/caja', icon: Wallet, label: 'Caja' },
    { to: '/productos', icon: Package, label: 'Stock' },
    { to: '/reportes', icon: BarChart3, label: 'Reportes' },
]

export default function BottomNav() {
    return (
        <nav className="fixed bottom-0 left-0 right-0 bg-slate-800/95 backdrop-blur border-t border-slate-700 z-50 bottom-nav">
            <div className="flex">
                {tabs.map(({ to, icon: Icon, label }) => (
                    <NavLink key={to} to={to}
                        className={({ isActive }) =>
                            `flex-1 flex flex-col items-center justify-center py-3 gap-1 transition-all text-xs font-medium ${isActive ? 'text-indigo-400' : 'text-slate-500'
                            }`
                        }
                    >
                        <Icon size={22} />
                        {label}
                    </NavLink>
                ))}
            </div>
        </nav>
    )
}
