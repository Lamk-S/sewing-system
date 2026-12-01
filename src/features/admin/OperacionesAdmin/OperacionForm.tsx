import { useState } from 'react'
import { useAdmin } from '../../../shared/hooks/useAdmin'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '../../../shared/components/ui/dialog'
import type { Database } from '../../../types/supabase'

type Operacion = Database['public']['Tables']['operaciones']['Row']
type Prenda = Database['public']['Tables']['prendas']['Row']
type Props = { operacion?: Operacion | null; prendas: Prenda[]; onClose: () => void }

export function OperacionForm({ operacion, prendas, onClose }: Props) {
  const { createOperacion, updateOperacion } = useAdmin()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [formData, setFormData] = useState({
    nombre: operacion?.nombre ?? '',
    prenda_id: operacion?.prenda_id ?? 0,
    activo: operacion?.activo ?? true,
  })
  const [precio, setPrecio] = useState(operacion?.precio_fijo?.toString() ?? '')
  const [tiempo, setTiempo] = useState(operacion?.tiempo_estimado_minutos?.toString() ?? '')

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
    <Dialog open={true} onOpenChange={(open) => !open && onClose()}>
      <DialogContent aria-labelledby="operacionFormTitle" aria-describedby="operacionFormDesc">
        <DialogHeader>
          <DialogTitle id="operacionFormTitle">{operacion ? 'Editar' : 'Nueva'} Operación</DialogTitle>
          <DialogDescription id="operacionFormDesc">Define precio fijo y prenda asociada. El precio se congela en cada registro.</DialogDescription>
        </DialogHeader>

        {errorMsg && (
          <div role="alert" className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-lg text-sm">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label htmlFor="operacionNombre" className="text-sm font-semibold block mb-1.5 text-slate-900">
              Nombre de operación
            </label>
            <input
              id="operacionNombre"
              value={formData.nombre}
              onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
              className="w-full p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none text-sm"
              placeholder="Ej. Cerrar costados"
              required
              autoFocus
            />
          </div>

          <div>
            <label htmlFor="operacionPrenda" className="text-sm font-semibold block mb-1.5 text-slate-900">
              Prenda asociada
            </label>
            <select
              id="operacionPrenda"
              value={formData.prenda_id}
              onChange={(e) => setFormData({ ...formData, prenda_id: Number(e.target.value) })}
              className="w-full p-2.5 border border-slate-300 rounded-lg bg-slate-50 focus:ring-2 focus:ring-primary focus:border-primary outline-none text-sm"
              required
            >
              <option value={0} disabled>
                -- Selecciona prenda --
              </option>
              {prendas.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.codigo} - {p.nombre}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="operacionPrecio" className="text-sm font-semibold block mb-1.5 text-slate-900">
                Precio fijo ($)
              </label>
              <input
                id="operacionPrecio"
                type="number"
                step="0.01"
                value={precio}
                onChange={(e) => setPrecio(e.target.value)}
                className="w-full p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none text-sm font-mono"
                placeholder="0.05"
                required
              />
            </div>
            <div>
              <label htmlFor="operacionTiempo" className="text-sm font-semibold block mb-1.5 text-slate-900">
                Tiempo (min)
              </label>
              <input
                id="operacionTiempo"
                type="number"
                value={tiempo}
                onChange={(e) => setTiempo(e.target.value)}
                className="w-full p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none text-sm font-mono"
                placeholder="1.5"
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input
              id="operacionActivo"
              type="checkbox"
              checked={formData.activo}
              onChange={(e) => setFormData({ ...formData, activo: e.target.checked })}
              className="h-4 w-4 rounded border-slate-300 text-primary focus:ring-primary"
            />
            <label htmlFor="operacionActivo" className="text-sm font-medium text-slate-700">
              Operación activa
            </label>
          </div>

          <DialogFooter>
            <button type="button" onClick={onClose} className="flex-1 sm:flex-none bg-slate-100 hover:bg-slate-200 py-2.5 px-5 rounded-lg text-sm font-medium min-h-11">
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 sm:flex-none bg-primary text-white py-2.5 px-5 rounded-lg flex items-center justify-center gap-2 disabled:opacity-50 text-sm font-semibold min-h-11"
            >
              {isSubmitting && <Loader2 className="animate-spin" size={16} aria-hidden="true" />}
              Guardar
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
