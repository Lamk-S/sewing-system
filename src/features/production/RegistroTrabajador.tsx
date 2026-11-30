import { useState, useMemo, useRef } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../shared/lib/db'
import { useAuth } from '../../shared/auth/AuthProvider'
import { toast } from 'sonner'
import { CheckCircle2, Loader2, Tags, Hash, AlertTriangle } from 'lucide-react'
import type { Database } from '../../types/supabase'
import { getLocalDateString } from './utils/date'

type Prenda = Database['public']['Tables']['prendas']['Row']
type Operacion = Database['public']['Tables']['operaciones']['Row']
type Color = Database['public']['Tables']['colores']['Row']
type Turno = Database['public']['Tables']['turnos']['Row']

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

  const esTurnoObsoleto = turnoActivo ? turnoActivo.fecha !== getLocalDateString(new Date()) : false

  const operacionesFiltradas = useMemo(() => {
    if (!prendaId) return []
    return operacionesActivas.filter(o => String(o.prenda_id) === prendaId)
  }, [operacionesActivas, prendaId])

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
    const op = operacionesActivas.find(o => String(o.id) === operacionId)
    const precioActual = op?.precio_fijo || 0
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
        <Loader2 className="animate-spin" />
      </div>
    )
  }

  return (
    <div className="max-w-xl mx-auto bg-white p-6 md:p-8 rounded-xl shadow-sm border mt-4">
      <h2 className="text-2xl font-bold">Registro de Producción</h2>
      {!turnoActivo && (
        <div role="alert" className="bg-amber-50 border border-amber-200 p-4 rounded-lg my-4 flex gap-3">
          <AlertTriangle className="text-amber-500" />
          <p className="text-sm">Turno no iniciado - Inicia turno en Mis Turnos.</p>
        </div>
      )}
      {esTurnoObsoleto && turnoActivo && (
        <div role="alert" className="bg-red-50 border border-red-200 p-4 rounded-lg my-4 flex gap-3">
          <AlertTriangle className="text-red-500" />
          <div>
            <p className="text-sm font-bold text-red-800">Turno desfasado ({turnoActivo.fecha})</p>
            <p className="text-xs text-red-700">Cierra el turno anterior para evitar registros anómalos.</p>
          </div>
        </div>
      )}
      <form onSubmit={handleSubmit} className="space-y-6" aria-disabled={!turnoActivo ? 'true' : 'false'}>
        <div className={!turnoActivo ? 'opacity-50 pointer-events-none' : ''}>
          <label htmlFor="prendaSelect" className="text-sm font-semibold">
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
            className="w-full p-2.5 border rounded-md"
            required
          >
            <option value="" disabled>
              -- Selecciona --
            </option>
            {prendas.map(p => (
              <option key={p.id} value={p.id}>
                {p.codigo} - {p.nombre}
              </option>
            ))}
          </select>
        </div>
        <div className={!turnoActivo ? 'opacity-50 pointer-events-none' : ''}>
          <label htmlFor="operacionSelect" className="text-sm font-semibold">
            2. Operación realizada
          </label>
          <select
            id="operacionSelect"
            data-testid="operacionSelect"
            value={operacionId}
            onChange={e => setOperacionId(e.target.value)}
            className="w-full p-2.5 border rounded-md"
            disabled={!prendaId}
            required
          >
            <option value="" disabled>
              -- Selecciona --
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
            <label htmlFor="colorSelect" className="text-sm font-semibold">
              Color
            </label>
            <select
              id="colorSelect"
              data-testid="colorSelect"
              value={colorId}
              onChange={e => setColorId(e.target.value)}
              className="w-full p-2.5 border rounded-md"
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
            <label htmlFor="tallaSelect" className="text-sm font-semibold flex gap-1 items-center">
              <Tags size={14} />
              Talla
            </label>
            <select
              id="tallaSelect"
              data-testid="tallaSelect"
              value={talla}
              onChange={e => setTalla(e.target.value as typeof TALLAS[number])}
              className="w-full p-2.5 border rounded-md"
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
          <label htmlFor="loteInput" className="text-sm font-semibold flex gap-1 items-center">
            <Hash size={14} />
            Lote
          </label>
          <input
            id="loteInput"
            data-testid="loteInput"
            value={lote}
            onChange={e => setLote(e.target.value)}
            placeholder="OP-1042"
            className="w-full p-2.5 border rounded-md uppercase"
          />
        </div>
        <div className="flex gap-4">
          <div className={`flex flex-col ${!turnoActivo ? 'opacity-50 pointer-events-none' : ''}`}>
            <label htmlFor="cantidadInput" className="text-sm font-semibold">
              Cantidad
            </label>
            <input
              id="cantidadInput"
              data-testid="cantidadInput"
              ref={cantidadRef}
              type="number"
              min="1"
              step="1"
              value={cantidad}
              onChange={e => setCantidad(e.target.value)}
              className="w-32 p-3 text-center text-xl font-bold border rounded-md"
              placeholder="0"
              required
            />
          </div>
          <button
            type="submit"
            disabled={isSaving || !turnoActivo}
            aria-disabled={isSaving || !turnoActivo}
            className="flex-1 bg-primary text-white font-bold p-3 rounded-md flex justify-center gap-2 self-end disabled:opacity-50"
          >
            {isSaving ? <Loader2 className="animate-spin" /> : <CheckCircle2 />}
            Registrar Bulto
          </button>
        </div>
      </form>
    </div>
  )
}
