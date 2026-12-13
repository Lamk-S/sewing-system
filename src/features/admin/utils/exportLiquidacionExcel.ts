import type { Database } from '../../../types/supabase';

type RegistroRow = Database['public']['Tables']['registros_produccion']['Row'];
type RegistroExport = RegistroRow & {
  trabajador?: { nombres: string; apellidos: string } | null;
  operacion?: { nombre: string; prenda?: { nombre: string; codigo: string } | null } | null;
  color?: { nombre: string } | null;
};

type ResumenOperario = { trabajadorId: string; nombre: string; piezas: number; importe: number; horas: number; porHora: number };

function toNumber(v: number | string | null | undefined): number {
  if (v == null) return 0;
  return typeof v === 'number' ? v : Number(v) || 0;
}

function buildCSV(rows: RegistroExport[], resumen: ResumenOperario[], rangoLabel: string): string {
  const lines: string[] = [];
  lines.push(`Liquidación - ${rangoLabel}`);
  lines.push('');
  lines.push('Resumen por operario');
  lines.push('Operario,Piezas,Importe,Horas,$/Hora');
  for (const r of resumen) {
    lines.push(`${r.nombre},${r.piezas},${r.importe.toFixed(2)},${r.horas.toFixed(2)},${r.porHora.toFixed(2)}`);
  }
  lines.push('');
  lines.push('Detalle de tickets');
  lines.push('Fecha,Operario,Prenda,Operación,Color,Talla,Lote,Piezas,Tarifa,Importe');
  for (const reg of rows) {
    const trabajadorId = reg.trabajador_id;
    if (!trabajadorId) continue;
    const operario = reg.trabajador ? `${reg.trabajador.nombres} ${reg.trabajador.apellidos}`.trim() : trabajadorId;
    const prenda = reg.operacion?.prenda ? `${reg.operacion.prenda.codigo} ${reg.operacion.prenda.nombre}` : '';
    const op = reg.operacion?.nombre ?? '';
    const color = reg.color?.nombre ?? '';
    const cantidad = toNumber(reg.cantidad);
    const tarifa = toNumber(reg.precio_aplicado);
    const importe = cantidad * tarifa;
    lines.push(`${reg.fecha_trabajo},${operario},${prenda},${op},${color},${reg.talla},${reg.lote ?? ''},${cantidad},${tarifa},${importe.toFixed(2)}`);
  }
  return lines.join('\n');
}

export async function exportLiquidacionExcel(params: { registros: RegistroExport[]; resumen: ResumenOperario[]; rangoLabel: string; fileName?: string }) {
  const { registros, resumen, rangoLabel, fileName } = params;
  const safeName = fileName ?? `liquidacion-${rangoLabel.replace(/\s+/g, '-')}.xlsx`;

  try {
    const xlsxMod = await import(/* @vite-ignore */ 'xlsx');
    const XLSX = (xlsxMod as { default?: unknown }).default ?? xlsxMod;
    // @ts-expect-error dynamic xlsx
    const wb = XLSX.utils.book_new();
    const resumenRows = [
      ['Operario', 'Piezas', 'Importe', 'Horas', '$/Hora'],
      ...resumen.map((r) => [r.nombre, r.piezas, r.importe, r.horas, r.porHora]),
      [],
      ['Total', resumen.reduce((a, b) => a + b.piezas, 0), resumen.reduce((a, b) => a + b.importe, 0), '', ''],
    ];
    // @ts-expect-error dynamic
    const wsResumen = XLSX.utils.aoa_to_sheet(resumenRows);
    // @ts-expect-error dynamic
    XLSX.utils.book_append_sheet(wb, wsResumen, 'Resumen');

    const detalleRows = [
      ['Fecha', 'Operario', 'Prenda', 'Operación', 'Color', 'Talla', 'Lote', 'Piezas', 'Tarifa', 'Importe'],
      ...registros.map((reg) => {
        const tid = reg.trabajador_id;
        if (!tid) return [''];
        const operario = reg.trabajador ? `${reg.trabajador.nombres} ${reg.trabajador.apellidos}`.trim() : tid;
        const prenda = reg.operacion?.prenda ? `${reg.operacion.prenda.codigo} ${reg.operacion.prenda.nombre}` : '';
        const cantidad = toNumber(reg.cantidad);
        const tarifa = toNumber(reg.precio_aplicado);
        return [reg.fecha_trabajo, operario, prenda, reg.operacion?.nombre ?? '', reg.color?.nombre ?? '', reg.talla, reg.lote ?? '', cantidad, tarifa, cantidad * tarifa];
      }),
    ];
    // @ts-expect-error dynamic
    const wsDetalle = XLSX.utils.aoa_to_sheet(detalleRows);
    // @ts-expect-error dynamic
    XLSX.utils.book_append_sheet(wb, wsDetalle, 'Detalle');
    // @ts-expect-error dynamic
    XLSX.writeFile(wb, safeName);
    return { format: 'xlsx' as const, fileName: safeName };
  } catch {
    const csv = buildCSV(registros, resumen, rangoLabel);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = safeName.replace(/\.xlsx$/, '.csv');
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    return { format: 'csv' as const, fileName: a.download };
  }
}

export const exportToExcel = exportLiquidacionExcel;
export default exportLiquidacionExcel;
