import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, TriangleAlert } from 'lucide-react';
import { toast } from 'sonner';
import { useAhora, useRangoFechas, useTallerPanel } from '../../shared/hooks/useAdmin';
import {
  formatDinero,
  formatDiaSemana,
  formatDuracionHoras,
  formatDuracionMin,
  formatHora,
  formatPiezas,
  formatRango,
  minutosDesde,
} from '../../shared/lib/format';
import { AdminTable, AdminTableCell, AdminTableRow } from '../../shared/components/ui/AdminTable';
import { PageHeader, SectionTitle } from './components/PageHeader';
import { RangeSelector } from './components/RangeSelector';
import { TapeBar } from './components/TapeBar';
import { ErrorPanel, Esqueleto, SinDatos } from './components/EstadosVista';
import { escalaCinta } from './utils/escala';
import { exportarLiquidacion } from './utils/exportLiquidacion';

const MARCA_DOLARES = 50;
const MAX_PARA_REVISAR = 5;

function textoActualizado(ahora: number, actualizadoEn: number): string {
  if (!actualizadoEn) return '';
  const min = Math.max(0, Math.floor((ahora - actualizadoEn) / 60_000));
  return min < 1 ? 'actualizado ahora mismo' : `actualizado hace ${min} min`;
}

export function AdminDashboard() {
  const { preset, rango, elegirPreset, elegirRango } = useRangoFechas('7dias');
  const consulta = useTallerPanel(rango);
  const ahora = useAhora();
  const [exportando, setExportando] = useState(false);
  const panel = consulta.data;

  const conProduccion = useMemo(
    () => (panel ? panel.resumen.filter((r) => r.piezas > 0).sort((a, b) => b.importe - a.importe || a.nombre.localeCompare(b.nombre)) : []),
    [panel],
  );
  const escala = useMemo(() => escalaCinta(Math.max(0, ...conProduccion.map((r) => r.importe)), MARCA_DOLARES), [conProduccion]);

  const exportar = async () => {
    if (!panel || exportando) return;
    setExportando(true);
    const id = toast.loading('Preparando la liquidación…');
    try {
      const r = await exportarLiquidacion({ rango }, panel.resumen, (cargados, total) => toast.loading(`Descargando registros ${formatPiezas(cargados)} de ${formatPiezas(total)}…`, { id }));
      toast.success(`Liquidación lista: ${formatPiezas(r.registros)} registros.`, { id });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'No se pudo exportar la liquidación.', { id });
    } finally {
      setExportando(false);
    }
  };

  const acciones = (
    <>
      <RangeSelector preset={preset} rango={rango} onPreset={elegirPreset} onRango={elegirRango} />
      <button
        type="button"
        onClick={() => void exportar()}
        disabled={!panel || exportando}
        className="inline-flex h-12 items-center gap-2 rounded-lg bg-primary px-5 text-[15px] font-semibold text-primary-foreground hover:bg-[#2B4F7E] disabled:opacity-50"
      >
        <Download className="size-4" aria-hidden="true" />
        {exportando ? 'Exportando…' : 'Exportar liquidación'}
      </button>
    </>
  );

  if (!panel) {
    return (
      <>
        <PageHeader title="Taller" actions={acciones} />
        {consulta.isError ? <ErrorPanel titulo="No se pudo cargar el taller" mensaje={consulta.error.message} onReintentar={() => void consulta.refetch()} /> : <Esqueleto filas={6} />}
      </>
    );
  }

  const { totales, enTurno, paraRevisar } = panel;
  const totalOperarios = panel.resumen.length;

  return (
    <>
      <PageHeader title="Taller" actions={acciones} />

      <p className="-mt-3 mb-4 flex flex-wrap items-center gap-x-2 gap-y-2 text-sm text-muted-foreground">
        <span>
          {formatRango(rango.desde, rango.hasta)} · {textoActualizado(ahora, consulta.dataUpdatedAt)}
        </span>
        <button type="button" onClick={() => void consulta.refetch()} disabled={consulta.isFetching} className="h-9 rounded-md border border-[#94A3B8] bg-white px-3 text-sm font-medium text-foreground hover:bg-muted disabled:opacity-60">
          {consulta.isFetching ? 'Actualizando…' : 'Actualizar'}
        </button>
      </p>

      {consulta.isError ? (
        <p role="alert" className="mb-4 flex items-start gap-2 rounded-md border border-[#F5B5B5] bg-[#FEF2F2] px-3 py-2 text-sm text-destructive">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" /> No se pudo actualizar: {consulta.error.message} Se muestran los últimos datos cargados.
        </p>
      ) : null}

      <section aria-label="Resumen del período" className={consulta.isPlaceholderData ? 'opacity-60' : undefined}>
        {totales.conProduccion > 0 ? (
          <p className="text-[26px] font-semibold leading-tight tracking-tight text-foreground md:text-[34px]">
            {totales.conProduccion === 1 ? '1 operario con producción' : `${totales.conProduccion} operarios con producción`}, {formatPiezas(totales.piezas)} {totales.piezas === 1 ? 'pieza confeccionada' : 'piezas confeccionadas'} y{' '}
            <span className="whitespace-nowrap rounded bg-[#E1E9F3] px-2 font-mono text-tabular">{formatDinero(totales.importe)}</span> por pagar.
          </p>
        ) : (
          <p className="text-[26px] font-semibold leading-tight tracking-tight text-foreground md:text-[34px]">Todavía no hay producción registrada en este período.</p>
        )}
        <p className="mt-3 text-sm text-muted-foreground">Importes con la tarifa registrada en cada ticket. Los tickets que aún están en el equipo de un operario no se cuentan.</p>
      </section>

      <div className="mt-10 grid gap-x-12 gap-y-10 xl:grid-cols-[minmax(0,1fr)_23rem]">
        <section>
          <SectionTitle title="Producción por operario" aside={<Link to="/admin/operarios" className="font-medium text-primary underline underline-offset-2">Ver ranking y eficiencia →</Link>} />
          {conProduccion.length === 0 ? (
            <SinDatos>Sin producción en este período.</SinDatos>
          ) : (
            <AdminTable
              caption="Producción por operario"
              columns={[
                { key: 'n', label: '#', className: 'w-10' },
                { key: 'op', label: 'Operario' },
                { key: 'imp', label: 'Importe', className: 'w-[42%]' },
                { key: 'pz', label: 'Piezas', align: 'right' },
                { key: 'ph', label: '$/hora', align: 'right' },
              ]}
            >
              {conProduccion.map((r, i) => (
                <AdminTableRow key={r.trabajadorId}>
                  <AdminTableCell ocultaEnTarjeta className="text-muted-foreground">{i + 1}</AdminTableCell>
                  <AdminTableCell titulo className="font-medium">{r.nombre}</AdminTableCell>
                  <AdminTableCell label="Importe"><TapeBar valor={r.importe} escala={escala} marca={MARCA_DOLARES} etiqueta={formatDinero(r.importe)} /></AdminTableCell>
                  <AdminTableCell label="Piezas" mono align="right">{formatPiezas(r.piezas)}</AdminTableCell>
                  <AdminTableCell label="$/hora" mono align="right">{r.porHora === null ? '—' : formatDinero(r.porHora)}</AdminTableCell>
                </AdminTableRow>
              ))}
            </AdminTable>
          )}
          <p className="mt-4 text-sm text-muted-foreground">Cada marca de la cinta equivale a {formatDinero(MARCA_DOLARES).replace('.00', '')}. $/hora = lo ganado en el día ÷ horas de turnos cerrados; los días con turno abierto no entran.</p>
        </section>

        <div className="space-y-10">
          <section>
            <SectionTitle as="h2" title="En turno ahora" aside={<span className="font-mono text-tabular text-foreground">{enTurno.length} de {totalOperarios}</span>} />
            {enTurno.length === 0 ? (
              <SinDatos>Nadie está en turno ahora.</SinDatos>
            ) : (
              <ul className="divide-y divide-border">
                {enTurno.map((t) => (
                  <li key={t.id} className="flex items-center justify-between gap-4 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-[15px] font-semibold">{t.nombre}</p>
                      <p className="font-mono text-sm text-tabular text-muted-foreground">desde {formatHora(t.horaInicio)}</p>
                    </div>
                    <span className="shrink-0 font-mono text-[15px] text-tabular">{formatDuracionMin(minutosDesde(t.horaInicio, ahora))}</span>
                  </li>
                ))}
              </ul>
            )}
            <Link to="/admin/turnos" className="mt-3 inline-block font-medium text-primary underline underline-offset-2">Abrir monitor de turnos →</Link>
          </section>

          <section>
            <SectionTitle title="Para revisar" aside={<span className="font-mono text-tabular text-foreground">{paraRevisar.total}</span>} />
            {paraRevisar.items.length === 0 ? (
              <SinDatos>No hay turnos por revisar en este período.</SinDatos>
            ) : (
              <ul className="divide-y divide-border">
                {paraRevisar.items.slice(0, MAX_PARA_REVISAR).map((t) => (
                  <li key={t.id} className="py-3">
                    <p className="flex items-center gap-2 text-[15px] font-semibold text-destructive">
                      <TriangleAlert className="size-4 shrink-0" aria-hidden="true" />
                      {t.motivo === 'cierre_inmediato' ? 'Turno cerrado casi al instante' : 'Turno anómalo'}
                    </p>
                    <p className="mt-0.5 text-[15px]">
                      {t.nombre} · {formatDiaSemana(t.fecha)}
                      {t.horas !== null ? <> · <span className="font-mono text-tabular">{formatDuracionHoras(t.horas)}</span></> : null}
                    </p>
                  </li>
                ))}
              </ul>
            )}
            {paraRevisar.total > MAX_PARA_REVISAR ? (
              <Link to="/admin/turnos" className="mt-3 inline-block font-medium text-primary underline underline-offset-2">Ver los {paraRevisar.total} en Turnos →</Link>
            ) : null}
          </section>
        </div>
      </div>
    </>
  );
}
export default AdminDashboard;