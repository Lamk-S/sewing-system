import { SyncBadge } from '../../../shared/components/ui/SyncBadge';
import { esColorClaro } from '../../../shared/lib/color';
import { formatDinero, formatPiezas } from '../../../shared/lib/format';
import type { GrupoDia } from '../utils/tickets';

export type FiltroHistorial = 'todo' | 'por_enviar';

interface Props {
  grupos: GrupoDia[];
  filtro: FiltroHistorial;
  onFiltro: (f: FiltroHistorial) => void;
  porEnviar: number;
  onReintentar: (id: string) => void;
}

const FILTRO = 'h-11 rounded-md text-[15px] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[#2B4F7E] focus-visible:ring-offset-2';

export function HistorialTicketList({ grupos, filtro, onFiltro, porEnviar, onReintentar }: Props) {
  return (
    <div>
      <div role="group" aria-label="Filtrar tickets" className="grid grid-cols-2 gap-1 rounded-lg bg-[#E4DFCF] p-1">
        <button type="button" aria-pressed={filtro === 'todo'} onClick={() => onFiltro('todo')} className={`${FILTRO} ${filtro === 'todo' ? 'border border-[#1E3A5F] bg-white font-semibold' : 'font-medium text-[#334155]'}`}>Todo</button>
        <button type="button" aria-pressed={filtro === 'por_enviar'} onClick={() => onFiltro('por_enviar')} className={`${FILTRO} ${filtro === 'por_enviar' ? 'border border-[#1E3A5F] bg-white font-semibold' : 'font-medium text-[#334155]'}`}>Por enviar · {porEnviar}</button>
      </div>

      {grupos.length === 0 ? (
        <div className="mt-8 text-center">
          {filtro === 'por_enviar' ? (
            <>
              <div className="flex justify-center"><SyncBadge state="server" /></div>
              <p className="mt-3 text-[16px] font-medium">No tienes tickets por enviar.</p>
              <p className="mt-1 text-[14px] text-[#475569]">Todo lo que registraste ya está en el servidor.</p>
            </>
          ) : (
            <>
              <p className="text-[16px] font-medium">Aún no registras bultos en este equipo.</p>
              <p className="mt-1 text-[14px] text-[#475569]">Cuando guardes el primero, aparecerá aquí.</p>
            </>
          )}
        </div>
      ) : null}

      {grupos.map((g) => (
        <section key={g.fecha} aria-label={g.etiqueta} className="mt-6 first:mt-5">
          <h2 className="flex items-baseline justify-between gap-3 border-b-2 border-[#0F172A] pb-1.5 text-[16px] font-bold">
            <span>{g.etiqueta}</span>
            <span className="font-mono text-[15px] font-semibold tabular-nums">{g.estimado ? '≈ ' : ''}{formatDinero(g.total)}</span>
          </h2>
          <ul className="divide-y divide-[#D6D1C2]">
            {g.tickets.map((t) => (
              <li key={t.id} className="py-3.5">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-[17px] font-semibold leading-snug">{t.operacion}</p>
                  <p className="shrink-0 font-mono text-[17px] font-semibold tabular-nums">{t.estado === 'server' ? '' : '≈ '}{formatDinero(t.importe)}</p>
                </div>
                <div className="mt-0.5 flex items-start justify-between gap-3 font-mono text-[13px] text-[#475569]">
                  <p className="flex min-w-0 flex-wrap items-center gap-x-1.5">
                    <span aria-hidden="true" className={`inline-block size-3 shrink-0 rounded-full border ${t.colorHex && !esColorClaro(t.colorHex) ? 'border-black/20' : 'border-[#7B8798]'}`} style={{ backgroundColor: t.colorHex ?? '#E2E8F0' }} />
                    <span>{[t.color, t.talla, t.lote].filter(Boolean).join(' · ')}</span>
                  </p>
                  <p className="shrink-0 text-right">{formatPiezas(t.cantidad)} × {formatDinero(t.precio)}</p>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2">
                  <SyncBadge state={t.estado} />
                  {t.estado === 'error' ? (
                    <button type="button" onClick={() => onReintentar(t.id)} className="h-11 rounded-lg border border-[#7B8798] bg-white px-4 text-[15px] font-semibold hover:bg-[#F0F4F9] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[#2B4F7E] focus-visible:ring-offset-2">
                      Reintentar<span className="sr-only"> el envío de {t.operacion}</span>
                    </button>
                  ) : null}
                  <span className="font-mono text-[13px] text-[#475569]">{t.hora}</span>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}