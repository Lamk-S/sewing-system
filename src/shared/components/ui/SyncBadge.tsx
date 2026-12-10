import { Check, Clock, AlertTriangle, ArrowUpRight } from 'lucide-react';

export type SyncState = 'server' | 'local' | 'sending' | 'error';

interface Props {
  state: SyncState;
  time?: string;
  onRetry?: () => void;
  compact?: boolean;
}

const CONFIG = {
  server: {
    label: 'En el servidor',
    icon: Check,
    className: 'border border-[#1E3A5F] bg-white text-[#0F172A]',
    borderStyle: 'solid',
  },
  local: {
    label: 'En este equipo',
    icon: Clock,
    className: 'border border-dashed border-[#D6D1C2] bg-[#FFFBEB] text-[#78350F]',
    borderStyle: 'dashed',
  },
  sending: {
    label: 'Enviando',
    icon: ArrowUpRight,
    className: 'border-2 border-dotted border-[#2B4F7E] bg-[#F0F4F9] text-[#1E3A5F] animate-pulse',
    borderStyle: 'dotted',
  },
  error: {
    label: 'No se pudo enviar',
    icon: AlertTriangle,
    className: 'border border-dashed border-[#B91C1C] bg-[#FEE2E2] text-[#7F1D1D]',
    borderStyle: 'error',
  },
} as const;

export function SyncBadge({ state, time, onRetry, compact = false }: Props) {
  const cfg = CONFIG[state];
  const Icon = cfg.icon;

  return (
    <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[12px] font-medium font-mono ${cfg.className}`}>
      <Icon size={14} strokeWidth={2} className="shrink-0" />
      <span>{cfg.label}</span>
      {time && <span className="opacity-70">· {time}</span>}
      {state === 'error' && onRetry && (
        <button
          onClick={onRetry}
          className="ml-1 underline font-bold hover:no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B91C1C] focus-visible:ring-offset-1 rounded"
        >
          Reintentar
        </button>
      )}
      {!compact && state === 'local' && (
        <span className="sr-only">Guardado localmente, se enviará cuando haya señal</span>
      )}
    </div>
  );
}

export function SyncBadgeCompact({ state }: { state: SyncState }) {
  const map = {
    server: 'border border-[#1E3A5F]',
    local: 'border border-dashed border-[#D6D1C2]',
    sending: 'border-2 border-dotted border-[#2B4F7E]',
    error: 'border border-dashed border-red-400',
  };
  return <span className={`inline-block w-2.5 h-2.5 rounded-full ${map[state]}`} aria-label={state} />;
}
