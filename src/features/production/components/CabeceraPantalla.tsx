import type { ReactNode } from 'react';
import { Wifi, WifiOff } from 'lucide-react';

/** Estado de la conexión: nunca solo por color, siempre con icono y texto. */
export function EstadoConexion({ enLinea }: { enLinea: boolean }) {
  return (
    <span
      role="status"
      className={`inline-flex h-9 shrink-0 items-center gap-2 rounded-full px-3.5 text-[14px] font-medium ${enLinea ? 'border border-[#D6D1C2] bg-white text-[#0F172A]' : 'bg-[#E4DFCF] text-[#334155]'}`}
    >
      {enLinea ? <Wifi size={16} strokeWidth={2} aria-hidden="true" /> : <WifiOff size={16} strokeWidth={2} aria-hidden="true" />}
      {enLinea ? 'Con conexión' : 'Sin conexión'}
    </span>
  );
}

interface Props {
  titulo: string;
  enLinea: boolean;
  derecha?: ReactNode;
}

export function CabeceraPantalla({ titulo, enLinea, derecha }: Props) {
  return (
    <header className="mb-5 flex items-center justify-between gap-3">
      <h1 className="text-[26px] font-semibold leading-tight tracking-tight md:text-[32px]">{titulo}</h1>
      {derecha ?? <EstadoConexion enLinea={enLinea} />}
    </header>
  );
}