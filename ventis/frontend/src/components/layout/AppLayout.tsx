import { Outlet, useLocation } from 'react-router-dom'
import Sidebar from './Sidebar'
import BottomNav from './BottomNav'

export default function AppLayout() {
    const location = useLocation()
    const isPOS = location.pathname === '/pos'

    return (
        <div className="flex min-h-screen bg-slate-900">
            {/* Desktop Sidebar */}
            <div className="hidden md:flex">
                <Sidebar />
            </div>

            {/* Main content */}
            <main className={`flex-1 ${isPOS ? '' : 'p-4 md:p-6'} pb-20 md:pb-4 overflow-y-auto`}>
                <div className="page-enter">
                    <Outlet />
                </div>
            </main>

            {/* Mobile Bottom Nav */}
            <div className="md:hidden">
                <BottomNav />
            </div>
        </div>
    )
}
