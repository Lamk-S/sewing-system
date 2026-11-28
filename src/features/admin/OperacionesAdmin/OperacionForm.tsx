import { useState, useEffect } from 'react'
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
  const [formData, setFormData] = useState({
    nombre: operacion?.nombre ?? '',
    prenda_id: operacion?.prenda_id ?? 0,
    activo: operacion?.activo ?? true,
  })
  const [precio, setPrecio] = useState(operacion?.precio_fijo?.toString() ?? '')
  const [tiempo, setTiempo] = useState(operacion?.tiempo_estimado_minutos?.toString() ?? '')

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const precioNum = Number(precio)
    const tiempoNum = Number(tiempo)
    if (formData.prenda_id === 0) {
      toast.error('Selecciona prenda')
      return
    }
    if (isNaN(precioNum) || precioNum <= 0) {
      toast.error('Precio invalido')
      return
    }
    const finalData = { ...formData, nombre: formData.nombre.trim(), precio_fijo: precioNum, tiempo_estimado_minutos: tiempoNum }
    setIsSubmitting(true)
    try {
      if (operacion?.id) {
        await updateOperacion({ id: operacion.id, updates: finalData })
      } else {
        await createOperacion(finalData)
      }
      onClose()
    } catch (error) {
      console.error(error)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-slate-900/40 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl p-6 w-full max-w-md border">
        <div className="flex justify-between mb-6">
          <h3 className="text-xl font-bold">{operacion ? 'Editar' : 'Nueva'} Operacion</h3>
          <button onClick={onClose} type="button"><X size={20} /></button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-5">
          <input value={formData.nombre} onChange={e => setFormData({ ...formData, nombre: e.target.value })} className="w-full p-2.5 border rounded-lg" placeholder="Nombre" required autoFocus />
          <select value={formData.prenda_id} onChange={e => setFormData({ ...formData, prenda_id: Number(e.target.value) })} className="w-full p-2.5 border rounded-lg bg-slate-50" required>
            <option value={0} disabled>-- Prenda --</option>
            {prendas.map(p => <option key={p.id} value={p.id}>{p.codigo} - {p.nombre}</option>)}
          </select>
          <div className="grid grid-cols-2 gap-4">
            <input type="number" step="0.01" value={precio} onChange={e => setPrecio(e.target.value)} className="w-full p-2.5 border rounded-lg" placeholder="0.00" required />
            <input type="number" value={tiempo} onChange={e => setTiempo(e.target.value)} className="w-full p-2.5 border rounded-lg" placeholder="min" />
          </div>
          <div className="flex gap-3 pt-4 border-t">
            <button type="button" onClick={onClose} className="flex-1 bg-slate-100 py-2.5 rounded-lg">Cancelar</button>
            <button type="submit" disabled={isSubmitting} className="flex-1 bg-primary text-white py-2.5 rounded-lg flex justify-center gap-2">{isSubmitting && <Loader2 className="animate-spin" size={16} />}Guardar</button>
          </div>
        </form>
      </div>
    </div>
  )
}
