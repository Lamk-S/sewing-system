import type { Database } from '../../../types/supabase';
import { toNumber, type RangoFechas } from '../../../shared/lib/format';
import type { RegistroAdmin, ResumenOperario } from '../services/adminService';
import { construirLibroLiquidacion } from './libroLiquidacion';

type RegistroRow = Database['public']['Tables']['registros_produccion']['Row'];
type RegistroExport = RegistroRow & {
  trabajador?: { nombres: string; apellidos: string } | null;
  operacion?: { nombre: string; prenda?: { nombre: string; codigo: string } | null } | null;
  color?: { nombre: string; codigo_hex?: string | null } | null;
};
type ResumenAntiguo = { trabajadorId: string; nombre: string; piezas: number; importe: number; horas: number; porHora: number };

function rangoDeEtiqueta(etiqueta: string, registros: RegistroExport[]): RangoFechas {
  const m = /(\d{4}-\d{2}-\d{2})_a_(\d{4}-\d{2}-\d{2})/.exec(etiqueta);
  if (m) return { desde: m[1], hasta: m[2] };
  const fechas = registros.map((r) => r.fecha_trabajo).sort();
  const hoy = new Date().toISOString().slice(0, 10);
  return { desde: fechas[0] ?? hoy, hasta: fechas[fechas.length - 1] ?? hoy };
}

export async function exportLiquidacionExcel(params: { registros: RegistroExport[]; resumen: ResumenAntiguo[]; rangoLabel: string; fileName?: string }) {
  const { registros, resumen, rangoLabel, fileName } = params;
  const filas: RegistroAdmin[] = registros.map((r) => {
    const cantidad = toNumber(r.cantidad);
    const tarifa = toNumber(r.precio_aplicado);
    return {
      id: r.id,
      creadoEn: r.created_at ?? null,
      fechaTrabajo: r.fecha_trabajo,
      trabajadorId: r.trabajador_id,
      operario: r.trabajador ? `${r.trabajador.nombres} ${r.trabajador.apellidos}`.trim() : r.trabajador_id,
      prendaCodigo: r.operacion?.prenda?.codigo ?? '',
      prendaNombre: r.operacion?.prenda?.nombre ?? '',
      operacion: r.operacion?.nombre ?? '',
      color: r.color?.nombre ?? '',
      colorHex: r.color?.codigo_hex ?? null,
      talla: r.talla,
      lote: r.lote ?? null,
      cantidad,
      tarifa,
      importe: cantidad * tarifa,
    };
  });
  const filasResumen: ResumenOperario[] = resumen.map((r) => ({
    trabajadorId: r.trabajadorId,
    nombre: r.nombre,
    piezas: r.piezas,
    importe: r.importe,
    horasCerradas: r.horas,
    importeCerrado: r.porHora > 0 ? r.porHora * r.horas : 0,
    diasCerrados: 0,
    porHora: r.porHora > 0 ? r.porHora : null,
  }));
  const bytes = await construirLibroLiquidacion({ rango: rangoDeEtiqueta(rangoLabel, registros), resumen: filasResumen, registros: filas });
  const { saveAs } = await import('file-saver');
  const archivo = fileName ?? `liquidacion-${rangoLabel.replace(/\s+/g, '-')}.xlsx`;
  saveAs(new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), archivo);
  return { format: 'xlsx' as const, fileName: archivo };
}

export const exportToExcel = exportLiquidacionExcel;
export default exportLiquidacionExcel;