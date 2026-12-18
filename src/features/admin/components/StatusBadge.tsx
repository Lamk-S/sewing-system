import { Check, TriangleAlert } from 'lucide-react';
import { cn } from '../../../shared/lib/utils';

export type EstadoInsignia = 'abierto' | 'cerrado' | 'anomalo' | 'activa' | 'inactiva' | 'sin-operaciones';

const BASE = 'inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border px-2.5 py-1 text-[13px] font-medium leading-none';

const ESTILOS: Record<EstadoInsignia, string> = {
  abierto: 'border-primary bg-[#E1E9F3] text-primary',
  cerrado: 'border-[#94A3B8] bg-white text-foreground',
  anomalo: 'border-[#F5B5B5] bg-[#FEF2F2] text-destructive',
  activa: 'border-[#6EC9A6] bg-[#ECFDF5] text-[#065F46]',
  inactiva: 'border-dashed border-[#94A3B8] bg-white text-muted-foreground',
  'sin-operaciones': 'border-dashed border-warning bg-[#FFFBEB] text-[#78350F]',
};

const TEXTO: Record<EstadoInsignia, string> = {
  abierto: 'Abierto',
  cerrado: 'Cerrado',
  anomalo: 'Anómalo',
  activa: 'Activa',
  inactiva: 'Inactiva',
  'sin-operaciones': 'Sin operaciones',
};

interface StatusBadgeProps {
  estado: EstadoInsignia;
  texto?: string;
  className?: string;
}

export function StatusBadge({ estado, texto, className }: StatusBadgeProps) {
  return (
    <span className={cn(BASE, ESTILOS[estado], className)}>
      {estado === 'anomalo' ? <TriangleAlert className="size-3.5" aria-hidden="true" /> : null}
      {estado === 'activa' ? <Check className="size-3.5" aria-hidden="true" /> : null}
      {texto ?? TEXTO[estado]}
    </span>
  );
}