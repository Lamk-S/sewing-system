import { useState, useEffect, useRef } from 'react'
import { useAdmin } from '../../../shared/hooks/useAdmin'
import { X, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import type { Database } from '../../../types/supabase'

type Operacion = Database['public']['Tables']['operaciones']['Row']
type Prenda = Database['public']['Tables']['prendas']['Row']
type Props = { operacion?: Operacion | null; prendas: Prenda[]; onClose: () => void }

export function OperacionForm({ operacion, prendas, onClose }: Props) {
  const { createOperacion, updateOperacion } = useAdmin()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const dialogRef = useRef<HTMLDivElement>(null)
  const [formData, setFormData] = useState({
    nombre: operacion?.nombre ?? '',
    prenda_id: operacion?.prenda_id ?? 0,
    activo: operacion?.activo ?? true,
  })
  const [precio, setPrecio] = useState(operacion?.precio_fijo?.toString() ?? '')
  const [tiempo, setTiempo] = useState(operacion?.tiempo_estimado_minutos?.toString() ?? '')

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [onClose])

  useEffect(() => {
    dialogRef.current?.focus()
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg(null)
    const precioNum = Number(precio)
    const tiempoNum = Number(tiempo)
    if (formData.prenda_id === 0) {
      toast.error('Selecciona prenda')
      setErrorMsg('Debes seleccionar una prenda')
      return
    }
    if (isNaN(precioNum) || precioNum <= 0) {
      toast.error('Precio inválido')
      setErrorMsg('El precio debe ser mayor a 0')
      return
    }
    const finalData = {
      ...formData,
      nombre: formData.nombre.trim(),
      precio_fijo: precioNum,
      tiempo_estimado_minutos: tiempoNum || 0,
    }
    setIsSubmitting(true)
    try {
      if (operacion?.id) {
        await updateOperacion({ id: operacion.id, updates: finalData })
      } else {
        await createOperacion(finalData)
      }
      onClose()
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Error al guardar operación'
      console.error(error)
      setErrorMsg(msg)
      toast.error(msg)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-slate-900/40 flex items-center justify-center p-4 z-50">
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="operacionFormTitle"
        className="bg-white rounded-xl p-6 w-full max-w-md border shadow-xl outline-none"
      >
        <div className="flex justify-between mb-6">
          <h3 id="operacionFormTitle" className="text-xl font-bold">
            {operacion ? 'Editar' : 'Nueva'} Operación
          </h3>
          <button onClick={onClose} type="button" aria-label="Cerrar">
            <X size={20} />
          </button>
        </div>
        {errorMsg && (
          <div role="alert" className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-lg text-sm mb-4">
            {errorMsg}
          </div>
        )}
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label htmlFor="operacionNombre" className="text-sm font-semibold block mb-1">
              Nombre de operación
            </label>
            <input
              id="operacionNombre"
              value={formData.nombre}
              onChange={e => setFormData({ ...formData, nombre: e.target.value })}
              className="w-full p-2.5 border rounded-lg"
              placeholder="Ej. Cerrar costados"
              required
              autoFocus
            />
          </div>
          <div>
            <label htmlFor="operacionPrenda" className="text-sm font-semibold block mb-1">
              Prenda asociada
            </label>
            <select
              id="operacionPrenda"
              value={formData.prenda_id}
              onChange={e => setFormData({ ...formData, prenda_id: Number(e.target.value) })}
              className="w-full p-2.5 border rounded-lg bg-slate-50"
              required
            >
              <option value={0} disabled>
                -- Selecciona prenda --
              </option>
              {prendas.map(p => (
                <option key={p.id} value={p.id}>
                  {p.codigo} - {p.nombre}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="operacionPrecio" className="text-sm font-semibold block mb-1">
                Precio fijo ($)
              </label>
              <input
                id="operacionPrecio"
                type="number"
                step="0.01"
                value={precio}
                onChange={e => setPrecio(e.target.value)}
                className="w-full p-2.5 border rounded-lg"
                placeholder="0.05"
                required
              />
            </div>
            <div>
              <label htmlFor="operacionTiempo" className="text-sm font-semibold block mb-1">
                Tiempo (min)
              </label>
              <input
                id="operacionTiempo"
                type="number"
                value={tiempo}
                onChange={e => setTiempo(e.target.value)}
                className="w-full p-2.5 border rounded-lg"
                placeholder="1.5"
              />
            </div>
          </div>
          <label htmlFor="operacionActivo" className="flex items-center gap-2 text-sm font-medium">
            <input
              id="operacionActivo"
              type="checkbox"
              checked={formData.activo}
              onChange={e => setFormData({ ...formData, activo: e.target.checked })}
            />
            Operación activa
          </label>
          <div className="flex gap-3 pt-4 border-t">
            <button type="button" onClick={onClose} className="flex-1 bg-slate-100 py-2.5 rounded-lg">
              Cancelar
            </button>
            <button type="submit" disabled={isSubmitting} className="flex-1 bg-primary text-white py-2.5 rounded-lg flex justify-center gap-2 disabled:opacity-50">
              {isSubmitting && <Loader2 className="animate-spin" size={16} />}
              Guardar
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
