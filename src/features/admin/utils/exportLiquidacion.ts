import type { RangoFechas } from '../../../shared/lib/format';
import { obtenerTodosLosRegistros, type ResumenOperario } from '../services/adminService';
import { construirLibroLiquidacion, nombreArchivoLiquidacion } from './libroLiquidacion';

export interface ResultadoExportacion { archivo: string; registros: number }

export async function exportarLiquidacion(
  rango: RangoFechas,
  resumen: ResumenOperario[],
  alProgresar?: (cargados: number, total: number) => void,
): Promise<ResultadoExportacion> {
  const registros = await obtenerTodosLosRegistros({ rango }, { alProgresar });
  const bytes = await construirLibroLiquidacion({ rango, resumen, registros });
  const { saveAs } = await import('file-saver');
  const archivo = nombreArchivoLiquidacion(rango);
  saveAs(new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), archivo);
  return { archivo, registros: registros.length };
}