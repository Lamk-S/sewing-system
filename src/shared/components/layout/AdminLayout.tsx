import { useEffect, useState, type ComponentType, type ReactNode } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import * as Dialog from '@radix-ui/react-dialog';
import { AlignJustify, Clock, Ellipsis, House, List, LogOut, Palette, Shirt, Users, WifiOff, X } from 'lucide-react';
import { useAuth } from '../../auth/useAuth';
import { LamkSewLogo } from '../ui/LamkSewLogo';
import { cn } from '../../lib/utils';

interface ItemMenu { to: string; label: string; icon: ComponentType<{ className?: string; 'aria-hidden'?: boolean | 'true' | 'false' }> }

const SUPERVISION: ItemMenu[] = [
  { to: '/admin/taller', label: 'Taller', icon: House },
  { to: '/admin/operarios', label: 'Operarios', icon: Users },
  { to: '/admin/turnos', label: 'Turnos', icon: Clock },
  { to: '/admin/registros', label: 'Registros', icon: List },
];
const CATALOGOS: ItemMenu[] = [
  { to: '/admin/operaciones', label: 'Operaciones', icon: AlignJustify },
  { to: '/admin/prendas', label: 'Prendas', icon: Shirt },
  { to: '/admin/colores', label: 'Colores', icon: Palette },
];

function useEnLinea(): boolean {
  const [enLinea, setEnLinea] = useState(() => (typeof navigator === 'undefined' ? true : navigator.onLine));
  useEffect(() => {
    const subir = () => setEnLinea(true);
    const bajar = () => setEnLinea(false);
    window.addEventListener('online', subir);
    window.addEventListener('offline', bajar);
    return () => { window.removeEventListener('online', subir); window.removeEventListener('offline', bajar); };
  }, []);
  return enLinea;
}

const ENLACE_BASE = 'flex items-center gap-3 rounded-lg px-3 py-2.5 text-[15px] transition-colors motion-reduce:transition-none';
const ENLACE_ACTIVO = 'bg-[#E1E9F3] font-semibold text-primary';
const ENLACE_INACTIVO = 'text-foreground hover:bg-muted';

function BotonSalir({ onSalir, deshabilitado, className, children }: { onSalir: () => void; deshabilitado: boolean; className?: string; children: ReactNode }) {
  return (
    <button type="button" onClick={onSalir} disabled={deshabilitado} className={className}>
      {children}
    </button>
  );
}

function Logo() {
  return (
    <div className="flex items-center gap-3">
      <LamkSewLogo />
      <span className="hidden text-[22px] font-semibold tracking-tight text-foreground lg:inline">LamkSew</span>
    </div>
  );
}

