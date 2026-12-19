import type { ReactNode } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { BarChart3, Clock, ListChecks, Ticket, type LucideIcon } from 'lucide-react';
import { LamkSewLogo } from '../ui/LamkSewLogo';
import { BotonCerrarSesion } from './BotonCerrarSesion';
import { useAuth } from '../../auth/useAuth';

interface Props {
  children?: ReactNode;
}

interface Seccion {
  to: string;
  label: string;
  icon: LucideIcon;
  rutas: string[];
}

const SECCIONES: Seccion[] = [
  { to: '/produccion', label: 'Registrar', icon: Ticket, rutas: ['/produccion', '/produccion/registro', '/trabajador/registro'] },
  { to: '/produccion/turno', label: 'Turno', icon: Clock, rutas: ['/produccion/turno', '/produccion/turnos', '/trabajador/turnos'] },
  { to: '/produccion/historial', label: 'Historial', icon: ListChecks, rutas: ['/produccion/historial', '/trabajador/historial'] },
  { to: '/produccion/rendimiento', label: 'Rendimiento', icon: BarChart3, rutas: ['/produccion/rendimiento'] },
];

const FOCO = 'focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[#2B4F7E] focus-visible:ring-offset-2';

function esActiva(s: Seccion, ruta: string): boolean {
  const limpia = ruta.length > 1 ? ruta.replace(/\/+$/, '') : ruta;
  return s.rutas.includes(limpia);
}

export function WorkerLayout({ children }: Props) {
  const { pathname } = useLocation();
  const { profile } = useAuth();
  const nombre = [profile?.nombres, profile?.apellidos].filter(Boolean).join(' ');

  return (
    <div className="min-h-dvh bg-[#F6F4EE] text-[#0F172A] md:flex">
      <a href="#contenido" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:font-semibold focus:ring-[3px] focus:ring-[#2B4F7E]">
        Saltar al contenido
      </a>

      {/* Tablet y PC */}
      <aside className="sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-[#D6D1C2] bg-white md:flex md:w-26 lg:w-64">
        <div className="flex h-20 items-center justify-center gap-2.5 lg:justify-start lg:px-6">
          <LamkSewLogo size="md" />
          <span className="hidden text-[18px] font-bold tracking-tight lg:inline">LamkSew</span>
        </div>
        <nav aria-label="Secciones" className="flex flex-1 flex-col gap-1 px-2 py-2 lg:px-3">
          {SECCIONES.map((s) => {
            const activa = esActiva(s, pathname);
            const Icon = s.icon;
            return (
              <Link
                key={s.to}
                to={s.to}
                aria-current={activa ? 'page' : undefined}
                className={`relative flex min-h-16 flex-col items-center justify-center gap-1 rounded-lg px-1 text-[12px] font-medium lg:min-h-12 lg:flex-row lg:justify-start lg:gap-3 lg:px-4 lg:text-[15px] ${FOCO} ${activa ? 'bg-[#E1E9F3] font-semibold text-[#1E3A5F]' : 'text-[#475569] hover:bg-[#F0F4F9] hover:text-[#0F172A]'}`}
              >
                {activa ? <span aria-hidden="true" className="absolute inset-y-2 left-0 w-1 rounded-r bg-[#1E3A5F]" /> : null}
                <Icon size={22} strokeWidth={2} aria-hidden="true" />
                <span>{s.label}</span>
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-[#D6D1C2] p-2 lg:p-4">
          {nombre ? (
            <div className="mb-3 hidden lg:block">
              <p className="truncate text-[15px] font-semibold">{nombre}</p>
              <p className="text-[13px] text-[#475569]">Operario</p>
            </div>
          ) : null}
          <div className="lg:hidden"><BotonCerrarSesion variante="icono" /></div>
          <div className="hidden lg:block"><BotonCerrarSesion variante="fila" /></div>
        </div>
      </aside>

      <main id="contenido" tabIndex={-1} className="min-w-0 flex-1 px-4 pb-28 pt-5 outline-none md:px-8 md:pb-12 md:pt-8 lg:px-12">
        <div className="mx-auto w-full max-w-lg md:max-w-none lg:max-w-5xl">{children ?? <Outlet />}</div>
      </main>

      {/* Móvil */}
      <nav aria-label="Secciones" className="fixed inset-x-0 bottom-0 z-40 border-t border-[#D6D1C2] bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
        <ul className="grid grid-cols-4">
          {SECCIONES.map((s) => {
            const activa = esActiva(s, pathname);
            const Icon = s.icon;
            return (
              <li key={s.to}>
                <Link
                  to={s.to}
                  aria-current={activa ? 'page' : undefined}
                  className={`flex min-h-16 flex-col items-center justify-center gap-1 border-t-[3px] text-[12px] ${FOCO} ${activa ? 'border-[#1E3A5F] font-semibold text-[#1E3A5F]' : 'border-transparent font-medium text-[#475569]'}`}
                >
                  <Icon size={22} strokeWidth={2} aria-hidden="true" />
                  <span>{s.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
export default WorkerLayout;