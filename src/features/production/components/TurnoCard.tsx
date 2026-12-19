import { Square } from 'lucide-react';
import { TicketPerforationWithContent } from '../../../shared/components/ui/TicketPerforation';
import { SyncBadge } from '../../../shared/components/ui/SyncBadge';
import { formatDinero, formatPiezas } from '../../../shared/lib/format';

const HORAS_MAXIMAS = 12;

interface TurnoCardProps {
  fechaLabel: string;
  entrada: string;
  ahora: string;
  duracion: string;
  minutos: number;
  onTerminar: () => void;
  terminando?: boolean;
}

/** Turno abierto: tiempo transcurrido sobre una escala de 0 a 12 horas, y el botón para terminarlo (el talón del ticket). */
export function TurnoCard({ fechaLabel, entrada, ahora, duracion, minutos, onTerminar, terminando }: TurnoCardProps) {
  const horas = minutos / 60;
  const avance = Math.min(1, horas / HORAS_MAXIMAS);
  return (
    <section aria-label="Turno abierto" className="overflow-hidden rounded-xl border border-[#D6D1C2] bg-white">
      <div className="p-5 md:p-6">
        <div className="flex items-center justify-between gap-3">
          <p className="text-[15px] text-[#475569]">{fechaLabel}</p>
          <span className="inline-flex items-center gap-2 rounded-full bg-[#E1E9F3] px-3 py-1 text-[14px] font-semibold text-[#1E3A5F]">
            <span aria-hidden="true" className="size-2 rounded-full bg-[#1E3A5F]" />
            Turno abierto
          </span>
        </div>
        <p className="mt-5 font-mono text-[44px] font-semibold leading-none tracking-tight tabular-nums md:text-[56px]">{duracion}</p>
        <p className="mt-3 font-mono text-[14px] text-[#475569]">Entrada {entrada} · ahora {ahora}</p>

        <div className="mt-6" role="progressbar" aria-label="Tiempo de turno" aria-valuemin={0} aria-valuemax={HORAS_MAXIMAS} aria-valuenow={Math.min(HORAS_MAXIMAS, Math.round(horas * 10) / 10)} aria-valuetext={duracion}>
          <div className="relative h-2.5 overflow-hidden rounded-full bg-[#E1E9F3]">
            <div className="h-full rounded-full bg-[#1E3A5F]" style={{ width: `${avance * 100}%` }} />
          </div>
          <div aria-hidden="true" className="mt-1.5 h-2 bg-[repeating-linear-gradient(90deg,#5A6478_0_1.5px,transparent_1.5px_calc(100%/12))]" />
          <div aria-hidden="true" className="mt-1 flex justify-between font-mono text-[13px] text-[#475569]"><span>0 h</span><span>6 h</span><span>12 h</span></div>
        </div>
      </div>

      <TicketPerforationWithContent />

      <div className="p-5 pt-3 md:p-6 md:pt-3">
        <button type="button" onClick={onTerminar} disabled={terminando}
          className="flex h-14 w-full items-center justify-center gap-2.5 rounded-lg bg-[#0F2238] text-[17px] font-semibold text-white hover:bg-[#1B3550] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[#2B4F7E] focus-visible:ring-offset-2 disabled:opacity-60">
          <Square size={16} strokeWidth={2.5} aria-hidden="true" />
          {terminando ? 'Terminando…' : 'Terminar turno'}
        </button>
        <p className="mt-3 text-center text-[14px] text-[#475569]">
          {horas > HORAS_MAXIMAS ? `Llevas más de ${HORAS_MAXIMAS} h: el turno queda marcado para revisión del administrador.` : `Pasadas las ${HORAS_MAXIMAS} h, el turno queda marcado para revisión del administrador.`}
        </p>
      </div>
    </section>
  );
}

/** Lo producido desde que abrió el turno. */
export function ProducidoEnTurno({ tickets, piezas, importe }: { tickets: number; piezas: number; importe: number }) {
  return (
    <section aria-labelledby="producido">
      <h2 id="producido" className="text-[18px] font-semibold">Producido en este turno</h2>
      <dl className="mt-3 grid grid-cols-[auto_auto_1fr] divide-x divide-[#D6D1C2] rounded-xl border border-[#D6D1C2] bg-white">
        <div className="px-4 py-3 md:px-5"><dd className="font-mono text-[22px] font-semibold tabular-nums md:text-[24px]">{tickets}</dd><dt className="text-[14px] text-[#475569]">{tickets === 1 ? 'ticket' : 'tickets'}</dt></div>
        <div className="px-4 py-3 md:px-5"><dd className="font-mono text-[22px] font-semibold tabular-nums md:text-[24px]">{formatPiezas(piezas)}</dd><dt className="text-[14px] text-[#475569]">piezas</dt></div>
        <div className="min-w-0 px-4 py-3 md:px-5"><dd className="font-mono text-[22px] md:text-[24px] font-semibold tabular-nums">≈ {formatDinero(importe)}</dd><dt className="text-[14px] text-[#475569]">importe estimado</dt></div>
      </dl>
    </section>
  );
}

/** ¿Ya llegó todo al servidor? */
export function EstadoEnvioTurno({ ticketsPorEnviar, turnoPorEnviar, enLinea }: { ticketsPorEnviar: number; turnoPorEnviar: boolean; enLinea: boolean }) {
  if (ticketsPorEnviar === 0 && !turnoPorEnviar) {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <SyncBadge state="server" />
        <p className="text-[14px] text-[#475569]">El turno y tus tickets ya están en el servidor.</p>
      </div>
    );
  }
  const que = turnoPorEnviar && ticketsPorEnviar > 0
    ? `El turno y ${ticketsPorEnviar} ${ticketsPorEnviar === 1 ? 'ticket' : 'tickets'}`
    : turnoPorEnviar ? 'El turno' : `${ticketsPorEnviar} ${ticketsPorEnviar === 1 ? 'ticket' : 'tickets'}`;
  const verbo = turnoPorEnviar && ticketsPorEnviar > 0 || ticketsPorEnviar > 1 ? 'se enviarán' : 'se enviará';
  return (
    <div className="flex flex-wrap items-center gap-3">
      <SyncBadge state="local" />
      <p className="min-w-0 flex-1 text-[14px] text-[#475569]">{que} {verbo} {enLinea ? 'en unos segundos.' : 'cuando haya señal.'}</p>
    </div>
  );
}