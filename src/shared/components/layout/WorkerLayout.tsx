import { NavLink, useLocation } from 'react-router-dom';
import { ClipboardList, Clock, History, BarChart3, WifiOff, Wifi } from 'lucide-react';
import { LamkSewLogo } from '../ui/LamkSewLogo';

interface Props {
  children: React.ReactNode;
  offline?: boolean;
  turnoAbierto?: boolean;
  pendingCount?: number;
}

const NAV = [
  { to: '/produccion', label: 'Registrar', icon: ClipboardList, exact: true },
  { to: '/produccion/turno', label: 'Turno', icon: Clock },
  { to: '/produccion/historial', label: 'Historial', icon: History },
  { to: '/produccion/rendimiento', label: 'Rendimiento', icon: BarChart3 },
];

export function WorkerLayout({ children, offline = false, turnoAbierto, pendingCount = 0 }: Props) {
  const location = useLocation();
  
  return (
    <div className="min-h-screen bg-[#F6F4EE] text-[#0F172A] flex flex-col">
      <header className="sticky top-0 z-30 bg-[#F6F4EE]/95 backdrop-blur border-b border-[#D6D1C2]">
        <div className="mx-auto max-w-275 px-4 md:px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <LamkSewLogo size="sm" />
            <span className="font-bold text-[16px] tracking-tight">LamkSew</span>
            {offline ? (
              <span className="ml-2 inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white border border-dashed border-[#D6D1C2] text-[12px] text-[#78350F]">
                <WifiOff size={12} /> Sin conexión
              </span>
            ) : (
              <span className="ml-2 hidden md:inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#F0F4F9] border border-[#D6D1C2] text-[12px] text-[#1E3A5F]">
                <Wifi size={12} /> En línea
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {turnoAbierto && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#0F2238] text-white text-[12px] font-mono">
                <span className="w-2 h-2 rounded-full bg-[#E3B23C] animate-pulse" />
                Turno abierto
              </span>
            )}
            {pendingCount > 0 && (
              <span className="inline-flex items-center px-2 py-1 rounded-lg bg-[#FFFBEB] border border-dashed border-[#D6D1C2] text-[12px] font-medium text-[#78350F]">
                Por enviar {pendingCount}
              </span>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-275 px-4 md:px-6 py-4 md:py-6 pb-20 md:pb-6">
        {children}
      </main>

      <nav className="fixed md:sticky bottom-0 left-0 right-0 z-40 bg-white md:bg-transparent border-t md:border-t-0 border-[#D6D1C2] md:bottom-auto">
        <div className="mx-auto max-w-275 px-2 md:px-6">
          <div className="flex justify-around md:justify-start md:gap-1 py-2 md:py-0">
            {NAV.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.exact}
                  className={({ isActive }) => {
                    const active = isActive || (item.to !== '/produccion' && location.pathname.startsWith(item.to));
                    return `flex flex-col md:flex-row items-center gap-1 md:gap-2 px-3 md:px-4 py-2 rounded-lg text-[12px] md:text-[14px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[#2B4F7E]/25 ${
                      active
                        ? 'text-[#1E3A5F] bg-[#F0F4F9] md:bg-white md:border md:border-[#D6D1C2]'
                        : 'text-[#5A6478] hover:text-[#0F172A] hover:bg-[#F6F4EE]'
                    }`;
                  }}
                >
                  <Icon size={18} strokeWidth={2} />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </div>
        </div>
      </nav>
    </div>
  );
}
