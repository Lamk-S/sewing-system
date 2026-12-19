import { useMemo, useState } from 'react';
import { WorkerLayout } from '../../shared/components/layout/WorkerLayout';
import { CabeceraPantalla } from './components/CabeceraPantalla';
import { HistorialTicketList, type FiltroHistorial } from './components/HistorialTicket';
import { ResumenHoy } from './components/PanelLateralRegistro';
import { useAuth } from '../../shared/auth/useAuth';
import { useEstadoRed } from '../../shared/hooks/useEstadoRed';
import { useRegistrosLocales } from './hooks/useRegistrosLocales';
import { db } from '../../shared/lib/db';
import { hoyLima } from '../../shared/lib/format';
import { enviarRegistro, estaEnVuelo } from '../../shared/lib/registrosSync';
import { agruparPorDia, aTicketVista } from './utils/tickets';

export function ProduccionHistory() {
  const { user, profile } = useAuth();
  const trabajadorId = profile?.id ?? user?.id ?? null;
  const enLinea = useEstadoRed();
  const { registros, recargar } = useRegistrosLocales(trabajadorId);
  const [filtro, setFiltro] = useState<FiltroHistorial>('todo');

  const tickets = useMemo(() => registros.map((r) => aTicketVista(r, estaEnVuelo)), [registros]);
  const hoy = hoyLima();
  const porEnviar = tickets.filter((t) => t.estado !== 'server').length;
  const conError = tickets.filter((t) => t.estado === 'error').length;
  const grupos = useMemo(() => agruparPorDia(filtro === 'todo' ? tickets : tickets.filter((t) => t.estado !== 'server'), hoy), [tickets, filtro, hoy]);
  const delDia = tickets.filter((t) => t.fecha === hoy);

  const reintentar = async (id: string): Promise<void> => {
    const reg = registros.find((r) => r.local_id === id);
    if (!reg) return;
    await db.registros_produccion.update(id, { sync_status: 'pending' });
    await recargar();
    if (navigator.onLine) void enviarRegistro({ ...reg, sync_status: 'pending' }).then(() => recargar());
  };

  return (
    <WorkerLayout>
      <CabeceraPantalla titulo="Historial" enLinea={enLinea} derecha={<span className="text-[14px] text-[#475569]">Solo en este equipo</span>} />
      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_17rem] lg:items-start lg:gap-x-12">
        <HistorialTicketList grupos={grupos} filtro={filtro} onFiltro={setFiltro} porEnviar={porEnviar} onReintentar={(id) => { void reintentar(id); }} />
        <aside aria-label="Resumen" className="mt-8 hidden space-y-7 lg:sticky lg:top-8 lg:mt-0 lg:block">
          <ResumenHoy importe={delDia.reduce((s, t) => s + t.importe, 0)} piezas={delDia.reduce((s, t) => s + t.cantidad, 0)} tickets={delDia.length} />
          <dl className="space-y-2 border-t border-[#D6D1C2] pt-4 text-[15px]">
            <div className="flex justify-between"><dt className="text-[#475569]">Tickets en este equipo</dt><dd className="font-mono font-semibold tabular-nums">{tickets.length}</dd></div>
            <div className="flex justify-between"><dt className="text-[#475569]">Por enviar</dt><dd className="font-mono font-semibold tabular-nums">{porEnviar}</dd></div>
            <div className="flex justify-between"><dt className="text-[#475569]">Con error</dt><dd className="font-mono font-semibold tabular-nums">{conError}</dd></div>
          </dl>
        </aside>
      </div>
    </WorkerLayout>
  );
}
export default ProduccionHistory;