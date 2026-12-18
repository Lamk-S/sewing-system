import { formatHora, formatRango, type RangoFechas } from '../../../shared/lib/format';
import type { ResumenOperario, RegistroAdmin } from '../services/adminService';

export interface DatosLiquidacion {
  rango: RangoFechas;
  resumen: ResumenOperario[];
  registros: RegistroAdmin[];
  nota?: string;
}

const FORMATO_DINERO = '"$"#,##0.00';
const COLOR_PRIMARIO = 'FF1E3A5F';

export function nombreArchivoLiquidacion(rango: RangoFechas): string {
  return rango.desde === rango.hasta ? `liquidacion-${rango.desde}.xlsx` : `liquidacion-${rango.desde}_a_${rango.hasta}.xlsx`;
}

/** Arma el libro y lo devuelve como bytes */
export async function construirLibroLiquidacion(d: DatosLiquidacion): Promise<ArrayBuffer> {
  const ExcelJS = (await import('exceljs')).default;
  const libro = new ExcelJS.Workbook();
  libro.creator = 'LamkSew';
  libro.created = new Date();

  // ---- Resumen ----
  const hojaResumen = libro.addWorksheet('Resumen', { properties: { tabColor: { argb: COLOR_PRIMARIO } } });
  hojaResumen.addRow([`Liquidación · ${formatRango(d.rango.desde, d.rango.hasta)}`]).font = { bold: true, size: 14 };
  hojaResumen.addRow([d.nota ?? 'Importes con la tarifa registrada en cada ticket. $/hora usa solo los días con turno cerrado.']);
  hojaResumen.addRow([]);
  const cabecera = hojaResumen.addRow(['Operario', 'Piezas', 'Importe', 'Horas cerradas', '$/hora', 'Días cerrados']);
  cabecera.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  cabecera.eachCell((c) => { c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLOR_PRIMARIO } }; });
  const inicio = hojaResumen.rowCount + 1;
  for (const r of d.resumen) {
    hojaResumen.addRow([r.nombre, r.piezas, r.importe, r.horasCerradas, r.porHora, r.diasCerrados]);
  }
  const fin = hojaResumen.rowCount;
  const importeCerrado = d.resumen.reduce((a, r) => a + r.importeCerrado, 0);
  const horas = d.resumen.reduce((a, r) => a + r.horasCerradas, 0);
  const totales = hojaResumen.addRow([
    'Taller',
    d.resumen.reduce((a, r) => a + r.piezas, 0),
    d.resumen.reduce((a, r) => a + r.importe, 0),
    horas,
    horas > 0 ? importeCerrado / horas : null,
    null,
  ]);
  totales.font = { bold: true };
  totales.eachCell((c) => { c.border = { top: { style: 'medium' } }; });
  hojaResumen.getColumn(1).width = 28;
  for (const n of [2, 3, 4, 5, 6]) hojaResumen.getColumn(n).width = 16;
  for (let f = inicio; f <= fin + 1; f += 1) {
    hojaResumen.getCell(f, 2).numFmt = '#,##0';
    hojaResumen.getCell(f, 3).numFmt = FORMATO_DINERO;
    hojaResumen.getCell(f, 4).numFmt = '0.0';
    hojaResumen.getCell(f, 5).numFmt = FORMATO_DINERO;
  }

  // ---- Detalle ----
  const hojaDetalle = libro.addWorksheet('Detalle', { properties: { tabColor: { argb: COLOR_PRIMARIO } }, views: [{ state: 'frozen', ySplit: 1 }] });
  hojaDetalle.columns = [
    { header: 'Fecha', key: 'fecha', width: 12 },
    { header: 'Hora', key: 'hora', width: 8 },
    { header: 'Operario', key: 'operario', width: 26 },
    { header: 'Prenda', key: 'prenda', width: 24 },
    { header: 'Operación', key: 'operacion', width: 28 },
    { header: 'Color', key: 'color', width: 16 },
    { header: 'Talla', key: 'talla', width: 8 },
    { header: 'Lote', key: 'lote', width: 14 },
    { header: 'Piezas', key: 'piezas', width: 10 },
    { header: 'Tarifa', key: 'tarifa', width: 12 },
    { header: 'Importe', key: 'importe', width: 14 },
  ];
  const encabezado = hojaDetalle.getRow(1);
  encabezado.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  encabezado.eachCell((c) => { c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLOR_PRIMARIO } }; });
  for (const r of d.registros) {
    hojaDetalle.addRow({
      fecha: r.fechaTrabajo,
      hora: formatHora(r.creadoEn),
      operario: r.operario,
      prenda: `${r.prendaCodigo} ${r.prendaNombre}`.trim(),
      operacion: r.operacion,
      color: r.color,
      talla: r.talla,
      lote: r.lote ?? '',
      piezas: r.cantidad,
      tarifa: r.tarifa,
      importe: r.importe,
    });
  }
  hojaDetalle.getColumn('piezas').numFmt = '#,##0';
  hojaDetalle.getColumn('tarifa').numFmt = FORMATO_DINERO;
  hojaDetalle.getColumn('importe').numFmt = FORMATO_DINERO;

  return libro.xlsx.writeBuffer() as Promise<ArrayBuffer>;
}