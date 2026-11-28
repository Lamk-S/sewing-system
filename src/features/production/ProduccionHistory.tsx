import { useAuth } from '../../shared/auth/AuthProvider'
import { Calendar, CheckCircle2, Clock } from 'lucide-react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../shared/lib/db'
import { calcularPagoTotal } from './utils/metrics'
import type { Database } from '../../types/supabase'

type Operacion = Database['public']['Tables']['operaciones']['Row']
type Color = Database['public']['Tables']['colores']['Row']
type Registro = Database['public']['Tables']['registros_produccion']['Row'] & { sync_status?: 'pending' | 'synced' }
type RegistroConRelaciones = Registro & { operacion?: Operacion; color?: Color }

export default function ProduccionHistory() {
  const { session } = useAuth()
  const historialCompleto = useLiveQuery(async () => {
    if (!session) return null
    const registrosLocales = (await db.registros_produccion.where('trabajador_id').equals(session.user.id).reverse().sortBy('created_at')) as Registro[]
    if (registrosLocales.length === 0) return [] as RegistroConRelaciones[]
    const [operaciones, colores] = await Promise.all([db.operaciones.toArray() as Promise<Operacion[]>, db.colores.toArray() as Promise<Color[]>])
    const operacionesMap = new Map<number, Operacion>()
    operaciones.forEach(o => { if (o.id != null) operacionesMap.set(o.id, o) })
    const coloresMap = new Map<number, Color>()
    colores.forEach(c => { if (c.id != null) coloresMap.set(c.id, c) })
    return registrosLocales.map(reg => ({ ...reg, operacion: reg.operacion_id != null ? operacionesMap.get(reg.operacion_id) : undefined, color: reg.color_id != null ? coloresMap.get(reg.color_id) : undefined })) as RegistroConRelaciones[]
  }, [session])

  if (!session) return null
  if (historialCompleto === undefined) return <div className="flex flex-col justify-center items-center py-20 text-slate-500"><Clock className="animate-spin mb-3" size={32} /><span className="text-sm">Cargando...</span></div>
  const historial = historialCompleto ?? []
  const totalGanado = historial.reduce((sum, item) => sum + calcularPagoTotal(item.cantidad ?? 0, item.precio_aplicado ?? item.operacion?.precio_fijo ?? 0), 0)
  return (
    <div className="max-w-3xl mx-auto p-4 md:p-6 mt-4">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 pb-4 border-b gap-4"><div><h2 className="text-2xl font-bold">Mi Historial</h2><p className="text-slate-600 text-sm">Precio historico congelado.</p></div><div className="bg-slate-50 border px-5 py-3 rounded-lg flex items-center gap-3"><span className="text-sm">Total</span><span className="font-bold text-xl">${totalGanado.toFixed(2)}</span></div></div>
      <div className="bg-white rounded-xl border overflow-hidden">{historial.length === 0 ? <div className="p-16 text-center text-slate-500"><Calendar size={48} className="mx-auto mb-4 text-slate-300" /><p>Sin registros</p></div> : <div className="divide-y">{historial.map(item => { const totalItem = calcularPagoTotal(item.cantidad ?? 0, item.precio_aplicado ?? item.operacion?.precio_fijo ?? 0); const isPending = item.sync_status === 'pending'; return <div key={item.id} className="p-5 flex justify-between gap-4"><div><h3 className="font-bold">{item.operacion?.nombre ?? 'Eliminada'}</h3><div className="flex flex-wrap gap-2 mt-2 text-xs"><span className="bg-slate-100 px-2 py-1 rounded border">{item.color?.nombre ?? '-'}</span><span className="bg-slate-100 px-2 py-1 rounded border">{item.talla || 'Unica'}</span><span className="font-bold">{item.cantidad} pz</span></div></div><div className="text-right"><p className="font-bold text-lg">${totalItem.toFixed(2)}</p><div className="flex items-center gap-2 mt-1">{isPending ? <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-1 rounded border">Offline</span> : <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-1 rounded border flex items-center gap-1"><CheckCircle2 size={12} />Nube</span>}</div></div></div> })}</div>}</div>
    </div>
  )
}
