import { useAuth } from '../shared/auth/AuthProvider'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../shared/lib/db'
import { Clock, DollarSign, Calendar, TrendingUp, type LucideIcon } from 'lucide-react'
import { calcularPagoTotal, calcularEficiencia, obtenerInicioSemana } from '../features/production/utils/metrics'
import { getLocalDateString } from '../features/production/utils/date'

interface MetricCardProps { title: string; icon: LucideIcon; value: string | number; subtitle?: string; highlight?: boolean }
const MetricCard = ({ title, icon: Icon, value, subtitle, highlight = false }: MetricCardProps) => (
  <div className={`bg-white rounded-2xl shadow-sm border ${highlight ? 'border-primary/30 ring-1 ring-primary/10' : 'border-slate-200'} p-5 flex flex-col h-full`}>
    <div className="flex items-center gap-3 mb-4"><div className={`p-2 rounded-lg ${highlight ? 'bg-primary text-white' : 'bg-primary/10 text-primary'}`}><Icon size={20} aria-hidden="true" /></div><h3 className="font-semibold text-[14px] text-slate-800">{title}</h3></div>
    <div className="mt-auto"><p className={`text-3xl font-black font-mono tracking-tight ${highlight ? 'text-primary' : 'text-slate-900'}`}>{value}</p>{subtitle && <p className="text-[13px] text-slate-500 mt-1">{subtitle}</p>}</div>
  </div>
)

