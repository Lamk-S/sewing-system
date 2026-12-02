import { useState, useMemo, useRef } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../shared/lib/db'
import { useAuth } from '../../shared/auth/AuthProvider'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { CheckCircle2, Loader2, Tags, Hash, AlertTriangle, Clock, Calculator, PackageCheck } from 'lucide-react'
import type { Database } from '../../types/supabase'
import { getLocalDateString } from './utils/date'
import { calcularPagoTotal } from './utils/metrics'

type Prenda = Database['public']['Tables']['prendas']['Row']
type Operacion = Database['public']['Tables']['operaciones']['Row']
type Color = Database['public']['Tables']['colores']['Row']
type Turno = Database['public']['Tables']['turnos']['Row']
type Registro = Database['public']['Tables']['registros_produccion']['Row']

const TALLAS = ['Única', 'XS', 'S', 'M', 'L', 'XL', 'XXL'] as const

export default function RegistroTrabajador() {
  const { session } = useAuth()
  const prendasRaw = useLiveQuery(() => db.prendas.toArray() as Promise<Prenda[]>)
  const operacionesRaw = useLiveQuery(() => db.operaciones.toArray() as Promise<Operacion[]>)
  const coloresRaw = useLiveQuery(() => db.colores.toArray() as Promise<Color[]>)

  const isLoading = prendasRaw === undefined || operacionesRaw === undefined || coloresRaw === undefined

  const prendas = useMemo(() => (prendasRaw ?? []).filter(p => p.activo === true), [prendasRaw])
  const colores = useMemo(() => (coloresRaw ?? []).filter(c => c.activo === true), [coloresRaw])
  const operacionesActivas = useMemo(() => (operacionesRaw ?? []).filter(o => o.activo === true), [operacionesRaw])

  const [prendaId, setPrendaId] = useState('')
  const [operacionId, setOperacionId] = useState('')
  const [colorId, setColorId] = useState('')
  const [cantidad, setCantidad] = useState('')
  const [talla, setTalla] = useState<typeof TALLAS[number]>('Única')
  const [lote, setLote] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const cantidadRef = useRef<HTMLInputElement>(null)

  const turnoActivo = useLiveQuery(async () => {
    if (!session) return null
    const t = (await db.turnos
      .where('trabajador_id')
      .equals(session.user.id)
      .filter(x => x.estado === 'abierto')
      .first()) as Turno | undefined
    return t ?? null
  }, [session])

  const ultimosBultos = useLiveQuery(async () => {
    if (!session || !turnoActivo) return []
    const regs = await db.registros_produccion
      .where('trabajador_id')
      .equals(session.user.id)
      .filter(r => r.fecha_trabajo === turnoActivo.fecha)
      .reverse()
      .sortBy('created_at') as Registro[]
    return regs.slice(0, 3)
  }, [session, turnoActivo])

  const esTurnoObsoleto = turnoActivo ? turnoActivo.fecha !== getLocalDateString(new Date()) : false

  const operacionesFiltradas = useMemo(() => {
    if (!prendaId) return []
    return operacionesActivas.filter(o => String(o.prenda_id) === prendaId)
  }, [operacionesActivas, prendaId])

  const operacionSeleccionada = useMemo(() => {
    return operacionesActivas.find(o => String(o.id) === operacionId)
  }, [operacionesActivas, operacionId])

  const cantidadNum = Number(cantidad) || 0
  const tarifaUnitaria = operacionSeleccionada?.precio_fijo ?? 0
  const subtotalEstimado = useMemo(() => {
    if (!operacionSeleccionada || cantidadNum <=0) return 0
    return calcularPagoTotal(cantidadNum, tarifaUnitaria)
  }, [cantidadNum, tarifaUnitaria, operacionSeleccionada])

  const handleQuickAdd = (inc: number) => {
    const current = Number(cantidad) || 0
    setCantidad(String(current + inc))
    cantidadRef.current?.focus()
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!session || !turnoActivo) {
      toast.error('Inicia tu turno')
      return
    }
    const cant = Number(cantidad)
    if (!cantidad || isNaN(cant) || cant <= 0 || !Number.isInteger(cant)) {
      toast.error('Ingresa una cantidad válida')
      cantidadRef.current?.focus()
      return
    }
    if (esTurnoObsoleto) {
      toast.error(`Tienes un turno abierto del ${turnoActivo.fecha}. Cierra el turno anterior.`)
      return
    }
    const precioActual = operacionSeleccionada?.precio_fijo || 0
    setIsSaving(true)
    try {
      await db.registros_produccion.add({
        local_id: crypto.randomUUID(),
        trabajador_id: session.user.id,
        operacion_id: Number(operacionId),
        color_id: Number(colorId),
        cantidad: cant,
        talla,
        lote: lote.trim().toUpperCase(),
        precio_aplicado: precioActual,
        fecha_trabajo: turnoActivo.fecha,
        sync_status: 'pending',
        created_at: new Date().toISOString(),
      })
      toast.success('Bulto guardado localmente')
      setCantidad('')
      cantidadRef.current?.focus()
    } catch (error) {
      console.error(error)
      toast.error('Error local al guardar')
    } finally {
      setIsSaving(false)
    }
  }

  if (isLoading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="max-w-xl mx-auto">
      <div className="bg-white p-5 sm:p-7 rounded-2xl shadow-sm border mt-4">
        <div className="flex items-center justify-between mb-1">
          <h2 className="text-xl font-bold text-slate-900">Registro de Producción</h2>
          {turnoActivo && (
            <span className="text-[11px] font-medium px-2 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1">
              <Clock size={12} /> En turno
            </span>
          )}
        </div>
        <p className="text-xs text-slate-500 mb-5">Flujo optimizado para registro táctil rápido en taller</p>

        {!turnoActivo ? (
          <div role="alert" className="bg-amber-50 border border-amber-200 p-4 rounded-xl flex gap-3 items-start">
            <AlertTriangle className="text-amber-600 shrink-0 mt-0.5" size={20} aria-hidden="true" />
            <div className="flex-1">
              <p className="text-sm font-semibold text-amber-900">Turno no iniciado</p>
              <p className="text-xs text-amber-800 mt-1">Debes iniciar turno para registrar bultos.</p>
              <Link to="/turnos" className="inline-flex mt-3 text-xs font-semibold bg-amber-900 text-white px-3 py-2 rounded-lg min-h-11 items-center hover:bg-amber-800">
                Ir a iniciar turno
              </Link>
            </div>
          </div>
        ) : esTurnoObsoleto ? (
          <div role="alert" className="bg-red-50 border border-red-200 p-4 rounded-xl flex gap-3">
            <AlertTriangle className="text-red-600 shrink-0" size={20} />
            <div>
              <p className="text-sm font-bold text-red-900">Turno desfasado ({turnoActivo.fecha})</p>
              <p className="text-xs text-red-800 mt-1">Cierra el turno anterior para evitar registros anómalos.</p>
            </div>
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="space-y-5 mt-4" aria-disabled={!turnoActivo ? 'true' : 'false'}>
          <div className={!turnoActivo ? 'opacity-50 pointer-events-none' : ''}>
            <label htmlFor="prendaSelect" className="text-[13px] font-semibold text-slate-900 block mb-1.5">
              1. Prenda a trabajar
            </label>
            <select
              id="prendaSelect"
              data-testid="prendaSelect"
              value={prendaId}
              onChange={e => {
                setPrendaId(e.target.value)
                setOperacionId('')
              }}
              className="w-full min-h-12 p-3 border border-slate-300 rounded-xl bg-white text-sm focus:ring-2 focus:ring-primary focus:border-primary outline-none"
              required
            >
              <option value="" disabled>
                -- Selecciona prenda --
              </option>
              {prendas.map(p => (
                <option key={p.id} value={p.id}>
                  {p.codigo} - {p.nombre}
                </option>
              ))}
            </select>
          </div>

          <div className={!turnoActivo ? 'opacity-50 pointer-events-none' : ''}>
            <label htmlFor="operacionSelect" className="text-[13px] font-semibold text-slate-900 block mb-1.5">
              2. Operación realizada
            </label>
            <select
              id="operacionSelect"
              data-testid="operacionSelect"
              value={operacionId}
              onChange={e => setOperacionId(e.target.value)}
              className="w-full min-h-12 p-3 border border-slate-300 rounded-xl bg-white text-sm focus:ring-2 focus:ring-primary focus:border-primary outline-none disabled:bg-slate-50"
              disabled={!prendaId}
              required
            >
              <option value="" disabled>
                -- Selecciona operación --
              </option>
              {operacionesFiltradas.map(o => (
                <option key={o.id} value={o.id}>
                  {o.nombre} - ${o.precio_fijo.toFixed(2)}
                </option>
              ))}
            </select>
          </div>

          <div className={`grid grid-cols-2 gap-4 ${!turnoActivo ? 'opacity-50 pointer-events-none' : ''}`}>
            <div>
              <label htmlFor="colorSelect" className="text-[13px] font-semibold text-slate-900 block mb-1.5">
                Color
              </label>
              <select
                id="colorSelect"
                data-testid="colorSelect"
                value={colorId}
                onChange={e => setColorId(e.target.value)}
                className="w-full min-h-12 p-3 border border-slate-300 rounded-xl bg-white text-sm focus:ring-2 focus:ring-primary outline-none"
                required
              >
                <option value="" disabled>
                  -- Color --
                </option>
                {colores.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.nombre}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="tallaSelect" className="text-[13px] font-semibold text-slate-900 flex gap-1 items-center mb-1.5">
                <Tags size={14} aria-hidden="true" />
                Talla
              </label>
              <select
                id="tallaSelect"
                data-testid="tallaSelect"
                value={talla}
                onChange={e => setTalla(e.target.value as typeof TALLAS[number])}
                className="w-full min-h-12 p-3 border border-slate-300 rounded-xl bg-white text-sm focus:ring-2 focus:ring-primary outline-none"
              >
                {TALLAS.map(t => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className={!turnoActivo ? 'opacity-50 pointer-events-none' : ''}>
            <label htmlFor="loteInput" className="text-[13px] font-semibold text-slate-900 flex gap-1 items-center mb-1.5">
              <Hash size={14} aria-hidden="true" />
              Lote / Orden
            </label>
            <input
              id="loteInput"
              data-testid="loteInput"
              value={lote}
              onChange={e => setLote(e.target.value)}
              placeholder="OP-1042"
              className="w-full min-h-12 p-3 border border-slate-300 rounded-xl uppercase font-mono text-sm focus:ring-2 focus:ring-primary focus:border-primary outline-none"
            />
          </div>

          <div className={`${!turnoActivo ? 'opacity-50 pointer-events-none' : ''}`}>
            <label htmlFor="cantidadInput" className="text-[13px] font-semibold text-slate-900 block mb-1.5">
              Cantidad de piezas
            </label>
            <div className="flex gap-2 items-start">
              <input
                id="cantidadInput"
                data-testid="cantidadInput"
                ref={cantidadRef}
                type="number"
                inputMode="numeric"
                pattern="[0-9]*"
                min="1"
                step="1"
                value={cantidad}
                onChange={e => setCantidad(e.target.value)}
                className="w-28 min-h-12 p-3 text-center text-xl font-bold border border-slate-300 rounded-xl focus:ring-2 focus:ring-primary focus:border-primary outline-none font-mono"
                placeholder="0"
                required
              />
              <div className="flex flex-wrap gap-1.5 flex-1">
                {[1,5,10,12].map(n => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => handleQuickAdd(n)}
                    className="min-h-11 min-w-11 px-3 rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-200 text-sm font-semibold text-slate-700 focus:ring-2 focus:ring-primary outline-none transition"
                    aria-label={`Agregar ${n} piezas`}
                  >
                    +{n}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {operacionSeleccionada && (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
              <div className="flex items-center gap-2 mb-3">
                <Calculator size={16} className="text-primary" aria-hidden="true" />
                <span className="text-[13px] font-semibold text-slate-900">Cálculo estimado</span>
              </div>
              <div className="grid grid-cols-3 gap-3 text-center">
                <div>
                  <p className="text-[11px] uppercase tracking-widest text-slate-500">Tarifa</p>
                  <p className="font-mono font-bold text-slate-900 mt-1">${tarifaUnitaria.toFixed(2)} / pz</p>
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-widest text-slate-500">Cantidad</p>
                  <p className="font-mono font-bold text-slate-900 mt-1">{cantidadNum || 0} pz</p>
                </div>
                <div className="bg-primary text-primary-foreground rounded-lg py-1.5">
                  <p className="text-[11px] uppercase tracking-widest opacity-80">Subtotal</p>
                  <p className="font-mono font-bold mt-1">${subtotalEstimado.toFixed(2)}</p>
                </div>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={isSaving || !turnoActivo}
            aria-disabled={isSaving || !turnoActivo}
            className="w-full bg-primary text-primary-foreground font-bold min-h-12 p-3.5 rounded-xl flex items-center justify-center gap-2 disabled:opacity-50 shadow-sm hover:bg-primary/90 transition focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 outline-none"
          >
            {isSaving ? <Loader2 className="animate-spin" size={20} aria-hidden="true" /> : <CheckCircle2 size={20} aria-hidden="true" />}
            Registrar Bulto
          </button>
        </form>

        {ultimosBultos && ultimosBultos.length > 0 && (
          <div className="mt-6 border-t pt-4">
            <h4 className="text-[12px] font-semibold uppercase tracking-widest text-slate-500 flex items-center gap-1.5 mb-2">
              <PackageCheck size={14} /> Últimos bultos del turno
            </h4>
            <div className="space-y-1.5">
              {ultimosBultos.map(b => (
                <div key={b.id} className="flex justify-between text-xs bg-slate-50 border rounded-lg px-3 py-2">
                  <span className="text-slate-600">{b.cantidad} pz • {b.talla} • {b.lote || 'Sin lote'}</span>
                  <span className="font-mono font-semibold text-slate-900">${(b.precio_aplicado || 0).toFixed(2)} c/u</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
