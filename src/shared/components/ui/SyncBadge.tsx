import { AlertTriangle, ArrowUp, Check, Monitor } from 'lucide-react';

export type SyncState = 'server' | 'local' | 'sending' | 'error';

interface Props {
  state: SyncState;
  time?: string;
  onRetry?: () => void;
  compact?: boolean;
}

const CONFIG = {
  server: { label: 'En el servidor', icon: Check, className: 'border border-solid border-[#166534] bg-white text-[#14532D]' },
  local: { label: 'En este equipo', icon: Monitor, className: 'border border-dashed border-[#B45309] bg-[#FFFBEB] text-[#78350F]' },
  sending: { label: 'Enviando', icon: ArrowUp, className: 'border-2 border-dotted border-[#2B4F7E] bg-[#E1E9F3] text-[#1E3A5F]' },
  error: { label: 'No se pudo enviar', icon: AlertTriangle, className: 'border border-dashed border-[#B91C1C] bg-[#FEF2F2] text-[#7F1D1D]' },
} as const;

export function SyncBadge({ state, time, onRetry, compact = false }: Props) {
  const cfg = CONFIG[state];
  const Icon = cfg.icon;

  return (
    <span className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1 text-[13px] font-medium ${cfg.className}`}>
      <Icon size={14} strokeWidth={2.25} aria-hidden="true" className={`shrink-0 ${state === 'sending' ? 'animate-pulse motion-reduce:animate-none' : ''}`} />
      <span>{cfg.label}</span>
      {time ? <span className="opacity-80">· {time}</span> : null}
      {state === 'error' && onRetry ? (
        <button type="button" onClick={onRetry} className="ml-1 rounded font-bold underline hover:no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B91C1C] focus-visible:ring-offset-1">
          Reintentar
        </button>
      ) : null}
      {!compact && state === 'local' ? <span className="sr-only">Guardado localmente, se enviará cuando haya señal</span> : null}
    </span>
  );
}

export function SyncBadgeCompact({ state }: { state: SyncState }) {
  const map = {
    server: 'border border-solid border-[#166534]',
    local: 'border border-dashed border-[#B45309]',
    sending: 'border-2 border-dotted border-[#2B4F7E]',
    error: 'border border-dashed border-[#B91C1C]',
  };
  return <span className={`inline-block h-2.5 w-2.5 rounded-full ${map[state]}`} aria-label={CONFIG[state].label} />;
}