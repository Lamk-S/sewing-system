import { useMemo, useState } from 'react';
import { WorkerLayout } from '../../shared/components/layout/WorkerLayout';
import { BotonCerrarSesion } from '../../shared/components/layout/BotonCerrarSesion';
import { CabeceraPantalla } from './components/CabeceraPantalla';
import { EstadoEnvioTurno, ProducidoEnTurno, TurnoCard } from './components/TurnoCard';
import { ConfirmDialog } from '../../shared/components/ui/ConfirmDialog';
import { useAuth } from '../../shared/auth/useAuth';
import { useEstadoRed } from '../../shared/hooks/useEstadoRed';
import { useTurno } from './hooks/useTurno';
import { useRegistrosLocales } from './hooks/useRegistrosLocales';
import { fechaLimaDe, formatDiaLargo, formatDuracionMin, formatHora, minutosDesde, toNumber } from '../../shared/lib/format';

export function TurnoManager() {
  const { user, profile } = useAuth();
  const trabajadorId = profile?.id ?? user?.id ?? null;
  const enLinea = useEstadoRed();
  const { turno, cargando, ahora, terminando, iniciar, terminar } = useTurno(trabajadorId);
  const { registros } = useRegistrosLocales(trabajadorId);
  const [confirmando, setConfirmando] = useState(false);

  const delTurno = useMemo(() => {
    if (!turno) return { tickets: 0, piezas: 0, importe: 0 };
    const inicio = new Date(turno.hora_inicio).getTime();
    const lista = registros.filter((r) => new Date(r.created_at).getTime() >= inicio);
    return {
      tickets: lista.length,
      piezas: lista.reduce((s, r) => s + toNumber(r.cantidad), 0),
      importe: lista.reduce((s, r) => s + toNumber(r.cantidad) * toNumber(r.precio_aplicado), 0),
    };
  }, [turno, registros]);
  const ticketsPorEnviar = registros.filter((r) => r.sync_status !== 'synced').length;

  const minutos = turno ? minutosDesde(turno.hora_inicio, ahora) : 0;

  return (
    <WorkerLayout>
      <CabeceraPantalla titulo="Turno" enLinea={enLinea} />

      {cargando ? (
        <p className="text-[15px] text-[#475569]" role="status">Cargando tu turno…</p>
      ) : turno ? (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-6 md:max-w-xl lg:max-w-none lg:grid-cols-[minmax(0,32rem)_minmax(0,1fr)] lg:items-start lg:gap-x-10">
          <TurnoCard
            fechaLabel={formatDiaLargo(fechaLimaDe(turno.hora_inicio))}
            entrada={formatHora(turno.hora_inicio)}
            ahora={formatHora(new Date(ahora).toISOString())}
            duracion={formatDuracionMin(minutos)}
            minutos={minutos}
            onTerminar={() => setConfirmando(true)}
            terminando={terminando}
          />
          <div className="space-y-5">
            <ProducidoEnTurno tickets={delTurno.tickets} piezas={delTurno.piezas} importe={delTurno.importe} />
            <EstadoEnvioTurno ticketsPorEnviar={ticketsPorEnviar} turnoPorEnviar={turno.sync_status !== 'synced'} enLinea={enLinea} />
          </div>
          <ConfirmDialog
            open={confirmando}
            title="Terminar turno"
            description="¿Estás seguro de finalizar tu turno actual? Se guardará el cierre y se sincronizará cuando haya señal."
            confirmText="Terminar turno"
            cancelText="Seguir trabajando"
            onConfirm={() => { void terminar().finally(() => setConfirmando(false)); }}
            onCancel={() => setConfirmando(false)}
            isLoading={terminando}
          />
        </div>
      ) : (
        <section aria-labelledby="sin-turno" className="mx-auto max-w-md rounded-xl border border-[#D6D1C2] bg-white p-6 text-center md:mx-0 md:p-8">
          <p className="font-mono text-[13px] font-semibold uppercase tracking-wide text-[#475569]">Fuera de turno</p>
          <h2 id="sin-turno" className="mt-2 text-[22px] font-semibold">Sin turno abierto</h2>
          <p className="mt-1.5 text-[15px] text-[#475569]">Inicia tu jornada para empezar a registrar bultos.</p>
          <button type="button" onClick={() => { void iniciar(); }} className="mt-6 h-14 w-full rounded-lg bg-[#1E3A5F] text-[17px] font-semibold text-white hover:bg-[#2B4F7E] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[#2B4F7E] focus-visible:ring-offset-2">
            Iniciar turno
          </button>
          <p className="mt-3 text-[14px] text-[#475569]">Se guarda en este equipo y se envía cuando haya señal.</p>
        </section>
      )}

      <div className="mt-10 border-t border-[#D6D1C2] pt-6 md:hidden">
        <BotonCerrarSesion />
      </div>
    </WorkerLayout>
  );
}
export default TurnoManager;