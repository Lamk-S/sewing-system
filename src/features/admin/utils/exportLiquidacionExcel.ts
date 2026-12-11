import type { RankingOperario, RegistrosResult } from '../../../shared/hooks/useAdmin'

export interface RegistroExport {
  created_at?: string | null
  trabajador?: string
  prenda?: string
  operacion?: string
  color?: string
  talla?: string
  lote?: string | null
  cantidad: number
  precio_aplicado: number
}

export type ExportLiquidacionInput =
  | RegistroExport[]
  | { ranking: RankingOperario[] }
  | RegistrosResult
  | undefined

export async function exportLiquidacionExcel(
  input: ExportLiquidacionInput,
  esDetalle = false
): Promise<void> {
  if (!input) return

  const XLSX = await import('xlsx')
  const wb = XLSX.utils.book_new()

  if (!Array.isArray(input) && 'ranking' in input) {
    const rows = input.ranking.map((r, idx) => ({
      '#': idx + 1,
      Operario: r.nombre,
      Piezas: r.piezas,
      Horas: Number(r.horas.toFixed(2)),
      'Tarifa ($/h)': Number(r.sHora.toFixed(2)),
      'Importe ($)': Number(r.importe.toFixed(2)),
    }))
    const ws = XLSX.utils.json_to_sheet(rows)
    XLSX.utils.book_append_sheet(wb, ws, 'Liquidacion')
    XLSX.writeFile(wb, `liquidacion-taller-${new Date().toISOString().slice(0, 10)}.xlsx`)
    return
  }

  const rawRows: RegistroExport[] = Array.isArray(input)
    ? input
    : (input.rows ?? []).map((r) => ({
        created_at: r.created_at,
        trabajador: `${r.perfiles?.nombres ?? ''} ${r.perfiles?.apellidos ?? ''}`.trim(),
        prenda: r.operaciones?.prendas?.nombre ?? '',
        operacion: r.operaciones?.nombre ?? '',
        color: r.colores?.nombre ?? '',
        talla: r.talla,
        lote: r.lote ?? '',
        cantidad: r.cantidad,
        precio_aplicado: Number(r.precio_aplicado),
      }))

  const sheetRows = rawRows.map((r) => ({
    Fecha: r.created_at ? new Date(r.created_at).toLocaleString('es-PE') : '',
    Operario: r.trabajador ?? '',
    Prenda: r.prenda ?? '',
    Operacion: r.operacion ?? '',
    Color: r.color ?? '',
    Talla: r.talla ?? '',
    Lote: r.lote ?? '',
    Piezas: r.cantidad,
    Tarifa: r.precio_aplicado,
    Importe: Number((r.cantidad * r.precio_aplicado).toFixed(2)),
  }))

  const ws = XLSX.utils.json_to_sheet(sheetRows)
  XLSX.utils.book_append_sheet(wb, ws, esDetalle ? 'Registros' : 'Liquidacion')
  XLSX.writeFile(wb, `registros-produccion-${new Date().toISOString().slice(0, 10)}.xlsx`)
}
