import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useAhora, useTurnosMonitor } from '../../shared/hooks/useAdmin';
import { formatDiaCorto, formatDiaLargo, formatDuracionHoras, formatDuracionMin, formatHora, hoyLima, minutosDesde, sumarDias } from '../../shared/lib/format';
import { AdminTable, AdminTableCell, AdminTableRow } from '../../shared/components/ui/AdminTable';
import { PageHeader, SectionTitle } from './components/PageHeader';
import { GanttTurnos } from './components/GanttTurnos';
import { StatusBadge } from './components/StatusBadge';
import { ErrorPanel, Esqueleto, SinDatos } from './components/EstadosVista';
import { etiquetaMotivo } from './services/adminService';

export function TurnosAdmin() {
  const [fecha, setFecha] = useState(() => hoyLima());
  const [soloAnomalos, setSoloAnomalos] = useState(false);
  const ahora = useAhora(30_000);
  const monitor = useTurnosMonitor(fecha, soloAnomalos);
  const hoy = hoyLima(new Date(ahora));
  const esHoy = fecha === hoy;

  const operarios = useMemo(() => monitor.operarios.data ?? [], [monitor.operarios.data]);
  const turnosDia = useMemo(() => monitor.delDia.data ?? [], [monitor.delDia.data]);
  const enTurno = useMemo(() => new Set(turnosDia.filter((t) => t.estado === 'abierto').map((t) => t.trabajadorId)).size, [turnosDia]);
  const conTurno = useMemo(() => new Set(turnosDia.map((t) => t.trabajadorId)).size, [turnosDia]);

  const minutosActualizado = monitor.actualizadoEn ? Math.max(0, Math.floor((ahora - monitor.actualizadoEn) / 60_000)) : null;
  const actualizado = minutosActualizado === null ? '' : minutosActualizado < 1 ? ' · actualizado ahora mismo' : ` · actualizado hace ${minutosActualizado} min`;

  const subtitulo = (
    <>
      <span className="font-mono text-tabular text-foreground">{esHoy ? enTurno : conTurno}</span> de <span className="font-mono text-tabular text-foreground">{operarios.length}</span>{' '}
      {esHoy ? 'operarios en turno' : 'operarios con turno ese día'}
      {actualizado}
    </>
  );

  const navegador = (
    <div className="flex items-center gap-3">
      <button type="button" aria-label="Día anterior" onClick={() => setFecha((f) => sumarDias(f, -1))} className="inline-flex size-11 items-center justify-center rounded-lg border border-[#94A3B8] bg-white hover:bg-muted">
        <ChevronLeft className="size-5" aria-hidden="true" />
      </button>
      <p className="min-w-44 text-center text-base font-semibold" aria-live="polite">{formatDiaLargo(fecha)}</p>
      <button type="button" aria-label="Día siguiente" disabled={fecha >= hoy} onClick={() => setFecha((f) => (f >= hoy ? f : sumarDias(f, 1)))} className="inline-flex size-11 items-center justify-center rounded-lg border border-[#94A3B8] bg-white hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40">
        <ChevronRight className="size-5" aria-hidden="true" />
      </button>
    </div>
  );

  const sinDatos = !monitor.delDia.data;
  const cabecera = <PageHeader title="Turnos" subtitle={sinDatos ? undefined : subtitulo} actions={navegador} />;

  if (sinDatos) {
    return (
      <>
        {cabecera}
        {monitor.error ? <ErrorPanel titulo="No se pudieron cargar los turnos" mensaje={monitor.error.message} onReintentar={monitor.refrescar} /> : <Esqueleto filas={6} />}
      </>
    );
  }

  const recientes = monitor.recientes.data ?? [];
  const totalAnomalos = monitor.anomalos.data ?? 0;

  return (
    <>
      {cabecera}
      {monitor.error ? <div className="mb-6"><ErrorPanel titulo="No se pudo actualizar" mensaje={`${monitor.error.message} Se muestran los últimos datos cargados.`} onReintentar={monitor.refrescar} /></div> : null}

      <section>
        <SectionTitle title={esHoy ? 'Hoy, hora por hora' : 'Hora por hora'} />
        <div className="mt-4">
          <GanttTurnos fecha={fecha} esHoy={esHoy} ahora={ahora} operarios={operarios} turnos={turnosDia} />
        </div>
      </section>

      <section className="mt-12">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold">Turnos recientes</h2>
          <button
            type="button"
            aria-pressed={soloAnomalos}
            onClick={() => setSoloAnomalos((v) => !v)}
            className={`min-h-11 rounded-lg border px-4 text-[15px] font-medium ${soloAnomalos ? 'border-primary bg-[#E1E9F3] text-primary' : 'border-[#94A3B8] bg-white text-foreground hover:bg-muted'}`}
          >
            Solo los que hay que revisar · <span className="font-mono text-tabular">{totalAnomalos}</span>
          </button>
        </div>
        <div className="border-t-2 border-foreground">
          {recientes.length === 0 ? (
            <SinDatos>{soloAnomalos ? 'No hay turnos por revisar.' : 'Todavía no hay turnos registrados.'}</SinDatos>
          ) : (
            <AdminTable
              caption="Turnos recientes"
              columns={[
                { key: 'op', label: 'Operario' },
                { key: 'fe', label: 'Fecha' },
                { key: 'en', label: 'Entrada', align: 'right' },
                { key: 'sa', label: 'Salida', align: 'right' },
                { key: 'du', label: 'Duración', align: 'right' },
                { key: 'es', label: 'Estado' },
              ]}
            >
              {recientes.map((t) => (
                <AdminTableRow key={t.id}>
                  <AdminTableCell titulo className="font-semibold">{t.nombre}</AdminTableCell>
                  <AdminTableCell label="Fecha">{formatDiaCorto(t.fecha, true)}</AdminTableCell>
                  <AdminTableCell label="Entrada" mono align="right">{formatHora(t.horaInicio)}</AdminTableCell>
                  <AdminTableCell label="Salida" mono align="right">{t.horaFin ? formatHora(t.horaFin) : '–'}</AdminTableCell>
                  <AdminTableCell label="Duración" mono align="right">
                    {t.estado === 'abierto' ? formatDuracionMin(minutosDesde(t.horaInicio, ahora)) : t.horas === null ? '–' : formatDuracionHoras(t.horas)}
                  </AdminTableCell>
                  <AdminTableCell label="Estado">
                    {t.motivo ? <StatusBadge estado="anomalo" texto={etiquetaMotivo(t.motivo)} /> : <StatusBadge estado={t.estado} />}
                  </AdminTableCell>
                </AdminTableRow>
              ))}
            </AdminTable>
          )}
        </div>
      </section>
    </>
  );
}
export default TurnosAdmin;