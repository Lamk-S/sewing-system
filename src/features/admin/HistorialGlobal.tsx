import { useMemo, useState } from 'react';
import { ArrowRight, CalendarRange, ChevronDown, FileSpreadsheet, FileText, Search } from 'lucide-react';
import { DropdownMenu } from 'radix-ui';
import { toast } from 'sonner';
import { FILAS_POR_PAGINA, useDebounce, useOpcionesRegistros, useRangoFechas, useRegistros } from '../../shared/hooks/useAdmin';
import { formatDinero, formatPiezas, formatDiaCorto, formatHora, validarRango } from '../../shared/lib/format';
import { exportToPDF, type ExportColumn } from '../../shared/lib/exportUtils';
import { AdminTable, AdminTableCell, AdminTableRow } from '../../shared/components/ui/AdminTable';
import { PageHeader } from './components/PageHeader';
import { ErrorPanel, Esqueleto, SinDatos } from './components/EstadosVista';
import { exportarLiquidacion } from './utils/exportLiquidacion';
import { esColorClaro } from './utils/color';
import { obtenerResumenOperarios, obtenerTodosLosRegistros, type FiltrosRegistros, type RegistroAdmin } from './services/adminService';

const CAMPO = 'mt-1 h-11 w-full rounded-lg border border-[#94A3B8] bg-white px-3 text-[15px] text-foreground';
const ETIQUETA = 'block text-sm font-medium text-foreground';
const ITEM_MENU = 'block w-full cursor-pointer rounded-md px-3 py-2.5 text-left outline-none data-[highlighted]:bg-[#E1E9F3]';

const COLUMNAS_PDF: ExportColumn<Record<string, unknown>>[] = [
  { header: 'Fecha', dataKey: 'fecha' },
  { header: 'Hora', dataKey: 'hora' },
  { header: 'Operario', dataKey: 'operario' },
  { header: 'Prenda', dataKey: 'prenda' },
  { header: 'Operación', dataKey: 'operacion' },
  { header: 'Color', dataKey: 'color' },
  { header: 'Talla', dataKey: 'talla' },
  { header: 'Lote', dataKey: 'lote' },
  { header: 'Piezas', dataKey: 'piezas', format: 'number' },
  { header: 'Tarifa', dataKey: 'tarifa', format: 'currency' },
  { header: 'Importe', dataKey: 'importe', format: 'currency' },
];

function filaPdf(r: RegistroAdmin): Record<string, unknown> {
  return {
    fecha: formatDiaCorto(r.fechaTrabajo), hora: formatHora(r.creadoEn), operario: r.operario, prenda: r.prendaNombre, operacion: r.operacion,
    color: r.color, talla: r.talla, lote: r.lote, piezas: r.cantidad, tarifa: r.tarifa, importe: r.importe,
  };
}

