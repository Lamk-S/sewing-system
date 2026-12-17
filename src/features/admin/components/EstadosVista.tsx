import { RefreshCw, TriangleAlert } from 'lucide-react';

interface ErrorPanelProps {
  titulo: string;
  mensaje: string;
  onReintentar: () => void;
}

export function ErrorPanel({ titulo, mensaje, onReintentar }: ErrorPanelProps) {
  return (
    <div role="alert" className="rounded-lg border border-[#F5B5B5] bg-[#FEF2F2] p-5">
      <p className="flex items-center gap-2 font-semibold text-destructive">
        <TriangleAlert className="size-4" aria-hidden="true" /> {titulo}
      </p>
      <p className="mt-1 text-sm text-foreground">{mensaje}</p>
      <button type="button" onClick={onReintentar} className="mt-4 inline-flex h-10 items-center gap-2 rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-[#2B4F7E]">
        <RefreshCw className="size-4" aria-hidden="true" /> Reintentar
      </button>
    </div>
  );
}

export function Esqueleto({ filas = 4 }: { filas?: number }) {
  return (
    <div role="status" aria-live="polite" className="space-y-3">
      <span className="sr-only">Cargando…</span>
      {Array.from({ length: filas }, (_, i) => (
        <div key={i} className="h-10 animate-pulse rounded-md bg-[#E5E9EF] motion-reduce:animate-none" />
      ))}
    </div>
  );
}

export function SinDatos({ children }: { children: string }) {
  return <p className="py-10 text-center text-sm text-muted-foreground">{children}</p>;
}