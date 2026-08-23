import React from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard, Settings, LogOut, Table2,
  Users, BarChart2, Scissors, Dog,
} from 'lucide-react'
import { useAuthStore } from '../store/authStore'

const GROOMER_NAV = [
  { to: '/', label: 'Inicio', icon: LayoutDashboard },
  { to: '/settings', label: 'Configuracoes', icon: Settings },
  { to: '/groomingtime', label: 'GroomingTime', icon: Dog },
]

const MANAGER_NAV = [
  { to: '/', label: 'Inicio', icon: LayoutDashboard },
  { to: '/groomers', label: 'Groomers', icon: Users },
  { to: '/analytics', label: 'Analise', icon: BarChart2 },
  { to: '/settings', label: 'Servicos', icon: Scissors },
  { to: '/groomingtime', label: 'GroomingTime', icon: Dog },
  { to: '/matrix', label: 'Matriz', icon: Table2 },
]

export default function Layout({ children }: { children: React.ReactNode }) {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const logout = useAuthStore((s) => s.logout)
  const isStaff = useAuthStore((s) => s.isStaff)

  const nav = isStaff ? MANAGER_NAV : GROOMER_NAV

  function handleLogout() {
    logout()
    navigate('/login')
  }

  return (
    <div className="min-h-screen flex bg-canvas">
      {/* Sidebar */}
      <aside
        className="w-52 shrink-0 flex flex-col"
        style={{ background: '#ffffff', borderRight: '1px solid #e5e5e5' }}
      >
        {/* Logo */}
        <div className="px-5 py-5 border-b border-black/10">
          <span className="font-bold text-base tracking-tight text-ink-900">PetGroom</span>
          <span style={{ color: '#1B4FFF' }} className="font-bold text-base ml-0.5">Log</span>
          {isStaff && (
            <span className="ml-2 text-[10px] uppercase tracking-widest px-1.5 py-0.5 rounded-sm font-bold"
              style={{ background: '#F5C800', color: '#111' }}>Gestor</span>
          )}
        </div>

        {/* Nav */}
        <nav className="flex-1 px-2 py-4 space-y-0.5">
          {nav.map(({ to, label, icon: Icon }) => {
            const active = pathname === to
            return (
              <Link
                key={to}
                to={to}
                className="flex items-center gap-3 px-3 py-2.5 text-sm font-medium transition-colors"
                style={{
                  borderRadius: '2px',
                  color: active ? '#fff' : '#888',
                  background: active ? '#1B4FFF' : 'transparent',
                }}
                onMouseEnter={(e) => { if (!active) (e.currentTarget as HTMLElement).style.background = '#f0f0f0' }}
                onMouseLeave={(e) => { if (!active) (e.currentTarget as HTMLElement).style.background = 'transparent' }}
              >
                <Icon size={16} />
                {label}
              </Link>
            )
          })}
        </nav>

        {/* Logout */}
        <div className="px-2 py-3 border-t border-black/10">
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 px-3 py-2.5 w-full text-sm font-medium transition-colors"
            style={{ borderRadius: '2px', color: '#666' }}
            onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.color = '#111' }}
            onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.color = '#666' }}
          >
            <LogOut size={16} />
            Sair
          </button>
        </div>
      </aside>

      {/* Content */}
      <main className="flex-1 overflow-auto">
        <div className="max-w-5xl mx-auto px-6 py-8">{children}</div>
      </main>
    </div>
  )
}