export function HistorialGlobal() {
  const { rango, elegirRango } = useRangoFechas('7dias');
  const [buscar, setBuscar] = useState('');
  const [operarioId, setOperarioId] = useState('');
  const [prendaId, setPrendaId] = useState('');
  const [colorId, setColorId] = useState('');
  const [pagina, setPagina] = useState(1);
  const [exportando, setExportando] = useState<'excel' | 'pdf' | null>(null);

  const buscarRetrasado = useDebounce(buscar);
  const errorRango = validarRango(rango.desde, rango.hasta);
  const filtros = useMemo<FiltrosRegistros>(
    () => ({
      rango,
      operarioId: operarioId || undefined,
      prendaId: prendaId ? Number(prendaId) : undefined,
      colorId: colorId ? Number(colorId) : undefined,
      buscar: buscarRetrasado.trim() || undefined,
    }),
    [rango, operarioId, prendaId, colorId, buscarRetrasado],
  );

  const opciones = useOpcionesRegistros();
  const consulta = useRegistros(filtros, pagina, !errorRango);
  const datos = consulta.data;
  const totalPaginas = datos ? Math.max(1, Math.ceil(datos.totalFilas / FILAS_POR_PAGINA)) : 1;
  const paginaActual = datos?.pagina ?? pagina;
  const desde = datos && datos.totalFilas > 0 ? (paginaActual - 1) * FILAS_POR_PAGINA + 1 : 0;
  const hasta = datos ? Math.min(paginaActual * FILAS_POR_PAGINA, datos.totalFilas) : 0;

  const cambiar = (poner: (v: string) => void) => (valor: string) => { poner(valor); setPagina(1); };

  const exportar = async (tipo: 'excel' | 'pdf') => {
    if (exportando || errorRango) return;
    setExportando(tipo);
    const id = toast.loading(tipo === 'excel' ? 'Preparando la liquidación…' : 'Preparando el PDF…');
    try {
      if (tipo === 'excel') {
        const resumen = await obtenerResumenOperarios(rango);
        const r = await exportarLiquidacion(filtros, resumen, (c, t) => toast.loading(`Descargando registros ${formatPiezas(c)} de ${formatPiezas(t)}…`, { id }));
        toast.success(`Liquidación lista: ${formatPiezas(r.registros)} registros.`, { id });
      } else {
        const todos = await obtenerTodosLosRegistros(filtros, { alProgresar: (c, t) => toast.loading(`Descargando registros ${formatPiezas(c)} de ${formatPiezas(t)}…`, { id }) });
        if (todos.length === 0) { toast.info('No hay registros para exportar con este filtro.', { id }); return; }
        const piezas = todos.reduce((s, r) => s + r.cantidad, 0);
        const importe = todos.reduce((s, r) => s + r.importe, 0);
        await exportToPDF(todos.map(filaPdf), COLUMNAS_PDF, `registros-${rango.desde}_a_${rango.hasta}`, 'Registros de producción', {
          lineas: [`Período: ${rango.desde} a ${rango.hasta} · ${formatPiezas(todos.length)} registros · ${formatPiezas(piezas)} piezas · ${formatDinero(importe)}`],
          totales: ['Total', '', '', '', '', '', '', '', formatPiezas(piezas), '', formatDinero(importe)],
        });
        toast.success(`PDF listo: ${formatPiezas(todos.length)} registros.`, { id });
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'No se pudo exportar.', { id });
    } finally {
      setExportando(null);
    }
  };

  const menuExportar = (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button type="button" disabled={Boolean(exportando) || Boolean(errorRango)} className="inline-flex h-12 items-center gap-2 rounded-lg bg-primary px-5 text-[15px] font-semibold text-primary-foreground hover:bg-[#2B4F7E] disabled:opacity-50">
          {exportando ? 'Exportando…' : 'Exportar'} <ChevronDown className="size-4" aria-hidden="true" />
        </button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content align="end" sideOffset={8} className="z-50 w-72 rounded-lg border border-border bg-white p-1.5 shadow-lg">
          <DropdownMenu.Item className={ITEM_MENU} onSelect={() => void exportar('excel')}>
            <span className="flex items-center gap-2 font-semibold"><FileSpreadsheet className="size-4" aria-hidden="true" /> Liquidación en Excel</span>
            <span className="mt-0.5 block text-sm text-muted-foreground">Resumen por operario y detalle de tickets</span>
          </DropdownMenu.Item>
          <DropdownMenu.Item className={ITEM_MENU} onSelect={() => void exportar('pdf')}>
            <span className="flex items-center gap-2 font-semibold"><FileText className="size-4" aria-hidden="true" /> Reporte en PDF</span>
            <span className="mt-0.5 block text-sm text-muted-foreground">Los {formatPiezas(datos?.totalFilas ?? 0)} registros del filtro actual</span>
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );

  return (
    <>
      <PageHeader title="Registros" actions={menuExportar} />

      <form role="search" aria-label="Filtros de registros" onSubmit={(e) => e.preventDefault()} className="grid gap-x-4 gap-y-3 sm:grid-cols-2 lg:grid-cols-12 2xl:grid-cols-[1.5fr_21rem_1fr_1fr_1fr]">
        <label className={`${ETIQUETA} sm:col-span-2 lg:col-span-6 2xl:col-span-1`}>
          Buscar
          <span className="relative block">
            <Search className="pointer-events-none absolute left-3 top-1/2 mt-0.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <input type="search" value={buscar} onChange={(e) => { setBuscar(e.target.value); setPagina(1); }} placeholder="Lote, operación u operario" maxLength={80} className={`${CAMPO} pl-9`} />
          </span>
        </label>
        <div role="group" aria-labelledby="periodo-etiqueta" className="min-w-0 sm:col-span-2 lg:col-span-6 2xl:col-span-1">
          <span id="periodo-etiqueta" className={ETIQUETA}>Periodo</span>
          <div className="mt-1 flex h-11 items-center gap-2 rounded-lg border border-[#94A3B8] bg-white px-3 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20">
            <CalendarRange className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <input type="date" aria-label="Fecha desde" value={rango.desde} max={rango.hasta}
              onChange={(e) => { elegirRango({ desde: e.target.value, hasta: rango.hasta }); setPagina(1); }}
              className="h-8 min-w-0 flex-1 border-0 bg-transparent p-0 text-[15px] tabular-nums text-foreground outline-none" />
            <ArrowRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <input type="date" aria-label="Fecha hasta" value={rango.hasta} min={rango.desde}
              onChange={(e) => { elegirRango({ desde: rango.desde, hasta: e.target.value }); setPagina(1); }}
              className="h-8 min-w-0 flex-1 border-0 bg-transparent p-0 text-[15px] tabular-nums text-foreground outline-none" />
          </div>
        </div>
        <label className={`${ETIQUETA} lg:col-span-4 2xl:col-span-1`}>
          Operario
          <select value={operarioId} onChange={(e) => cambiar(setOperarioId)(e.target.value)} className={CAMPO}>
            <option value="">Todos</option>
            {opciones.operarios.map((o) => <option key={o.id} value={o.id}>{o.nombre}</option>)}
          </select>
        </label>
        <label className={`${ETIQUETA} lg:col-span-4 2xl:col-span-1`}>
          Prenda
          <select value={prendaId} onChange={(e) => cambiar(setPrendaId)(e.target.value)} className={CAMPO}>
            <option value="">Todas</option>
            {opciones.prendas.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
          </select>
        </label>
        <label className={`${ETIQUETA} lg:col-span-4 2xl:col-span-1`}>
          Color
          <select value={colorId} onChange={(e) => cambiar(setColorId)(e.target.value)} className={CAMPO}>
            <option value="">Todos</option>
            {opciones.colores.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
          </select>
        </label>
      </form>
      {errorRango ? <p role="alert" className="mt-3 text-sm font-medium text-destructive">{errorRango}</p> : null}

      <div className="mt-4 border-y border-border py-3 text-[15px]" aria-live="polite">
        {datos ? (
          <>
            <span className="font-mono text-tabular font-semibold">{formatPiezas(datos.totalFilas)}</span> registros ·{' '}
            <span className="font-mono text-tabular font-semibold">{formatPiezas(datos.totalPiezas)}</span> piezas ·{' '}
            <span className="rounded bg-[#E1E9F3] px-1.5 font-mono text-tabular font-semibold">{formatDinero(datos.totalImporte)}</span>
            <span className="text-muted-foreground"> · lo que ves ya está en el servidor; los tickets guardados en el equipo de un operario aparecen cuando se envían.</span>
          </>
        ) : <span className="text-muted-foreground">Calculando totales…</span>}
      </div>

      <div className={`mt-2 ${consulta.isPlaceholderData ? 'opacity-60' : ''}`}>
        {errorRango ? null : !datos ? (
          consulta.isError ? <ErrorPanel titulo="No se pudieron cargar los registros" mensaje={consulta.error.message} onReintentar={() => void consulta.refetch()} /> : <Esqueleto filas={8} />
        ) : datos.filas.length === 0 ? (
          <SinDatos>Sin registros para este filtro. Prueba ampliar las fechas o limpiar la búsqueda.</SinDatos>
        ) : (
          <AdminTable
            caption="Registros de producción"
            columns={[
              { key: 'f', label: 'Fecha', ordenada: true },
              { key: 'o', label: 'Operario' },
              { key: 'p', label: 'Prenda' },
              { key: 'op', label: 'Operación' },
              { key: 'c', label: 'Color' },
              { key: 't', label: 'Talla' },
              { key: 'l', label: 'Lote' },
              { key: 'pz', label: 'Piezas', align: 'right' },
              { key: 'ta', label: 'Tarifa', align: 'right' },
              { key: 'im', label: 'Importe', align: 'right' },
            ]}
          >
            {datos.filas.map((r) => (
              <AdminTableRow key={r.id}>
                <AdminTableCell label="Fecha" mono className="whitespace-nowrap text-[14px]">
                  {formatDiaCorto(r.fechaTrabajo).padStart(6, '0')}{r.creadoEn ? ` ${formatHora(r.creadoEn)}` : ''}
                </AdminTableCell>
                <AdminTableCell titulo className="font-semibold">{r.operario}</AdminTableCell>
                <AdminTableCell label="Prenda" className="text-muted-foreground">{r.prendaNombre}</AdminTableCell>
                <AdminTableCell label="Operación">{r.operacion}</AdminTableCell>
                <AdminTableCell label="Color">
                  <span className="inline-flex items-center gap-2">
                    <span aria-hidden="true" className={`size-3 shrink-0 rounded-full border ${r.colorHex && !esColorClaro(r.colorHex) ? 'border-transparent' : 'border-[#7B8798]'}`} style={{ background: r.colorHex ?? '#FFFFFF' }} />
                    {r.color}
                  </span>
                </AdminTableCell>
                <AdminTableCell label="Talla" mono>{r.talla}</AdminTableCell>
                <AdminTableCell label="Lote" mono>{r.lote ?? '—'}</AdminTableCell>
                <AdminTableCell label="Piezas" mono align="right">{formatPiezas(r.cantidad)}</AdminTableCell>
                <AdminTableCell label="Tarifa" mono align="right" className="text-muted-foreground">{formatDinero(r.tarifa)}</AdminTableCell>
                <AdminTableCell label="Importe" mono align="right" className="font-semibold">{formatDinero(r.importe)}</AdminTableCell>
              </AdminTableRow>
            ))}
          </AdminTable>
        )}
      </div>

      {datos && datos.totalFilas > 0 ? (
        <nav aria-label="Paginación" className="mt-4 flex flex-wrap items-center justify-between gap-3 text-[15px]">
          <p>Mostrando <span className="font-mono text-tabular font-semibold">{desde}-{hasta}</span> de <span className="font-mono text-tabular font-semibold">{formatPiezas(datos.totalFilas)}</span></p>
          <div className="flex items-center gap-3">
            <button type="button" disabled={paginaActual <= 1} onClick={() => setPagina(Math.max(1, paginaActual - 1))} className="h-11 rounded-lg border border-[#94A3B8] bg-white px-4 font-medium hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50">Anterior</button>
            <span className="font-mono text-tabular" aria-current="page">{paginaActual} / {totalPaginas}</span>
            <button type="button" disabled={paginaActual >= totalPaginas} onClick={() => setPagina(Math.min(totalPaginas, paginaActual + 1))} className="h-11 rounded-lg border border-[#94A3B8] bg-white px-4 font-medium hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50">Siguiente</button>
          </div>
        </nav>
      ) : null}
    </>
  );
}
export default HistorialGlobal;