export interface ResumenLiquidacionRow {
  id: string
  nombres: string
  apellidos: string
  total_piezas: number
  total_horas: number
  total_ganado: number
  eficiencia: number
}
export interface DetalleProduccionRow {
  fecha_trabajo: string | null
  created_at: string | null
  trabajador: string
  codigo_prenda: string
  nombre_prenda: string
  operacion: string
  color: string
  talla: string | null
  lote: string | null
  cantidad: number
  precio_aplicado: number
  subtotal: number
}
export interface ExportLiquidacionParams {
  fromDate?: string
  toDate?: string
  resumen: ResumenLiquidacionRow[]
  detalle: DetalleProduccionRow[]
  fileName?: string
}
export const exportLiquidacionExcel = async (params: ExportLiquidacionParams) => {
  const { fromDate, toDate, resumen, detalle, fileName } = params
  const ExcelJS = (await import('exceljs')).default
  const { saveAs } = await import('file-saver')
  const workbook = new ExcelJS.Workbook()
  workbook.creator = 'LamkSew'
  workbook.created = new Date()

  const wsResumen = workbook.addWorksheet('Resumen Liquidacion', { properties: { tabColor: { argb: 'FF1E3A5F' } } })
  wsResumen.columns = [
    { header: 'Operario', key: 'operario', width: 28 },
    { header: 'Total Piezas', key: 'piezas', width: 14 },
    { header: 'Horas Trabajadas', key: 'horas', width: 16 },
    { header: 'Tarifa Horaria $/hr', key: 'tarifa', width: 18 },
    { header: 'Total a Pagar $', key: 'total', width: 18 },
  ]
  const titleRow = wsResumen.addRow(['LamkSew - Sistema de Gestion de Produccion'])
  titleRow.font = { bold: true, size: 14, color: { argb: 'FF1E3A5F' } }
  titleRow.height = 20
  const subtitleRow = wsResumen.addRow(['Resumen de Liquidacion - Destajo (tarifa historica congelada)'])
  subtitleRow.font = { bold: true, size: 11, color: { argb: 'FF0F172A' } }
  wsResumen.addRow([`Rango consultado: ${fromDate || 'Inicio'} al ${toDate || 'Hoy'}`])
  const fechaGen = new Date().toLocaleString('es-PE', { timeZone: 'America/Lima', dateStyle: 'short', timeStyle: 'medium' })
  wsResumen.addRow([`Generado: ${fechaGen} (America/Lima)`])
  wsResumen.addRow([])
  const headerRow = wsResumen.addRow(['Operario', 'Total Piezas', 'Horas Trabajadas', 'Tarifa Horaria $/hr', 'Total a Pagar $'])
  headerRow.eachCell(cell => {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A5F' } }
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 }
    cell.alignment = { horizontal: 'center', vertical: 'middle' }
    cell.border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } }
  })
  headerRow.height = 22

  let totalPiezas = 0
  let totalHoras = 0
  let totalPagar = 0
  resumen.forEach(r => {
    const row = wsResumen.addRow({ operario: `${r.nombres} ${r.apellidos}`.trim(), piezas: r.total_piezas, horas: r.total_horas, tarifa: r.eficiencia, total: r.total_ganado })
    totalPiezas += r.total_piezas
    totalHoras += r.total_horas
    totalPagar += r.total_ganado
    row.eachCell((cell, colNumber) => {
      cell.border = { top: { style: 'thin', color: { argb: 'FFE2E8F0' } }, left: { style: 'thin', color: { argb: 'FFE2E8F0' } }, bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } }, right: { style: 'thin', color: { argb: 'FFE2E8F0' } } }
      if (colNumber > 1) cell.alignment = { horizontal: 'right' }
      if (colNumber === 2) cell.numFmt = '#,##0'
      if (colNumber === 3) cell.numFmt = '#,##0.00'
      if (colNumber === 4) cell.numFmt = '"$"#,##0.00'
      if (colNumber === 5) cell.numFmt = '"$"#,##0.00'
    })
  })

  const totalRow = wsResumen.addRow({ operario: 'TOTALES', piezas: totalPiezas, horas: totalHoras, tarifa: totalHoras > 0 ? totalPagar / totalHoras : 0, total: totalPagar })
  totalRow.eachCell((_cell, colNumber) => {
    const c = _cell
    c.font = { bold: true }
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } }
    c.border = { top: { style: 'medium' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } }
    if (colNumber === 4 || colNumber === 5) {
      c.numFmt = '"$"#,##0.00'
    } else if (colNumber === 3) {
      c.numFmt = '#,##0.00'
    } else {
      c.numFmt = '#,##0'
    }
  })
  totalRow.getCell(1).font = { bold: true, color: { argb: 'FF1E3A5F' } }

  const wsDetalle = workbook.addWorksheet('Detalle Produccion', { properties: { tabColor: { argb: 'FF047857' } } })
  wsDetalle.columns = [
    { header: 'Fecha', key: 'fecha', width: 12 },
    { header: 'Hora', key: 'hora', width: 10 },
    { header: 'Operario', key: 'operario', width: 22 },
    { header: 'Codigo Prenda', key: 'codigo', width: 14 },
    { header: 'Prenda', key: 'prenda', width: 24 },
    { header: 'Operacion', key: 'operacion', width: 22 },
    { header: 'Color', key: 'color', width: 14 },
    { header: 'Talla', key: 'talla', width: 8 },
    { header: 'Lote', key: 'lote', width: 12 },
    { header: 'Cantidad', key: 'cantidad', width: 10 },
    { header: 'Precio Unit. Aplicado', key: 'precio', width: 16 },
    { header: 'Subtotal $', key: 'subtotal', width: 14 },
  ]
  const detalleHeader = wsDetalle.addRow(['Fecha','Hora','Operario','Codigo Prenda','Prenda','Operacion','Color','Talla','Lote','Cantidad','Precio Unit. Aplicado','Subtotal $'])
  detalleHeader.eachCell(cell => {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A5F' } }
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 }
    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true }
    cell.border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } }
  })
  detalleHeader.height = 28
  wsDetalle.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: 12 } }

  detalle.forEach(d => {
    let horaStr = '-'
    if (d.created_at) {
      try { horaStr = new Date(d.created_at).toLocaleTimeString('es-PE', { timeZone: 'America/Lima', hour: '2-digit', minute: '2-digit' }) } catch { horaStr = d.created_at }
    }
    const row = wsDetalle.addRow([d.fecha_trabajo||'-', horaStr, d.trabajador, d.codigo_prenda, d.nombre_prenda, d.operacion, d.color, d.talla||'Unica', d.lote||'-', d.cantidad, d.precio_aplicado, d.subtotal])
    row.eachCell((cell, colNumber) => {
      cell.border = { top: { style: 'thin', color: { argb: 'FFE2E8F0' } }, left: { style: 'thin', color: { argb: 'FFE2E8F0' } }, bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } }, right: { style: 'thin', color: { argb: 'FFE2E8F0' } } }
      if (colNumber >= 10) cell.alignment = { horizontal: 'right' }
      if (colNumber === 10) cell.numFmt = '#,##0'
      if (colNumber === 11) cell.numFmt = '"$"#,##0.00'
      if (colNumber === 12) cell.numFmt = '"$"#,##0.00'
    })
  })
  const totalPiezasDetalle = detalle.reduce((acc, cur) => acc + cur.cantidad, 0)
  const totalImporteDetalle = detalle.reduce((acc, cur) => acc + cur.subtotal, 0)
  const totalDetalleRow = wsDetalle.addRow(['','','','','','','','','TOTALES:', totalPiezasDetalle, '', totalImporteDetalle])
  totalDetalleRow.eachCell((cell, colNumber) => {
    cell.font = { bold: true }
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } }
    cell.border = { top: { style: 'medium' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } }
    if (colNumber === 10) cell.numFmt = '#,##0'
    if (colNumber === 12) cell.numFmt = '"$"#,##0.00'
  })

  wsResumen.views = [{ state: 'frozen', ySplit: 6, xSplit: 1 }]
  wsDetalle.views = [{ state: 'frozen', ySplit: 1, xSplit: 0 }]

  const buffer = await workbook.xlsx.writeBuffer()
  const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
  const finalName = fileName || `Liquidacion_LamkSew_${new Date().toISOString().slice(0, 10)}.xlsx`
  saveAs(blob, finalName)
}
