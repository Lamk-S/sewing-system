import { useMemo } from 'react';
import { useOperariosResumen, useRangoFechas } from '../../shared/hooks/useAdmin';
import { diasEnRango, formatDinero, formatHoras, formatPiezas, formatRango } from '../../shared/lib/format';
import { AdminTable, AdminTableCell, AdminTableFooterRow, AdminTableRow } from '../../shared/components/ui/AdminTable';
import { PageHeader, SectionTitle } from './components/PageHeader';
import { RangeSelector } from './components/RangeSelector';
import { GraficoPorHora } from './components/GraficoPorHora';
import { ErrorPanel, Esqueleto, SinDatos } from './components/EstadosVista';
import { escalaPorHora } from './utils/escala';
import type { ResumenOperario } from './services/adminService';

interface Comparacion { masPiezas: ResumenOperario; mejorPorHora: ResumenOperario }

/** Quién hizo más piezas y quién ganó más por hora; null si es la misma persona o faltan datos. */
function compararLideres(resumen: ResumenOperario[]): Comparacion | null {
  const conHora = resumen.filter((r) => r.porHora !== null);
  if (conHora.length === 0) return null;
  const mejorPorHora = conHora.reduce((a, b) => ((b.porHora ?? 0) > (a.porHora ?? 0) ? b : a));
  const masPiezas = resumen.reduce((a, b) => (b.piezas > a.piezas ? b : a));
  return masPiezas.piezas > 0 && masPiezas.trabajadorId !== mejorPorHora.trabajadorId ? { masPiezas, mejorPorHora } : null;
}

export function OperariosAdmin() {
  const { preset, rango, elegirPreset, elegirRango } = useRangoFechas('7dias');
  const { data: resumen, totales, mediana, isError, error, refetch, isPlaceholderData } = useOperariosResumen(rango);

  const ordenado = useMemo(() => (resumen ? [...resumen].sort((a, b) => b.importe - a.importe || a.nombre.localeCompare(b.nombre)) : []), [resumen]);
  const puntos = useMemo(
    () => ordenado.map((r) => ({ id: r.trabajadorId, nombre: r.nombre, porHora: r.porHora })).sort((a, b) => (b.porHora ?? -1) - (a.porHora ?? -1)),
    [ordenado],
  );
  const escala = useMemo(() => escalaPorHora(ordenado.flatMap((r) => (r.porHora === null ? [] : [r.porHora]))), [ordenado]);
  const dias = diasEnRango(rango.desde, rango.hasta);
  const comparacion = useMemo(() => compararLideres(ordenado), [ordenado]);

  const cabecera = <PageHeader title="Operarios" actions={<RangeSelector preset={preset} rango={rango} onPreset={elegirPreset} onRango={elegirRango} />} />;

  if (!resumen) {
    return (
      <>
        {cabecera}
        {isError ? <ErrorPanel titulo="No se pudo cargar a los operarios" mensaje={error.message} onReintentar={() => void refetch()} /> : <Esqueleto filas={6} />}
      </>
    );
  }

  return (
    <>
      {cabecera}
      {isError ? <div className="mb-6"><ErrorPanel titulo="No se pudo actualizar" mensaje={`${error.message} Se muestran los últimos datos cargados.`} onReintentar={() => void refetch()} /></div> : null}

      <div className={isPlaceholderData ? 'opacity-60' : undefined}>
        <section>
          <SectionTitle title="Lo que gana cada operario por hora" aside={`${formatRango(rango.desde, rango.hasta)} · solo turnos cerrados`} />
          {mediana === null ? (
            <SinDatos>Todavía no hay días con turno cerrado en este período.</SinDatos>
          ) : (
            <>
              <p className="mt-4 max-w-3xl text-[15px] leading-relaxed">
                Mediana del taller: <span className="font-mono font-semibold text-tabular">{formatDinero(mediana)}</span> por hora.
                {comparacion ? (
                  <>
                    {' '}Más piezas no siempre significa más por hora: <strong>{comparacion.masPiezas.nombre}</strong> confeccionó más piezas (<span className="font-mono text-tabular">{formatPiezas(comparacion.masPiezas.piezas)}</span>), pero <strong>{comparacion.mejorPorHora.nombre}</strong> ganó más por hora.
                  </>
                ) : null}
              </p>
              <div className="mt-5">
                <GraficoPorHora puntos={puntos} mediana={mediana} escala={escala} />
              </div>
              <p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
                <span aria-hidden="true" className="inline-block h-4 border-l-2 border-dashed border-foreground" />
                Línea discontinua: mediana del taller. Cada marca de la cinta = {formatDinero(escala.pasoMarca)}.
              </p>
            </>
          )}
        </section>

        <section className="mt-12">
          <SectionTitle title="Ranking del periodo" aside="Ordenado por importe, de mayor a menor" />
          {ordenado.length === 0 ? (
            <SinDatos>No hay operarios registrados.</SinDatos>
          ) : (
            <AdminTable
              caption="Ranking del período por importe"
              columns={[
                { key: 'n', label: '#', className: 'w-10' },
                { key: 'op', label: 'Operario' },
                { key: 'pz', label: 'Piezas', align: 'right' },
                { key: 'im', label: 'Importe', align: 'right', ordenada: true },
                { key: 'hr', label: 'Horas', align: 'right' },
                { key: 'ph', label: '$/hora', align: 'right' },
                { key: 'dc', label: 'Días cerrados', align: 'right' },
              ]}
              footer={
                <AdminTableFooterRow>
                  <AdminTableCell ocultaEnTarjeta>{null}</AdminTableCell>
                  <AdminTableCell titulo>Taller</AdminTableCell>
                  <AdminTableCell label="Piezas" mono align="right">{formatPiezas(totales?.piezas)}</AdminTableCell>
                  <AdminTableCell label="Importe" mono align="right">{formatDinero(totales?.importe)}</AdminTableCell>
                  <AdminTableCell label="Horas" mono align="right">{formatHoras(totales?.horas)}</AdminTableCell>
                  <AdminTableCell label="$/hora" mono align="right">{totales?.porHora == null ? '—' : formatDinero(totales.porHora)}</AdminTableCell>
                  <AdminTableCell ocultaEnTarjeta>{null}</AdminTableCell>
                </AdminTableFooterRow>
              }
            >
              {ordenado.map((r, i) => (
                <AdminTableRow key={r.trabajadorId}>
                  <AdminTableCell ocultaEnTarjeta className="text-muted-foreground">{i + 1}</AdminTableCell>
                  <AdminTableCell titulo className="font-semibold">{r.nombre}</AdminTableCell>
                  <AdminTableCell label="Piezas" mono align="right">{formatPiezas(r.piezas)}</AdminTableCell>
                  <AdminTableCell label="Importe" mono align="right">{formatDinero(r.importe)}</AdminTableCell>
                  <AdminTableCell label="Horas" mono align="right">{formatHoras(r.horasCerradas)}</AdminTableCell>
                  <AdminTableCell label="$/hora" mono align="right">{r.porHora === null ? '—' : formatDinero(r.porHora)}</AdminTableCell>
                  <AdminTableCell label="Días cerrados" mono align="right">{r.diasCerrados} de {dias}</AdminTableCell>
                </AdminTableRow>
              ))}
            </AdminTable>
          )}
          <p className="mt-4 text-sm text-muted-foreground">$/hora cuenta solo los días con turno cerrado, así que puede no coincidir con importe ÷ horas. La fila Taller es el promedio ponderado.</p>
        </section>
      </div>
    </>
  );
}
export default OperariosAdmin;