export default function Dashboard() {
  const { session } = useAuth()

  const datos = useLiveQuery(async () => {
    if (!session?.user?.id) return null
    const userId = session.user.id
    const ahora = new Date()
    const fechaHoy = getLocalDateString(ahora)
    const lunes = obtenerInicioSemana(ahora)
    const fechaInicioSemana = getLocalDateString(lunes)

    const [registros, turnos] = await Promise.all([
      db.registros_produccion.where('trabajador_id').equals(userId).toArray(),
      db.turnos.where('trabajador_id').equals(userId).toArray()
    ])

    const registrosHoy = registros.filter(r => r.fecha_trabajo === fechaHoy)
    const ganadoHoy = registrosHoy.reduce((acc, r) => acc + calcularPagoTotal(r.cantidad || 0, r.precio_aplicado || 0), 0)
    const piezasHoy = registrosHoy.reduce((acc, r) => acc + (r.cantidad || 0), 0)

    const registrosSemana = registros.filter(r => r.fecha_trabajo! >= fechaInicioSemana)
    const ganadoSemana = registrosSemana.reduce((acc, r) => acc + calcularPagoTotal(r.cantidad || 0, r.precio_aplicado || 0), 0)

    const turnosHoy = turnos.filter(t => t.fecha === fechaHoy && t.estado === 'cerrado')
    const horasHoy = turnosHoy.reduce((acc, t) => acc + (t.total_horas || 0), 0)
    const tarifaHoraria = calcularEficiencia(ganadoHoy, horasHoy)

    const dias = ['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado']
    const evolucion = dias.map((nombre, idx) => {
      const fecha = new Date(lunes)
      fecha.setDate(lunes.getDate() + idx)
      const fechaStr = getLocalDateString(fecha)
      const regsDia = registros.filter(r => r.fecha_trabajo === fechaStr)
      const ganancia = regsDia.reduce((acc, r) => acc + calcularPagoTotal(r.cantidad || 0, r.precio_aplicado || 0), 0)
      const piezas = regsDia.reduce((acc, r) => acc + (r.cantidad || 0), 0)
      const isToday = fechaStr === fechaHoy
      return { nombre: nombre.slice(0,3), nombreCompleto: nombre, fecha: fechaStr, ganancia, piezas, isToday }
    })

    const promedioDiario = evolucion.reduce((a,b)=>a+b.ganancia,0) / 6

    return { ganadoHoy, piezasHoy, ganadoSemana, horasHoy, tarifaHoraria, evolucion, promedioDiario, fechaHoy }
  }, [session?.user?.id])

  if (!datos) return <div className="flex justify-center py-20 text-slate-500"><p className="text-sm">Calculando métricas...</p></div>

  const maxGanancia = Math.max(...datos.evolucion.map(d=>d.ganancia), 1)

  return (
    <div className="container mx-auto max-w-6xl p-4 md:p-6">
      <div className="mb-6 border-b pb-5">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Mi Rendimiento</h1>
        <p className="text-slate-500 text-[13px] mt-1">Basado en precio histórico congelado (precio_aplicado). Cálculo offline-first.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard title="Ganancia Hoy" icon={DollarSign} value={`$${datos.ganadoHoy.toFixed(2)}`} subtitle={`${datos.piezasHoy} piezas hoy`} highlight />
        <MetricCard title="Tarifa Horaria" icon={Clock} value={`$${datos.tarifaHoraria.toFixed(2)} / hr`} subtitle={`${datos.horasHoy.toFixed(1)} hrs trabajadas`} />
        <MetricCard title="Ingreso Semanal" icon={TrendingUp} value={`$${datos.ganadoSemana.toFixed(2)}`} subtitle="Lunes a Sábado" />
        <MetricCard title="Horas Hoy" icon={Calendar} value={`${datos.horasHoy.toFixed(1)} hrs`} subtitle="Turnos cerrados" />
      </div>

      <div className="mt-8 bg-white rounded-2xl border shadow-sm p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row justify-between gap-3 mb-6">
          <div>
            <h3 className="font-semibold text-slate-900 flex items-center gap-2">
              Evolución Semanal <span className="text-[11px] font-normal text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full border">Lunes a Sábado</span>
            </h3>
            <p className="text-xs text-slate-500 mt-1">Desglose diario de ganancias y piezas • promedio diario ${datos.promedioDiario.toFixed(2)}</p>
          </div>
          <div className="flex items-center gap-2 text-[11px]">
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-primary inline-block" /> Ganancia</span>
            <span className="text-slate-400">• Día actual resaltado</span>
          </div>
        </div>

        <div className="grid grid-cols-6 gap-2 sm:gap-3 items-end">
          {datos.evolucion.map(d => {
            const heightPct = maxGanancia>0 ? Math.max(8, (d.ganancia / maxGanancia) * 100) : 8
            return (
              <div key={d.fecha} className="flex flex-col items-center gap-2">
                <div className="w-full flex flex-col items-center gap-1">
                  <span className="text-[11px] font-mono font-semibold text-slate-700">${d.ganancia.toFixed(0)}</span>
                  <div className="w-full bg-slate-100 rounded-full overflow-hidden flex items-end justify-center" style={{ height: '96px' }}>
                    <div
                      className={`w-full rounded-full transition-all ${d.isToday ? 'bg-primary' : 'bg-slate-300'} ${d.ganancia>0 ? 'hover:opacity-80' : 'opacity-40'}`}
                      style={{ height: `${heightPct}%`, minHeight: d.ganancia>0 ? '12px' : '6px' }}
                      role="progressbar"
                      aria-valuenow={d.ganancia}
                      aria-valuemin={0}
                      aria-valuemax={maxGanancia}
                      aria-label={`${d.nombreCompleto}: $${d.ganancia.toFixed(2)} y ${d.piezas} piezas`}
                      title={`${d.nombreCompleto} - $${d.ganancia.toFixed(2)} - ${d.piezas} pz`}
                    />
                  </div>
                </div>
                <div className={`text-center ${d.isToday ? 'bg-primary/10 text-primary px-2 py-1 rounded-full' : ''}`}>
                  <p className={`text-[11px] font-semibold uppercase tracking-wide ${d.isToday ? 'text-primary' : 'text-slate-600'}`}>{d.nombre}</p>
                  <p className="text-[10px] text-slate-500 font-mono">{d.piezas} pz</p>
                </div>
              </div>
            )
          })}
        </div>

        <div className="mt-6 grid grid-cols-3 gap-3 border-t pt-4">
          <div className="text-center">
            <p className="text-[11px] uppercase tracking-widest text-slate-500">Promedio diario</p>
            <p className="font-mono font-bold text-slate-900 mt-1">${datos.promedioDiario.toFixed(2)}</p>
          </div>
          <div className="text-center border-x">
            <p className="text-[11px] uppercase tracking-widest text-slate-500">Mejor día</p>
            <p className="font-mono font-bold text-slate-900 mt-1">
              {datos.evolucion.reduce((best, cur) => cur.ganancia > best.ganancia ? cur : best, datos.evolucion[0]).nombreCompleto.slice(0,3)}
            </p>
          </div>
          <div className="text-center">
            <p className="text-[11px] uppercase tracking-widest text-slate-500">Total semana</p>
            <p className="font-mono font-bold text-primary mt-1">${datos.ganadoSemana.toFixed(2)}</p>
          </div>
        </div>
      </div>
    </div>
  )
}
