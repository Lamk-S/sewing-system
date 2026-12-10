import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Users, Clock, FileText, Shirt, Palette, Scissors } from 'lucide-react';
import { useAuth } from '../../auth/useAuth';

const NAV = {
  supervision: [
    { to: '/admin', label: 'Taller', icon: LayoutDashboard, exact: true },
    { to: '/admin/operarios', label: 'Operarios', icon: Users },
    { to: '/admin/turnos', label: 'Turnos', icon: Clock },
    { to: '/admin/registros', label: 'Registros', icon: FileText },
  ],
  catalogos: [
    { to: '/admin/operaciones', label: 'Operaciones', icon: Scissors },
    { to: '/admin/prendas', label: 'Prendas', icon: Shirt },
    { to: '/admin/colores', label: 'Colores', icon: Palette },
  ],
};

interface Props {
  children: React.ReactNode;
}

export function AdminLayout({ children }: Props) {
  const { profile } = useAuth();

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex">
      <aside className="hidden md:flex w-60 shrink-0 flex-col border-r border-[#E2E8F0] bg-white">
        <div className="h-14 px-5 flex items-center border-b border-[#E2E8F0]">
          <span className="font-bold text-[16px] tracking-tight">LamkSew Admin</span>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-6">
          <div>
            <p className="px-3 mb-2 text-[11px] font-mono font-semibold tracking-wider text-[#5A6478] uppercase">Supervisión</p>
            <nav className="space-y-1">
              {NAV.supervision.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.exact}
                    className={({ isActive }) =>
                      `flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[#2B4F7E]/25 ${
                        isActive ? 'bg-[#1E3A5F] text-white' : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A]'
                      }`
                    }
                  >
                    <Icon size={16} /> {item.label}
                  </NavLink>
                );
              })}
            </nav>
          </div>

          <div>
            <p className="px-3 mb-2 text-[11px] font-mono font-semibold tracking-wider text-[#5A6478] uppercase">Catálogos</p>
            <nav className="space-y-1">
              {NAV.catalogos.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) =>
                      `flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[#2B4F7E]/25 ${
                        isActive ? 'bg-[#1E3A5F] text-white' : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A]'
                      }`
                    }
                  >
                    <Icon size={16} /> {item.label}
                  </NavLink>
                );
              })}
            </nav>
          </div>
        </div>

        <div className="p-4 border-t border-[#E2E8F0]">
          <p className="text-[13px] font-semibold">{profile ? `${profile.nombres} ${profile.apellidos}` : 'Admin'}</p>
          <p className="text-[12px] text-[#5A6478]">{profile?.rol ?? 'admin'}</p>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="md:hidden h-14 px-4 flex items-center justify-between border-b border-[#E2E8F0] bg-white">
          <span className="font-bold">LamkSew Admin</span>
          <span className="text-[12px] text-[#5A6478]">{profile?.nombres ?? 'Admin'}</span>
        </header>

        <main className="flex-1 p-4 md:p-6">
          <div className="mx-auto max-w-350">{children}</div>
        </main>
      </div>
    </div>
  );
}
