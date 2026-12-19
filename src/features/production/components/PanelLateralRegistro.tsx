import { Link } from 'react-router-dom';
import { SyncBadge } from '../../../shared/components/ui/SyncBadge';
import { formatDinero, formatPiezas } from '../../../shared/lib/format';
import type { TicketVista } from '../utils/tickets';

const detalle = (t: TicketVista): string => [t.color, t.talla, t.lote].filter(Boolean).join(' · ');

/** Móvil: el último ticket guardado, al pie del formulario. */
export function UltimoTicket({ ultimo, porEnviar }: { ultimo: TicketVista | null; porEnviar: number }) {
  return (
    <section aria-labelledby="ultimo-ticket" className="md:hidden">
      <h2 id="ultimo-ticket" className="text-[14px] text-[#475569]">Último ticket · {porEnviar > 0 ? `${porEnviar} por enviar` : 'todo enviado'}</h2>
      {ultimo ? (
        <div className="mt-1.5 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-[16px] font-semibold">{ultimo.operacion}{ultimo.prenda ? ` · ${ultimo.prenda}` : ''}</p>
            <p className="font-mono text-[13px] text-[#475569]">{detalle(ultimo)} · {formatPiezas(ultimo.cantidad)} pzs</p>
          </div>
          <SyncBadge state={ultimo.estado} />
        </div>
      ) : (
        <p className="mt-1.5 text-[15px] text-[#475569]">Aún no registras bultos.</p>
      )}
    </section>
  );
}

/** Tablet y PC: tickets que todavía no llegaron al servidor. */
export function ListaPorEnviar({ tickets, total }: { tickets: TicketVista[]; total: number }) {
  const visibles = tickets.slice(0, 4);
  return (
    <section aria-labelledby="por-enviar" className="hidden md:block">
      <div className="flex items-baseline justify-between border-b-2 border-[#0F172A] pb-1.5">
        <h2 id="por-enviar" className="text-[16px] font-bold">Por enviar</h2>
        <span className="font-mono text-[16px] font-semibold tabular-nums">{total}</span>
      </div>
      {visibles.length === 0 ? (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <SyncBadge state="server" />
          <span className="text-[14px] text-[#475569]">No tienes tickets por enviar.</span>
        </div>
      ) : (
        <ul className="divide-y divide-[#D6D1C2]">
          {visibles.map((t) => (
            <li key={t.id} className="py-3">
              <div className="flex items-start justify-between gap-3">
                <p className="text-[16px] font-semibold leading-snug">{t.operacion}</p>
                <p className="shrink-0 font-mono text-[16px] font-semibold tabular-nums">≈ {formatDinero(t.importe)}</p>
              </div>
              <p className="mt-0.5 font-mono text-[13px] text-[#475569]">{detalle(t)} · {formatPiezas(t.cantidad)} pzs</p>
              <div className="mt-2"><SyncBadge state={t.estado} /></div>
            </li>
          ))}
        </ul>
      )}
      {total > visibles.length ? (
        <Link to="/produccion/historial" className="mt-2 inline-block text-[14px] font-semibold text-[#1E3A5F] underline underline-offset-4">Ver los {total} en Historial</Link>
      ) : null}
    </section>
  );
}

/** Lo ganado hoy (estimado hasta que todo llegue al servidor). */
export function ResumenHoy({ importe, piezas, tickets, className = '' }: { importe: number; piezas: number; tickets: number; className?: string }) {
  return (
    <section aria-labelledby="resumen-hoy" className={className}>
      <h2 id="resumen-hoy" className="border-b-2 border-[#0F172A] pb-1.5 text-[16px] font-bold">Hoy</h2>
      <p className="mt-3 font-mono text-[32px] font-semibold leading-none tabular-nums">≈ {formatDinero(importe)}</p>
      <p className="mt-2 font-mono text-[13px] text-[#475569]">{formatPiezas(piezas)} piezas · {tickets} {tickets === 1 ? 'ticket' : 'tickets'}</p>
    </section>
  );
}