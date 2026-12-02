import { useState, useMemo } from 'react'
import { useAuth } from '../../shared/auth/AuthProvider'
import { Calendar, CheckCircle2, Clock } from 'lucide-react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../shared/lib/db'
import { calcularPagoTotal, obtenerInicioSemana } from './utils/metrics'
import { getLocalDateString } from './utils/date'
import type { Database } from '../../types/supabase'

type Operacion = Database['public']['Tables']['operaciones']['Row']
type Color = Database['public']['Tables']['colores']['Row']
type Prenda = Database['public']['Tables']['prendas']['Row']
type Registro = Database['public']['Tables']['registros_produccion']['Row'] & { sync_status?: 'pending' | 'synced' }
type RegistroConRelaciones = Registro & { operacion?: Operacion; color?: Color; prenda?: Prenda }

type FilterType = 'hoy' | 'semana' | 'todos' | 'offline'

export default function ProduccionHistory() {
  const { session } = useAuth()
  const [filter, setFilter] = useState<FilterType>('todos')

  const historialCompleto = useLiveQuery(async () => {
    if (!session) return null
    const registrosLocales = (await db.registros_produccion.where('trabajador_id').equals(session.user.id).reverse().sortBy('created_at')) as Registro[]
    if (registrosLocales.length === 0) return [] as RegistroConRelaciones[]
    const [operaciones, colores, prendas] = await Promise.all([
      db.operaciones.toArray() as Promise<Operacion[]>,
      db.colores.toArray() as Promise<Color[]>,
      db.prendas.toArray() as Promise<Prenda[]>,
    ])
    const operacionesMap = new Map<number, Operacion>(); operaciones.forEach(o => { if (o.id != null) operacionesMap.set(o.id, o) })
    const coloresMap = new Map<number, Color>(); colores.forEach(c => { if (c.id != null) coloresMap.set(c.id, c) })
    const prendasMap = new Map<number, Prenda>(); prendas.forEach(p => { if (p.id != null) prendasMap.set(p.id, p) })
    return registrosLocales.map(reg => {
      const operacion = reg.operacion_id != null ? operacionesMap.get(reg.operacion_id) : undefined
      const prenda = operacion?.prenda_id != null ? prendasMap.get(operacion.prenda_id) : undefined
      return { ...reg, operacion, color: reg.color_id != null ? coloresMap.get(reg.color_id) : undefined, prenda }
    }) as RegistroConRelaciones[]
  }, [session])

  const filtered = useMemo(() => {
    if (!historialCompleto) return null
    if (filter === 'todos') return historialCompleto
    if (filter === 'offline') return historialCompleto.filter(r => r.sync_status === 'pending')
    const hoy = getLocalDateString(new Date())
    if (filter === 'hoy') return historialCompleto.filter(r => r.fecha_trabajo === hoy)
    if (filter === 'semana') {
      const inicio = getLocalDateString(obtenerInicioSemana(new Date()))
      return historialCompleto.filter(r => r.fecha_trabajo && r.fecha_trabajo >= inicio)
    }
    return historialCompleto
  }, [historialCompleto, filter])

  if (!session) return null
  if (historialCompleto === undefined || filtered === undefined) {
    return <div className="flex flex-col justify-center items-center py-20 text-slate-500"><Clock className="animate-spin mb-3" size={32} aria-hidden="true" /><span className="text-sm">Cargando historial...</span></div>
  }

  const historial = filtered ?? []
  const totalGanado = (filtered ?? []).reduce((sum, item) => sum + calcularPagoTotal(item.cantidad ?? 0, item.precio_aplicado ?? item.operacion?.precio_fijo ?? 0), 0)
  const totalPiezas = (filtered ?? []).reduce((sum, item) => sum + (item.cantidad ?? 0), 0)
  const pendingCount = (historialCompleto ?? []).filter(r => r.sync_status === 'pending').length

  const formatHora = (iso?: string | null) => {
    if (!iso) return '-'
    try { return new Date(iso).toLocaleTimeString('es-PE', { timeZone: 'America/Lima', hour: '2-digit', minute: '2-digit' }) }
    catch { return iso }
  }

  return (
    <div className="max-w-3xl mx-auto p-4 md:p-6 mt-2">
      <div className="flex flex-col gap-4 mb-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Mi Historial</h2>
            <p className="text-slate-600 text-xs mt-1">Precio histórico congelado (precio_aplicado). Tarifa al momento del registro.</p>
          </div>
          <div className="bg-slate-900 text-white border px-4 py-2.5 rounded-xl flex items-center gap-4 shadow-sm">
            <div className="text-center">
              <p className="text-[10px] uppercase tracking-widest opacity-60">Piezas</p>
              <p className="font-bold font-mono text-sm">{totalPiezas}</p>
            </div>
            <div className="w-px h-8 bg-white/20" />
            <div className="text-center">
              <p className="text-[10px] uppercase tracking-widest opacity-60">Total</p>
              <p className="font-bold font-mono text-sm">${totalGanado.toFixed(2)}</p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide pb-1" role="tablist" aria-label="Filtros de historial">
          {[
            { key: 'hoy', label: 'Hoy' },
            { key: 'semana', label: 'Esta semana' },
            { key: 'todos', label: 'Todos' },
            { key: 'offline', label: `Solo Offline${pendingCount>0 ? ` (${pendingCount})` : ''}` },
          ].map(tab => (
            <button
              key={tab.key}
              role="tab"
              aria-selected={filter === tab.key}
              onClick={() => setFilter(tab.key as FilterType)}
              className={`min-h-11 px-4 rounded-full text-[13px] font-medium border whitespace-nowrap transition focus-visible:ring-2 focus-visible:ring-primary outline-none ${filter===tab.key ? 'bg-primary text-primary-foreground border-primary shadow-sm' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'}`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-2xl border shadow-sm overflow-hidden">
        {historial.length === 0 ? (
          <div className="p-16 text-center text-slate-500">
            <div className="w-14 h-14 rounded-full bg-slate-100 flex items-center justify-center mx-auto mb-3">
              <Calendar size={24} className="text-slate-400" aria-hidden="true" />
            </div>
            <p className="font-medium text-slate-700">Sin registros</p>
            <p className="text-sm mt-1 max-w-70 mx-auto">
              {filter==='offline' ? 'No tienes bultos pendientes de sincronizar.' : 'Tus bultos aparecerán aquí con hora y prenda padre.'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {historial.map(item => {
              const totalItem = calcularPagoTotal(item.cantidad ?? 0, item.precio_aplicado ?? item.operacion?.precio_fijo ?? 0)
              const isPending = item.sync_status === 'pending'
              const hora = formatHora(item.created_at)
              return (
                <div key={item.id} className="p-4 sm:p-5 flex justify-between gap-4 hover:bg-slate-50/70 transition">
                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold text-slate-900 truncate text-[15px]">{item.operacion?.nombre ?? 'Operación eliminada'}</h3>
                    <p className="text-[12px] text-slate-500 mt-1 truncate">
                      {item.prenda ? `${item.prenda.codigo} - ${item.prenda.nombre}` : 'Prenda no encontrada'} • {hora} • {item.fecha_trabajo}
                    </p>
                    <div className="flex flex-wrap gap-1.5 mt-2.5">
                      <span className="inline-flex items-center gap-1.5 bg-slate-100 px-2 py-1 rounded-full border border-slate-200 text-[11px]">
                        {item.color?.codigo_hex && (
                          <span className="w-3 h-3 rounded-full border border-slate-300 shrink-0" style={{ backgroundColor: item.color.codigo_hex }} aria-hidden="true" />
                        )}
                        {item.color?.nombre ?? '-'}
                      </span>
                      <span className="bg-slate-100 px-2 py-1 rounded-full border border-slate-200 text-[11px] font-medium">{item.talla || 'Única'}</span>
                      <span className="bg-slate-900 text-white px-2.5 py-1 rounded-full text-[11px] font-bold">{item.cantidad} pz</span>
                      {item.lote && <span className="bg-blue-50 text-blue-700 px-2 py-1 rounded-full border border-blue-200 text-[11px] font-mono">{item.lote}</span>}
                    </div>
                  </div>
                  <div className="text-right shrink-0 flex flex-col items-end gap-1">
                    <p className="font-bold text-[16px] font-mono text-slate-900">${totalItem.toFixed(2)}</p>
                    <p className="text-[11px] text-slate-400 font-mono">${(item.precio_aplicado ?? 0).toFixed(2)} c/u • histórico</p>
                    <div className="mt-1">
                      {isPending ? (
                        <span title="Pendiente de enviar al servidor" className="inline-flex text-[10px] font-bold tracking-wide text-amber-800 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200">Offline</span>
                      ) : (
                        <span title="Guardado en el servidor" className="inline-flex items-center gap-1 text-[10px] font-bold tracking-wide text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                          <CheckCircle2 size={12} aria-hidden="true" />Nube
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
