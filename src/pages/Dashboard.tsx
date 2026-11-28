import { useAuth } from '../shared/auth/AuthProvider'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../shared/lib/db'
import { Clock, DollarSign, Calendar, TrendingUp, type LucideIcon } from 'lucide-react'
import { calcularPagoTotal, calcularEficiencia, obtenerInicioSemana } from '../features/production/utils/metrics'

interface MetricCardProps { title: string; icon: LucideIcon; value: string | number; subtitle?: string; highlight?: boolean }
const MetricCard = ({ title, icon: Icon, value, subtitle, highlight = false }: MetricCardProps) => (
  <div className={`bg-white rounded-xl shadow-sm border ${highlight ? 'border-primary/30 ring-1 ring-primary/10' : 'border-slate-200'} p-5 flex flex-col h-full`}>
    <div className="flex items-center gap-3 mb-4"><div className={`p-2 rounded-lg ${highlight ? 'bg-primary text-white' : 'bg-primary/10 text-primary'}`}><Icon size={20} /></div><h3 className="font-bold text-slate-800">{title}</h3></div>
    <div className="mt-auto"><p className={`text-3xl font-black ${highlight ? 'text-primary' : 'text-slate-900'}`}>{value}</p>{subtitle && <p className="text-sm text-slate-500 mt-1">{subtitle}</p>}</div>
  </div>
)
const getLocalDateString = (date: Date) => date.toLocaleDateString('en-CA', { timeZone: 'America/Lima', year: 'numeric', month: '2-digit', day: '2-digit' })

export default function Dashboard() {
  const { session } = useAuth()
  const metricas = useLiveQuery(async () => {
    if (!session?.user?.id) return null
    const userId = session.user.id; const ahora = new Date(); const fechaHoy = getLocalDateString(ahora)
    const lunes = obtenerInicioSemana(ahora); const fechaInicioSemana = getLocalDateString(lunes)
    const [registros, turnos] = await Promise.all([db.registros_produccion.where('trabajador_id').equals(userId).toArray(), db.turnos.where('trabajador_id').equals(userId).toArray()])
    const registrosHoy = registros.filter(r => r.fecha_trabajo === fechaHoy)
    const ganadoHoy = registrosHoy.reduce((acc, r) => acc + calcularPagoTotal(r.cantidad || 0, r.precio_aplicado || 0), 0)
    const piezasHoy = registrosHoy.reduce((acc, r) => acc + (r.cantidad || 0), 0)
    const registrosSemana = registros.filter(r => r.fecha_trabajo! >= fechaInicioSemana)
    const ganadoSemana = registrosSemana.reduce((acc, r) => acc + calcularPagoTotal(r.cantidad || 0, r.precio_aplicado || 0), 0)
    const turnosHoy = turnos.filter(t => t.fecha === fechaHoy && t.estado === 'cerrado')
    const horasHoy = turnosHoy.reduce((acc, t) => acc + (t.total_horas || 0), 0)
    const tarifaHoraria = calcularEficiencia(ganadoHoy, horasHoy)
    return { ganadoHoy, piezasHoy, ganadoSemana, horasHoy, tarifaHoraria }
  }, [session?.user?.id])

  if (!metricas) return <div className="flex justify-center py-20 text-slate-500"><p className="text-sm">Calculando metricas...</p></div>
  return (
    <div className="container mx-auto max-w-6xl p-4 md:p-6">
      <div className="mb-6 border-b pb-5"><h1 className="text-2xl font-bold">Mi Rendimiento</h1><p className="text-slate-500 text-sm mt-1">Basado en precio historico congelado (precio_aplicado).</p></div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard title="Ganancia Hoy" icon={DollarSign} value={`$${metricas.ganadoHoy.toFixed(2)}`} subtitle={`${metricas.piezasHoy} piezas`} highlight />
        <MetricCard title="Tarifa Horaria" icon={Clock} value={`$${metricas.tarifaHoraria.toFixed(2)} / hr`} subtitle={`${metricas.horasHoy.toFixed(1)} hrs`} />
        <MetricCard title="Ingreso Semanal" icon={TrendingUp} value={`$${metricas.ganadoSemana.toFixed(2)}`} subtitle="Desde Lunes" />
        <MetricCard title="Horas Hoy" icon={Calendar} value={`${metricas.horasHoy.toFixed(1)} hrs`} subtitle="Turnos cerrados" />
      </div>
    </div>
  )
}
