import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../auth/AuthProvider'
import { LamkSewLogo } from '../ui/LamkSewLogo'
import { LayoutDashboard, Users2, Clock3, ClipboardList, Settings2, Shirt, Palette, LogOut, Menu, X } from 'lucide-react'
import { useState, type ReactNode } from 'react'

interface NavItemProps {
  to: string
  label: string
  icon: React.ComponentType<{ size?: number; strokeWidth?: number }>
  end?: boolean
}

const navSupervision: NavItemProps[] = [
  { to: '/admin', label: 'Taller', icon: LayoutDashboard, end: true },
  { to: '/admin/operarios', label: 'Operarios', icon: Users2 },
  { to: '/admin/turnos', label: 'Turnos', icon: Clock3 },
  { to: '/admin/registros', label: 'Registros', icon: ClipboardList },
]
const navCatalogos: NavItemProps[] = [
  { to: '/admin/operaciones', label: 'Operaciones', icon: Settings2 },
  { to: '/admin/prendas', label: 'Prendas', icon: Shirt },
  { to: '/admin/colores', label: 'Colores', icon: Palette },
]

function NavItem({ to, label, icon: Icon, end }: NavItemProps) {
  return (
    <NavLink to={to} end={end} className={({ isActive }) => `flex items-center gap-2.5 px-3 py-2 rounded-lg text-[14px] font-medium transition-colors ${isActive ? 'bg-[#F0F4F9] text-[#0F172A] border border-[#E2E8F0] shadow-sm' : 'text-[#475569] hover:text-[#0F172A] hover:bg-[#F8FAFC]'}`}>
      <Icon size={16} strokeWidth={2} /> {label}
    </NavLink>
  )
}

interface AdminLayoutProps {
  children?: ReactNode
}

export function AdminLayout({ children }: AdminLayoutProps) {
  const { profile } = useAuth()
  const navigate = useNavigate()
  const [mobileOpen, setMobileOpen] = useState<boolean>(false)

  const handleLogout = async (): Promise<void> => {
    await supabase.auth.signOut()
    navigate('/login', { replace: true })
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex">
      <aside className="hidden lg:flex w-62 shrink-0 flex-col border-r border-[#E2E8F0] bg-white">
        <div className="h-14 flex items-center gap-2.5 px-5 border-b border-[#E2E8F0]">
          <LamkSewLogo size="sm" />
          <span className="font-semibold tracking-tight">LamkSew</span>
        </div>
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
          <div>
            <p className="px-3 mb-2 text-[11px] font-mono tracking-wider text-[#5A6478] uppercase">Supervisión</p>
            <div className="space-y-1">{navSupervision.map((i) => <NavItem key={i.to} {...i} />)}</div>
          </div>
          <div>
            <p className="px-3 mb-2 text-[11px] font-mono tracking-wider text-[#5A6478] uppercase">Catálogos</p>
            <div className="space-y-1">{navCatalogos.map((i) => <NavItem key={i.to} {...i} />)}</div>
          </div>
        </div>
        <div className="border-t border-[#E2E8F0] p-3">
          <div className="flex items-center gap-3 px-2 py-2">
            <div className="w-8 h-8 rounded-full bg-[#1E3A5F] text-white flex items-center justify-center text-[12px] font-bold">
              {(profile?.nombres?.[0] ?? 'M')}{(profile?.apellidos?.[0] ?? 'L')}
            </div>
            <div className="min-w-0">
              <p className="text-[13px] font-semibold truncate">{profile?.nombres} {profile?.apellidos}</p>
              <p className="text-[11px] text-[#5A6478]">Administrador</p>
            </div>
          </div>
          <button onClick={handleLogout} data-testid="logoutButton" className="mt-2 w-full flex items-center gap-2 px-3 py-2 rounded-lg text-[13px] font-medium text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0F172A] focus-visible:ring-2 focus-visible:ring-[#1E3A5F]">
            <LogOut size={16} /> Cerrar sesión
          </button>
        </div>
      </aside>

      <div className="lg:hidden fixed top-0 inset-x-0 z-30 h-14 bg-white border-b border-[#E2E8F0] flex items-center justify-between px-4">
        <div className="flex items-center gap-2"><LamkSewLogo size="sm" /><span className="font-semibold">LamkSew</span></div>
        <button onClick={() => setMobileOpen((v) => !v)} className="p-2 rounded-lg border border-[#E2E8F0]">{mobileOpen ? <X size={18} /> : <Menu size={18} />}</button>
      </div>
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-20 pt-14 bg-white p-4">
          <div className="space-y-6">
            <div className="space-y-1">{navSupervision.map((i) => <NavItem key={i.to} {...i} />)}</div>
            <div className="space-y-1">{navCatalogos.map((i) => <NavItem key={i.to} {...i} />)}</div>
            <button onClick={handleLogout} className="w-full flex items-center gap-2 px-3 py-2.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-[14px] font-medium"><LogOut size={16} /> Cerrar sesión</button>
          </div>
        </div>
      )}

      <main className="flex-1 min-w-0 pt-14 lg:pt-0">
        {children ?? <Outlet />}
      </main>
    </div>
  )
}

export default AdminLayout
