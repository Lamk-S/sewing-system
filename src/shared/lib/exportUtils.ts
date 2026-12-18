import type { jsPDF } from 'jspdf';
import { formatDinero, formatPiezas, ZONA_TALLER } from './format';

export type ColumnFormat = 'text' | 'number' | 'currency';

export interface ExportColumn<T> {
  header: string;
  dataKey: keyof T & string;
  format?: ColumnFormat;
}

export interface OpcionesPdf {
  lineas?: string[];
  totales?: (string | number)[];
}

function celda(valor: unknown, formato: ColumnFormat | undefined): string {
  if (valor === null || valor === undefined || valor === '') return '—';
  if (formato === 'currency' && typeof valor === 'number') return formatDinero(valor);
  if (formato === 'number' && typeof valor === 'number') return formatPiezas(valor);
  return String(valor);
}

function fechaGeneracion(): string {
  return new Intl.DateTimeFormat('es-PE', { timeZone: ZONA_TALLER, dateStyle: 'long', timeStyle: 'short' }).format(new Date());
}

export async function construirPdfTabla<T extends object>(
  data: T[],
  columns: ExportColumn<T>[],
  titulo: string,
  opciones: OpcionesPdf = {},
): Promise<jsPDF> {
  const { default: JsPDF } = await import('jspdf');
  const { default: autoTable } = await import('jspdf-autotable');

  const doc = new JsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const ancho = doc.internal.pageSize.getWidth();
  const alto = doc.internal.pageSize.getHeight();
  const registros = data as Record<string, unknown>[];

  doc.setFillColor(30, 58, 95);
  doc.rect(0, 0, ancho, 16, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('LamkSew', 14, 10.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text('Producción y pago a destajo', 40, 10.5);

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text(titulo, 14, 26);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  const lineas = [...(opciones.lineas ?? []), `Generado: ${fechaGeneracion()} (hora de Lima) · tarifa congelada al registrar cada ticket`];
  lineas.forEach((l, i) => doc.text(l, 14, 32 + i * 4.5));

  autoTable(doc, {
    startY: 32 + lineas.length * 4.5 + 2,
    head: [columns.map((c) => c.header)],
    body: registros.map((fila) => columns.map((c) => celda(fila[c.dataKey], c.format))),
    foot: opciones.totales ? [opciones.totales.map(String)] : undefined,
    showFoot: 'lastPage',
    theme: 'grid',
    margin: { left: 14, right: 14, bottom: 14 },
    headStyles: { fillColor: [30, 58, 95], textColor: 255, fontStyle: 'bold', fontSize: 8.5 },
    footStyles: { fillColor: [225, 233, 243], textColor: [15, 23, 42], fontStyle: 'bold', fontSize: 8.5 },
    styles: { fontSize: 8, cellPadding: 2, lineColor: [226, 232, 240], lineWidth: 0.2 },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    columnStyles: Object.fromEntries(
      columns.flatMap((c, i) => (c.format === 'number' || c.format === 'currency' ? [[i, { halign: 'right' as const }]] : [])),
    ),
  });

  const total = doc.getNumberOfPages();
  for (let p = 1; p <= total; p += 1) {
    doc.setPage(p);
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(`LamkSew · Página ${p} de ${total}`, 14, alto - 6);
  }
  return doc;
}

export async function exportToPDF<T extends object>(
  data: T[],
  columns: ExportColumn<T>[],
  filename: string,
  titulo: string,
  opciones: OpcionesPdf = {},
): Promise<void> {
  if (data.length === 0) return;
  const doc = await construirPdfTabla(data, columns, titulo, opciones);
  doc.save(`${filename}.pdf`);
}