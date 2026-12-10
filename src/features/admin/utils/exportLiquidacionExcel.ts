interface Registro {
  fecha: string;
  operario: string;
  prenda: string;
  operacion: string;
  color: string;
  talla: string;
  lote: string;
  piezas: number;
  tarifa: number;
  importe: number;
}

interface ResumenOperario {
  piezas: number;
  importe: number;
  tickets: number;
}

function toCsv(rows: Record<string, string | number>[]): string {
  if (rows.length === 0) return '';
  const headers = Object.keys(rows[0]);
  const escape = (v: string | number) => {
    const s = String(v);
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  const lines = [headers.map(escape).join(','), ...rows.map((r) => headers.map((h) => escape(r[h])).join(','))];
  return lines.join('\n');
}

export function exportLiquidacionExcel(registros: Registro[], filename = 'liquidacion.csv'): void {
  const resumenMap = registros.reduce<Record<string, ResumenOperario>>((acc, r) => {
    if (!acc[r.operario]) acc[r.operario] = { piezas: 0, importe: 0, tickets: 0 };
    acc[r.operario].piezas += r.piezas;
    acc[r.operario].importe += r.importe;
    acc[r.operario].tickets += 1;
    return acc;
  }, {});

  const resumenRows = Object.entries(resumenMap).map(([operario, v]) => ({
    Operario: operario,
    Tickets: v.tickets,
    Piezas: v.piezas,
    Importe: v.importe.toFixed(2),
  }));

  const detalleRows = registros.map((r) => ({
    Fecha: r.fecha,
    Operario: r.operario,
    Prenda: r.prenda,
    Operacion: r.operacion,
    Color: r.color,
    Talla: r.talla,
    Lote: r.lote,
    Piezas: r.piezas,
    Tarifa: r.tarifa,
    Importe: r.importe,
  }));

  const csvResumen = toCsv(resumenRows);
  const csvDetalle = toCsv(detalleRows);

  const combined = `Resumen por operario\n${csvResumen}\n\nDetalle tickets\n${csvDetalle}`;
  const blob = new Blob([combined], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename.endsWith('.csv') || filename.endsWith('.xlsx') ? filename.replace('.xlsx', '.csv') : `${filename}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
