import { useAdminRegistros, type RegistrosResult } from '../../shared/hooks/useAdmin'
import { useState } from 'react'

export default function HistorialGlobal() {
  const [q, setQ] = useState<string>('')
  const [desde, setDesde] = useState<string>('')
  const [hasta, setHasta] = useState<string>('')
  const [operario, setOperario] = useState<string>('Todos')
  const [prenda, setPrenda] = useState<string>('Todas')
  const [page, setPage] = useState<number>(1)

  const { data } = useAdminRegistros({ q, desde, hasta, operario, prenda, page })

  const exportar = async (tipo: 'excel' | 'pdf') => {
    if (tipo === 'excel') {
      const mod = await import('./utils/exportLiquidacionExcel')
      const payload: RegistrosResult | undefined = data ?? undefined
      await mod.exportLiquidacionExcel(payload, true)
    } else {
      window.print()
    }
  }

  const totalPages = Math.max(1, Math.ceil((data?.total ?? 0) / 10))

  return (
    <div className="mx-auto max-w-350 px-4 lg:px-8 py-6">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-[22px] font-semibold">Registros</h1>
        <div className="flex gap-2">
          <button onClick={() => exportar('excel')} className="h-9 px-4 rounded-lg bg-[#1E3A5F] text-white text-[13px] font-semibold">
            Liquidación Excel
          </button>
          <button onClick={() => exportar('pdf')} className="h-9 px-4 rounded-lg border bg-white text-[13px]">
            Reporte PDF
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 mb-3">
        <div className="relative">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Lote" className="h-9 w-60 pl-8 pr-3 rounded-lg border border-[#E2E8F0] text-[13px]" />
          <span className="absolute left-2.5 top-2.5 text-[#94A3B8]">⌕</span>
        </div>
        <input type="date" value={desde} onChange={(e) => setDesde(e.target.value)} className="h-9 px-3 rounded-lg border border-[#E2E8F0] text-[13px]" />
        <input type="date" value={hasta} onChange={(e) => setHasta(e.target.value)} className="h-9 px-3 rounded-lg border border-[#E2E8F0] text-[13px]" />
        <select value={operario} onChange={(e) => setOperario(e.target.value)} className="h-9 px-3 rounded-lg border border-[#E2E8F0] text-[13px]">
          <option>Todos</option>
          {(data?.operarios ?? []).map((o: string) => (
            <option key={o}>{o}</option>
          ))}
        </select>
        <select value={prenda} onChange={(e) => setPrenda(e.target.value)} className="h-9 px-3 rounded-lg border border-[#E2E8F0] text-[13px]">
          <option>Todas</option>
          {(data?.prendas ?? []).map((p: string) => (
            <option key={p}>{p}</option>
          ))}
        </select>
      </div>

      <p className="text-[12px] text-[#5A6478] mb-3">
        {data?.total ?? 0} registros · {data?.piezas ?? 0} piezas · ${data?.importe?.toFixed(2) ?? '0.00'} · lo que ves ya está en el servidor; los tickets guardados en el equipo de un operario aparecen cuando se envían.
      </p>

      <div className="bg-white rounded-xl border border-[#E2E8F0] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-[13px]">
            <thead className="text-[11px] font-mono text-[#5A6478] uppercase tracking-wider border-b bg-[#F8FAFC]">
              <tr>
                <th className="text-left px-4 py-2">Fecha ↓</th>
                <th className="text-left">Operario</th>
                <th>Prenda</th>
                <th>Operación</th>
                <th>Color</th>
                <th>Talla</th>
                <th>Lote</th>
                <th className="text-right">Piezas</th>
                <th className="text-right">Tarifa</th>
                <th className="text-right pr-4">Importe</th>
              </tr>
            </thead>
            <tbody>
              {(data?.rows ?? []).map((r) => (
                <tr key={r.id} className="border-b last:border-0 hover:bg-[#F8FAFC]/60">
                  <td className="px-4 py-2.5 font-mono text-[12px]">
                    {new Date(r.created_at ?? '').toLocaleDateString('es-PE', { day: '2-digit', month: 'short' })}{' '}
                    {new Date(r.created_at ?? '').toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' })}
                  </td>
                  <td className="font-medium">
                    {r.perfiles?.nombres} {r.perfiles?.apellidos}
                  </td>
                  <td className="text-[#475569]">{r.operaciones?.prendas?.nombre}</td>
                  <td>{r.operaciones?.nombre}</td>
                  <td>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-3 h-3 rounded-full border" style={{ background: r.colores?.codigo_hex ?? '#ccc' }} /> {r.colores?.nombre}
                    </span>
                  </td>
                  <td>{r.talla}</td>
                  <td className="font-mono">{r.lote}</td>
                  <td className="text-right font-mono">{r.cantidad}</td>
                  <td className="text-right font-mono">${Number(r.precio_aplicado).toFixed(2)}</td>
                  <td className="text-right pr-4 font-semibold font-mono">${(r.cantidad * Number(r.precio_aplicado)).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between px-4 py-3 border-t text-[12px]">
          <span className="text-[#5A6478]">
            Mostrando {(page - 1) * 10 + 1}–{Math.min(page * 10, data?.total ?? 0)} de {data?.total ?? 0}
          </span>
          <div className="flex items-center gap-2">
            <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="px-3 py-1 rounded-lg border bg-white disabled:opacity-50">
              Anterior
            </button>
            <span>
              {page} / {totalPages}
            </span>
            <button disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)} className="px-3 py-1 rounded-lg border bg-white disabled:opacity-50">
              Siguiente
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
