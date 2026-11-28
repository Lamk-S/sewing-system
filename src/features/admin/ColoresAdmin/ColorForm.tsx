import { useState, useEffect } from 'react'
import { useAdmin } from '../../../shared/hooks/useAdmin'
import { X, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import type { Database } from '../../../types/supabase'

type Color = Database['public']['Tables']['colores']['Row']
type Props = { color?: Color | null; onClose: () => void }

export function ColorForm({ color, onClose }: Props) {
  const { createColor, updateColor } = useAdmin()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formData, setFormData] = useState({
    nombre: color?.nombre ?? '',
    codigo_hex: color?.codigo_hex ?? '#000000',
    activo: color?.activo ?? true,
  })

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.nombre.trim()) {
      toast.error('Nombre obligatorio')
      return
    }
    setIsSubmitting(true)
    try {
      if (color?.id) {
        await updateColor({ id: color.id, updates: { ...formData, nombre: formData.nombre.trim() } })
      } else {
        await createColor({ ...formData, nombre: formData.nombre.trim() })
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
          <h3 className="text-xl font-bold">{color ? 'Editar' : 'Nuevo'} Color</h3>
          <button onClick={onClose} type="button"><X size={20} /></button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-5">
          <input value={formData.nombre} onChange={e => setFormData({ ...formData, nombre: e.target.value })} className="w-full p-2.5 border rounded-lg" placeholder="Nombre" required autoFocus />
          <div className="flex gap-3 p-2 border rounded-lg bg-slate-50">
            <input type="color" value={formData.codigo_hex} onChange={e => setFormData({ ...formData, codigo_hex: e.target.value })} className="w-10 h-10" />
            <input type="text" value={formData.codigo_hex} onChange={e => setFormData({ ...formData, codigo_hex: e.target.value })} className="flex-1 bg-transparent uppercase font-mono" />
          </div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={formData.activo} onChange={e => setFormData({ ...formData, activo: e.target.checked })} />Activo</label>
          <div className="flex gap-3 pt-4 border-t">
            <button type="button" onClick={onClose} className="flex-1 bg-slate-100 py-2.5 rounded-lg">Cancelar</button>
            <button type="submit" disabled={isSubmitting} className="flex-1 bg-primary text-white py-2.5 rounded-lg flex justify-center gap-2">{isSubmitting && <Loader2 className="animate-spin" size={16} />}Guardar</button>
          </div>
        </form>
      </div>
    </div>
  )
}
