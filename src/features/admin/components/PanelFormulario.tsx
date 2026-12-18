import type { KeyboardEvent, ReactNode } from 'react';
import { X } from 'lucide-react';
import { cn } from '../../../shared/lib/utils';

interface PanelFormularioProps {
  titulo: string;
  abiertoEnMovil: boolean;
  onCerrarMovil: () => void;
  children: ReactNode;
  className?: string;
}

export function PanelFormulario({ titulo, abiertoEnMovil, onCerrarMovil, children, className }: PanelFormularioProps) {
  const alTeclear = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key === 'Escape') onCerrarMovil();
  };
  return (
    <aside
      aria-label={titulo}
      onKeyDown={alTeclear}
      className={cn(
        'rounded-xl border border-border bg-white p-5 shadow-sm lg:sticky lg:top-6 lg:self-start',
        abiertoEnMovil ? 'max-lg:fixed max-lg:inset-0 max-lg:z-40 max-lg:overflow-y-auto max-lg:rounded-none max-lg:border-0' : 'max-lg:hidden',
        className,
      )}
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-xl font-semibold text-foreground">{titulo}</h2>
        <button type="button" onClick={onCerrarMovil} aria-label="Cerrar formulario" className="inline-flex size-11 items-center justify-center rounded-lg hover:bg-muted lg:hidden">
          <X className="size-5" aria-hidden="true" />
        </button>
      </div>
      {children}
    </aside>
  );
}