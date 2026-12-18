import { obtenerTodosLosRegistros, type FiltrosRegistros, type ResumenOperario } from '../services/adminService';
import { construirLibroLiquidacion, nombreArchivoLiquidacion } from './libroLiquidacion';

export interface ResultadoExportacion { archivo: string; registros: number }

function filtroExtra(f: FiltrosRegistros): boolean {
  return f.prendaId !== undefined || f.colorId !== undefined || Boolean(f.buscar?.trim());
}

export async function exportarLiquidacion(
  filtros: FiltrosRegistros,
  resumen: ResumenOperario[],
  alProgresar?: (cargados: number, total: number) => void,
): Promise<ResultadoExportacion> {
  const registros = await obtenerTodosLosRegistros(filtros, { alProgresar });
  const delResumen = filtros.operarioId ? resumen.filter((r) => r.trabajadorId === filtros.operarioId) : resumen;
  const nota = filtroExtra(filtros) ? 'El resumen es del período completo; el detalle respeta la prenda, el color y la búsqueda elegidos.' : undefined;
  const bytes = await construirLibroLiquidacion({ rango: filtros.rango, resumen: delResumen, registros, nota });
  const { saveAs } = await import('file-saver');
  const archivo = nombreArchivoLiquidacion(filtros.rango);
  saveAs(new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), archivo);
  return { archivo, registros: registros.length };
}