export function AdminLayout() {
  const { profile, signOut } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const enLinea = useEnLinea();
  const [saliendo, setSaliendo] = useState(false);
  const [masAbierto, setMasAbierto] = useState(false);

  const nombre = profile ? `${profile.nombres} ${profile.apellidos}`.trim() : '';
  const inicial = (nombre[0] ?? 'A').toUpperCase();
  const enCatalogos = CATALOGOS.some((i) => pathname.startsWith(i.to));

  const cerrarSesion = async () => {
    if (saliendo) return;
    setSaliendo(true);
    try {
      await signOut();
    } finally {
      navigate('/login', { replace: true });
    }
  };

  const enlace = (item: ItemMenu, alNavegar?: () => void) => (
    <li key={item.to}>
      <NavLink
        to={item.to}
        title={item.label}
        onClick={alNavegar}
        className={({ isActive }) => cn(ENLACE_BASE, 'max-lg:justify-center max-lg:px-0', isActive ? ENLACE_ACTIVO : ENLACE_INACTIVO)}
      >
        <item.icon className="size-5 shrink-0" aria-hidden="true" />
        <span className="sr-only lg:not-sr-only">{item.label}</span>
      </NavLink>
    </li>
  );

  return (
    <div className="min-h-dvh bg-background text-foreground md:flex">
      <a href="#contenido" className="sr-only z-50 rounded-md bg-white px-4 py-2 text-sm font-semibold text-primary shadow focus:not-sr-only focus:fixed focus:left-3 focus:top-3">
        Saltar al contenido
      </a>

      {/* Tablet y escritorio: menú lateral (solo iconos entre 768 y 1023 px) */}
      <aside aria-label="Menú del administrador" className="sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-border bg-white md:flex md:w-18 lg:w-64">
        <div className="flex h-16 items-center justify-center px-3 lg:justify-start lg:px-6"><Logo /></div>
        <nav aria-label="Principal" className="flex-1 overflow-y-auto px-3 pb-4">
          <p className="hidden px-3 pb-2 pt-4 text-xs font-medium uppercase tracking-widest text-[#5A6478] lg:block">Supervisión</p>
          <ul className="space-y-1 max-lg:pt-3">{SUPERVISION.map((i) => enlace(i))}</ul>
          <p className="hidden px-3 pb-2 pt-7 text-xs font-medium uppercase tracking-widest text-[#5A6478] lg:block">Catálogos</p>
          <ul className="space-y-1 max-lg:mt-3 max-lg:border-t max-lg:border-border max-lg:pt-3">{CATALOGOS.map((i) => enlace(i))}</ul>
        </nav>
        <div className="border-t border-border p-3 lg:mx-3 lg:px-3 lg:pb-5">
          <div className="hidden lg:block">
            <p className="truncate text-[15px] font-semibold">{nombre || 'Administrador'}</p>
            <p className="text-sm text-muted-foreground">Administrador</p>
          </div>
          <BotonSalir onSalir={() => void cerrarSesion()} deshabilitado={saliendo} className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg text-[15px] font-medium text-primary hover:bg-muted disabled:opacity-60 lg:mt-3 lg:justify-start lg:px-0 lg:underline lg:hover:bg-transparent">
            <LogOut className="size-5 lg:hidden" aria-hidden="true" />
            <span className="sr-only lg:not-sr-only">Cerrar sesión</span>
          </BotonSalir>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Móvil: barra superior con el botón de cerrar sesión siempre a la vista */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-white px-4 md:hidden">
          <div className="flex items-center gap-2"><LamkSewLogo size="sm" /><span className="text-lg font-semibold">LamkSew</span></div>
          <BotonSalir onSalir={() => void cerrarSesion()} deshabilitado={saliendo} className="inline-flex min-h-11 items-center gap-2 rounded-lg px-2 text-sm font-medium text-primary disabled:opacity-60">
            <LogOut className="size-4" aria-hidden="true" /> Cerrar sesión
          </BotonSalir>
        </header>

        {!enLinea ? (
          <div role="status" className="flex items-center gap-2 border-b border-[#E3B23C] bg-[#FFFBEB] px-4 py-2 text-sm text-[#78350F] md:px-8">
            <WifiOff className="size-4 shrink-0" aria-hidden="true" />
            Sin conexión. El panel no se actualizará hasta que vuelva internet.
          </div>
        ) : null}

        <main id="contenido" tabIndex={-1} className="flex-1 px-4 py-5 pb-24 outline-none md:px-8 md:py-8 md:pb-10">
          <div className="mx-auto w-full max-w-7xl"><Outlet /></div>
        </main>
      </div>

      {/* Móvil: barra inferior (4 pantallas + Más) */}
      <nav aria-label="Menú móvil" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-border bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
        {SUPERVISION.map((item) => (
          <NavLink key={item.to} to={item.to} className={({ isActive }) => cn('flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium', isActive ? 'bg-[#E1E9F3] text-primary' : 'text-foreground')}>
            <item.icon className="size-5" aria-hidden="true" />
            {item.label}
          </NavLink>
        ))}
        <Dialog.Root open={masAbierto} onOpenChange={setMasAbierto}>
          <Dialog.Trigger asChild>
            <button type="button" className={cn('flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium', enCatalogos ? 'bg-[#E1E9F3] text-primary' : 'text-foreground')}>
              <Ellipsis className="size-5" aria-hidden="true" />
              Más
            </button>
          </Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Overlay className="fixed inset-0 z-40 bg-slate-900/50" />
            <Dialog.Content className="fixed inset-x-0 bottom-0 z-50 rounded-t-2xl bg-white p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-xl">
              <div className="mb-3 flex items-center justify-between">
                <Dialog.Title className="text-lg font-semibold">Más opciones</Dialog.Title>
                <Dialog.Close className="inline-flex size-11 items-center justify-center rounded-lg hover:bg-muted" aria-label="Cerrar menú"><X className="size-5" aria-hidden="true" /></Dialog.Close>
              </div>
              <Dialog.Description className="sr-only">Catálogos y cierre de sesión</Dialog.Description>
              <p className="pb-1 text-xs font-medium uppercase tracking-widest text-[#5A6478]">Catálogos</p>
              <ul className="space-y-1">
                {CATALOGOS.map((item) => (
                  <li key={item.to}>
                    <NavLink to={item.to} onClick={() => setMasAbierto(false)} className={({ isActive }) => cn(ENLACE_BASE, 'min-h-11', isActive ? ENLACE_ACTIVO : ENLACE_INACTIVO)}>
                      <item.icon className="size-5" aria-hidden="true" />
                      {item.label}
                    </NavLink>
                  </li>
                ))}
              </ul>
              <div className="mt-4 flex items-center justify-between gap-3 border-t border-border pt-4">
                <div className="flex min-w-0 items-center gap-3">
                  <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary font-semibold text-primary-foreground">{inicial}</span>
                  <div className="min-w-0">
                    <p className="truncate text-[15px] font-semibold">{nombre || 'Administrador'}</p>
                    <p className="text-sm text-muted-foreground">Administrador</p>
                  </div>
                </div>
                <BotonSalir onSalir={() => void cerrarSesion()} deshabilitado={saliendo} className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-lg border border-[#94A3B8] px-4 text-[15px] font-medium text-primary disabled:opacity-60">
                  <LogOut className="size-4" aria-hidden="true" /> Cerrar sesión
                </BotonSalir>
              </div>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      </nav>
    </div>
  );
}
export default AdminLayout;