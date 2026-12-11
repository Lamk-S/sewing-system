import { useAdminTurnos, type GanttRow, type TurnoListaRow } from '../../shared/hooks/useAdmin'
import { useState } from 'react'

export default function TurnosAdmin() {
  const [fecha, setFecha] = useState<string>(new Date().toISOString().slice(0, 10))
  const [filtroAnomalo, setFiltroAnomalo] = useState<boolean>(false)
  const { data } = useAdminTurnos(fecha, filtroAnomalo)

  const changeFecha = (delta: number) => {
    const d = new Date(fecha)
    d.setDate(d.getDate() + delta)
    setFecha(d.toISOString().slice(0, 10))
  }

  return (
    <div className="mx-auto max-w-7xl px-4 lg:px-8 py-6">
      <div className="flex items-center justify-between">
        <h1 className="text-[22px] font-semibold">Turnos</h1>
        <div className="flex items-center gap-2">
          <button onClick={() => changeFecha(-1)} className="w-8 h-8 rounded-lg border bg-white">
            ‹
          </button>
          <span className="px-3 py-1.5 rounded-lg border bg-white text-[13px]">
            {new Date(fecha).toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric', month: 'long' })}
          </span>
          <button onClick={() => changeFecha(1)} className="w-8 h-8 rounded-lg border bg-white">
            ›
          </button>
        </div>
      </div>
      <p className="text-[12px] text-[#5A6478] mt-1">
        {data?.enTurnoCount ?? 0} de {data?.totalOperarios ?? 0} operarios en turno · actualizado hace 1 min
      </p>

      <div className="mt-4 bg-white rounded-xl border border-[#E2E8F0] p-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-[14px] font-semibold">Hoy, hora por hora</h3>
          <div className="flex items-center gap-3 text-[11px]">
            <span className="flex items-center gap-1">
              <span className="w-3 h-2 bg-[#1E3A5F]" /> Turno abierto
            </span>
            <span className="flex items-center gap-1">
              <span className="w-3 h-2 bg-[#0F2238]" /> Turno cerrado
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <div className="min-w-160">
            <div className="grid grid-cols-[140px_repeat(8,1fr)] text-[11px] font-mono text-[#5A6478] mb-2">
              <span></span>
              <span>06</span>
              <span>08</span>
              <span>10</span>
              <span>12</span>
              <span>14</span>
              <span>16</span>
              <span>18</span>
              <span>20</span>
            </div>
            {(data?.gantt ?? []).map((row: GanttRow) => (
              <div key={row.id} className="grid grid-cols-[140px_1fr] items-center py-2 border-t border-dashed">
                <div>
                  <p className="text-[13px] font-medium">{row.nombre}</p>
                  <p className="text-[11px] text-[#5A6478]">{row.label}</p>
                </div>
                <div className="relative h-6 bg-[#F8FAFC] rounded">
                  {row.bar ? (
                    <div className="absolute top-1 bottom-1 rounded bg-[#1E3A5F]" style={{ left: `${row.bar.left}%`, width: `${row.bar.width}%` }} />
                  ) : (
                    <span className="text-[11px] text-[#94A3B8] px-2">Sin turno todavía</span>
                  )}
                  <div className="absolute top-0 bottom-0 w-px bg-[#B91C1C]" style={{ left: '75%' }} />
                </div>
              </div>
            ))}
          </div>
        </div>
        <p className="mt-2 text-[11px] text-[#5A6478]">
          | Ahora, {new Date().toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' })} . Cada marca = 1 hora.
        </p>
      </div>

      <div className="mt-6 bg-white rounded-xl border border-[#E2E8F0]">
        <div className="flex items-center justify-between px-5 py-3 border-b">
          <h3 className="text-[14px] font-semibold">Turnos recientes</h3>
          <button
            onClick={() => setFiltroAnomalo((v) => !v)}
            className={`px-3 py-1 rounded-full border text-[12px] ${filtroAnomalo ? 'bg-[#FEF3C7] border-[#E3B23C]' : 'bg-white border-[#E2E8F0]'}`}
          >
            Solo los que hay que revisar · {data?.anomalosCount ?? 0}
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-[13px]">
            <thead className="text-[11px] font-mono text-[#5A6478] uppercase tracking-wider border-b">
              <tr>
                <th className="text-left px-5 py-2">Operario</th>
                <th>Fecha</th>
                <th>Entrada</th>
                <th>Salida</th>
                <th>Duración</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {(data?.lista ?? []).map((t: TurnoListaRow) => (
                <tr key={t.id} className="border-b last:border-0">
                  <td className="px-5 py-2.5 font-medium">{t.nombre}</td>
                  <td className="text-center text-[#475569]">{t.fechaLabel}</td>
                  <td className="text-center font-mono">{t.entrada}</td>
                  <td className="text-center font-mono">{t.salida}</td>
                  <td className="text-center font-mono">{t.duracion}</td>
                  <td className="text-center">
                    <span
                      className={`px-2 py-1 rounded-full text-[11px] border ${t.es_anomalo ? 'bg-[#FEE2E2] border-[#FCA5A5] text-[#B91C1C]' : t.estado === 'abierto' ? 'bg-[#F0F4F9] border-[#CBD5E1]' : 'bg-[#F1F5F9]'}`}
                    >
                      {t.estadoLabel}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
