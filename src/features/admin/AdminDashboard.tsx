import { useMemo, useState } from 'react'
import { useAdminTaller, type Period } from '../../shared/hooks/useAdmin'
import { Link } from 'react-router-dom'
import type { RankingOperario, TallerEnTurno, TallerAnomalo } from '../../shared/hooks/useAdmin'

export default function AdminDashboard() {
  const [period, setPeriod] = useState<Period>('7d')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')

  const { data, isLoading, refetch } = useAdminTaller(period, from, to)

  const totalOperarios = data?.ranking.length ?? 0
  const totalPiezas = useMemo(() => data?.ranking.reduce((acc, cur) => acc + cur.piezas, 0) ?? 0, [data])
  const totalImporte = useMemo(() => data?.ranking.reduce((acc, cur) => acc + cur.importe, 0) ?? 0, [data])

  const exportLiquidacion = async () => {
    const mod = await import('./utils/exportLiquidacionExcel')
    mod.exportLiquidacionExcel({ ranking: data?.ranking ?? [] })
  }

  const periodButtons: { key: Period; label: string }[] = [
    { key: 'hoy', label: 'Hoy' },
    { key: '7d', label: '7 días' },
    { key: '30d', label: '30 días' },
  ]

  return (
    <div className="mx-auto max-w-7xl px-4 lg:px-8 py-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <h1 className="text-[22px] font-semibold tracking-tight">Taller</h1>
        <div className="flex items-center gap-2">
          <div className="flex rounded-lg border border-[#E2E8F0] bg-white p-1">
            {periodButtons.map((o) => (
              <button
                key={o.key}
                onClick={() => setPeriod(o.key)}
                className={`px-3 py-1.5 rounded-md text-[13px] font-medium ${period === o.key ? 'bg-[#1E3A5F] text-white' : 'text-[#475569] hover:text-[#0F172A]'}`}
              >
                {o.label}
              </button>
            ))}
            <button
              onClick={() => setPeriod('custom')}
              className={`px-3 py-1.5 rounded-md text-[13px] font-medium ${period === 'custom' ? 'bg-[#1E3A5F] text-white' : 'text-[#475569]'}`}
            >
              Elegir fechas…
            </button>
          </div>
          <button onClick={exportLiquidacion} className="h-9 px-4 rounded-lg bg-[#1E3A5F] text-white text-[13px] font-semibold">
            ↓ Exportar liquidación
          </button>
        </div>
      </div>

      {period === 'custom' && (
        <div className="flex gap-2 mb-4">
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="h-9 px-3 rounded-lg border border-[#E2E8F0] text-[13px]" />
          <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="h-9 px-3 rounded-lg border border-[#E2E8F0] text-[13px]" />
        </div>
      )}

      <div className="flex items-center gap-2 text-[12px] text-[#5A6478] mb-3">
        <span>{data?.rangoLabel ?? '—'} · actualizado hace 2 min</span>
        <button onClick={() => refetch()} className="px-2 py-1 rounded border border-[#E2E8F0] bg-white text-[12px]">
          Actualizar
        </button>
      </div>

      <h2 className="text-[18px] md:text-[20px] font-semibold leading-tight max-w-3xl">
        {totalOperarios} operarios con producción, {totalPiezas.toLocaleString()} piezas confeccionadas y{' '}
        <span className="bg-[#E1E9F3] px-1 rounded">${totalImporte.toFixed(2)}</span> por pagar.
      </h2>
      <p className="text-[12px] text-[#5A6478] mt-1">Importes con la tarifa registrada en cada ticket. Los tickets que aún están en el equipo de un operario no se cuentan.</p>

      <div className="mt-6 grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-6">
        <div className="bg-white rounded-xl border border-[#E2E8F0]">
          <div className="flex items-center justify-between px-5 py-3 border-b border-[#E2E8F0]">
            <h3 className="text-[14px] font-semibold">Producción por operario</h3>
            <Link to="/admin/operarios" className="text-[12px] font-medium text-[#1E3A5F] hover:underline">
              Ver ranking y eficiencia →
            </Link>
          </div>
          <div className="px-5 py-3">
            <div className="grid grid-cols-[24px_1fr_100px_60px_60px] text-[11px] font-mono text-[#5A6478] uppercase tracking-wider border-b border-[#E2E8F0] pb-2">
              <span>#</span>
              <span>Operario</span>
              <span className="text-right">Importe</span>
              <span className="text-right">Piezas</span>
              <span className="text-right">$/hora</span>
            </div>
            {isLoading ? (
              <p className="py-8 text-center text-[13px] text-[#5A6478]">Cargando…</p>
            ) : (
              data?.ranking.map((r: RankingOperario, i: number) => (
                <div key={r.id} className="grid grid-cols-[24px_1fr_100px_60px_60px] items-center py-2.5 border-b border-dashed border-[#E2E8F0] last:border-0">
                  <span className="text-[13px] text-[#5A6478]">{i + 1}</span>
                  <span className="text-[13px] font-medium">{r.nombre}</span>
                  <div className="flex items-center gap-2 justify-end">
                    <div className="hidden md:block w-30 h-2.5 rounded-full bg-[#F1F5F9] overflow-hidden">
                      <div className="h-full bg-[#1E3A5F]" style={{ width: `${Math.min(100, (r.importe / 500) * 100)}%` }} />
                    </div>
                    <span className="text-[13px] font-mono font-semibold tabular-nums">${r.importe.toFixed(2)}</span>
                  </div>
                  <span className="text-right text-[13px] tabular-nums">{r.piezas.toLocaleString()}</span>
                  <span className="text-right text-[13px] font-semibold">${r.sHora.toFixed(2)}</span>
                </div>
              ))
            )}
            <p className="mt-3 text-[11px] text-[#5A6478]">Cada marca de la cinta equivale a $50. $/hora = lo ganado en el día ÷ horas de turnos cerrados.</p>
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-[#E2E8F0] p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-[14px] font-semibold">En turno ahora</h3>
              <span className="text-[12px] text-[#5A6478]">{data?.enTurno.length ?? 0} de {totalOperarios}</span>
            </div>
            <div className="space-y-3">
              {(data?.enTurno ?? []).length ? (
                (data?.enTurno ?? []).map((t: TallerEnTurno) => (
                  <div key={t.trabajador_id} className="flex items-center justify-between">
                    <div>
                      <p className="text-[13px] font-semibold">{t.nombre}</p>
                      <p className="text-[11px] text-[#5A6478]">desde {t.hora}</p>
                    </div>
                    <span className="text-[12px] font-mono">{t.duracion}</span>
                  </div>
                ))
              ) : (
                <p className="text-[12px] text-[#5A6478]">Nadie en turno</p>
              )}
            </div>
            <Link to="/admin/turnos" className="mt-4 inline-block text-[12px] font-medium text-[#1E3A5F] hover:underline">
              Abrir monitor de turnos →
            </Link>
          </div>

          <div className="bg-white rounded-xl border border-[#E2E8F0] p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-[14px] font-semibold">Para revisar</h3>
              <span className="text-[12px] text-[#5A6478]">{data?.anomalos.length ?? 0}</span>
            </div>
            <div className="space-y-2">
              {(data?.anomalos ?? []).length ? (
                (data?.anomalos ?? []).map((a: TallerAnomalo) => (
                  <div key={a.id} className="text-[12px]">
                    <p className="font-medium text-[#B45309]">⚠ {a.tipo}</p>
                    <p className="text-[#475569]">{a.nombre} · {a.detalle}</p>
                  </div>
                ))
              ) : (
                <p className="text-[12px] text-[#5A6478]">Sin anomalías</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
