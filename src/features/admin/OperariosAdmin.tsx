import { useState } from 'react'
import { useAdminOperarios, type Period, type RankingOperario } from '../../shared/hooks/useAdmin'

export default function OperariosAdmin() {
  const [period, setPeriod] = useState<Period>('7d')
  const { data, isLoading } = useAdminOperarios(period)

  if (isLoading) return <div className="p-8 text-[13px]">Cargando…</div>

  const mediana = data?.mediana ?? 0

  const periodButtons: { key: Period; label: string }[] = [
    { key: 'hoy', label: 'Hoy' },
    { key: '7d', label: '7 días' },
    { key: '30d', label: '30 días' },
  ]

  return (
    <div className="mx-auto max-w-7xl px-4 lg:px-8 py-6">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-[22px] font-semibold">Operarios</h1>
        <div className="flex rounded-lg border border-[#E2E8F0] bg-white p-1">
          {periodButtons.map((p) => (
            <button key={p.key} onClick={() => setPeriod(p.key)} className={`px-3 py-1.5 rounded-md text-[13px] ${period === p.key ? 'bg-[#1E3A5F] text-white' : 'text-[#475569]'}`}>
              {p.label}
            </button>
          ))}
          <button className="px-3 py-1.5 text-[13px] text-[#475569]">Elegir fechas…</button>
        </div>
      </div>

      <h2 className="text-[14px] font-semibold">
        Lo que gana cada operario por hora <span className="float-right text-[11px] font-normal text-[#5A6478]">{data?.rango}</span>
      </h2>
      <p className="text-[12px] text-[#475569] mt-1">
        Mediana del taller: <b>${mediana.toFixed(2)} por hora.</b> {data?.insight}
      </p>

      <div className="mt-4 bg-white border border-[#E2E8F0] rounded-xl p-5">
        <div className="space-y-2">
          {(data?.ranking ?? []).map((r: RankingOperario) => (
            <div key={r.id} className="grid grid-cols-[140px_1fr_60px] items-center gap-3">
              <span className="text-[13px] truncate">{r.nombre}</span>
              <div className="relative h-6 bg-[#F8FAFC] rounded">
                <div className="absolute left-[20%] top-0 bottom-0 w-px border-l border-dashed border-[#94A3B8]" title={`mediana ${mediana}`} />
                <div
                  className="absolute top-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-white border-2 border-[#1E3A5F] shadow"
                  style={{ left: `calc(${((r.sHora - 5) / 4) * 100}% - 8px)` }}
                />
              </div>
              <span className="text-[13px] font-mono font-semibold text-right">${r.sHora.toFixed(2)}</span>
            </div>
          ))}
        </div>
        <div className="mt-2 flex gap-6 text-[11px] font-mono text-[#5A6478]">
          <span>$5</span>
          <span className="ml-[20%]">$6</span>
          <span>$7</span>
          <span>$8</span>
          <span>$9</span>
        </div>
        <p className="mt-2 text-[11px] text-[#5A6478]">Línea discontinua: mediana del taller. Cada marca = $0.50.</p>
      </div>

      <div className="mt-6 bg-white border border-[#E2E8F0] rounded-xl">
        <div className="flex items-center justify-between px-5 py-3 border-b">
          <h3 className="text-[14px] font-semibold">Ranking del periodo</h3>
          <span className="text-[11px] text-[#5A6478]">Ordenado por importe, de mayor a menor</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-[13px]">
            <thead className="text-[11px] font-mono text-[#5A6478] uppercase tracking-wider border-b">
              <tr>
                <th className="text-left px-5 py-2">#</th>
                <th className="text-left">Operario</th>
                <th className="text-right">Piezas</th>
                <th className="text-right">Importe ↓</th>
                <th className="text-right">Horas</th>
                <th className="text-right">$/hora</th>
                <th className="text-right pr-5">Días cerrados</th>
              </tr>
            </thead>
            <tbody>
              {(data?.ranking ?? []).map((r: RankingOperario, i: number) => (
                <tr key={r.id} className="border-b last:border-0">
                  <td className="px-5 py-2.5 text-[#5A6478]">{i + 1}</td>
                  <td className="font-medium">{r.nombre}</td>
                  <td className="text-right tabular-nums">{r.piezas.toLocaleString()}</td>
                  <td className="text-right font-mono font-semibold">${r.importe.toFixed(2)}</td>
                  <td className="text-right tabular-nums">{r.horas.toFixed(1)}</td>
                  <td className="text-right font-semibold">${r.sHora.toFixed(2)}</td>
                  <td className="text-right pr-5 text-[#475569]">
                    {r.dias} de {data?.diasTotal}
                  </td>
                </tr>
              ))}
              <tr className="bg-[#F8FAFC] font-semibold border-t-2">
                <td></td>
                <td className="py-2.5">Taller</td>
                <td className="text-right">{data?.totales.piezas.toLocaleString()}</td>
                <td className="text-right">${data?.totales.importe.toFixed(2)}</td>
                <td className="text-right">{data?.totales.horas.toFixed(1)}</td>
                <td className="text-right">${data?.totales.sHora.toFixed(2)}</td>
                <td></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
