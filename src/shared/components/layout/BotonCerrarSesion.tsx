import { LogOut } from 'lucide-react';
import { useAuth } from '../../auth/useAuth';

interface Props {
  variante?: 'icono' | 'fila';
  className?: string;
}

export function BotonCerrarSesion({ variante = 'fila', className = '' }: Props) {
  const { signOut } = useAuth();
  const base = 'focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[#2B4F7E] focus-visible:ring-offset-2';
  if (variante === 'icono') {
    return (
      <button type="button" onClick={() => { void signOut(); }} className={`flex min-h-12 w-full flex-col items-center justify-center gap-1 rounded-lg px-1 py-2 text-[12px] font-medium text-[#475569] hover:bg-[#F0F4F9] ${base} ${className}`}>
        <LogOut size={20} strokeWidth={2} aria-hidden="true" />
        <span className="text-center leading-tight">Cerrar sesión</span>
      </button>
    );
  }
  return (
    <button type="button" onClick={() => { void signOut(); }} className={`inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg border border-[#7B8798] bg-white px-4 text-[15px] font-semibold text-[#0F172A] hover:bg-[#F0F4F9] ${base} ${className}`}>
      <LogOut size={18} strokeWidth={2} aria-hidden="true" />
      Cerrar sesión
    </button>
  );
}