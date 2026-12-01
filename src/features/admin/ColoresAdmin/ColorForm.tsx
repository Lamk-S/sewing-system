import { useState } from 'react'
import { useAdmin } from '../../../shared/hooks/useAdmin'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '../../../shared/components/ui/dialog'
import type { Database } from '../../../types/supabase'

type Color = Database['public']['Tables']['colores']['Row']
type Props = { color?: Color | null; onClose: () => void }

export function ColorForm({ color, onClose }: Props) {
  const { createColor, updateColor } = useAdmin()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [formData, setFormData] = useState({
    nombre: color?.nombre ?? '',
    codigo_hex: color?.codigo_hex ?? '#000000',
    activo: color?.activo ?? true,
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg(null)
    if (!formData.nombre.trim()) {
      toast.error('Nombre obligatorio')
      setErrorMsg('El nombre es obligatorio')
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
      const msg = error instanceof Error ? error.message : 'Error al guardar color'
      console.error(error)
      setErrorMsg(msg)
      toast.error(msg)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={true} onOpenChange={(open) => !open && onClose()}>
      <DialogContent aria-labelledby="colorFormTitle" aria-describedby="colorFormDesc">
        <DialogHeader>
          <DialogTitle id="colorFormTitle">{color ? 'Editar' : 'Nuevo'} Color</DialogTitle>
          <DialogDescription id="colorFormDesc">Define el nombre y el código HEX del color para producción.</DialogDescription>
        </DialogHeader>

        {errorMsg && (
          <div role="alert" className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-lg text-sm">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label htmlFor="colorNombre" className="text-sm font-semibold block mb-1.5 text-slate-900">
              Nombre del color
            </label>
            <input
              id="colorNombre"
              value={formData.nombre}
              onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
              className="w-full p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none text-sm"
              placeholder="Ej. Rojo Carmesí"
              required
              autoFocus
            />
          </div>

          <div>
            <label htmlFor="colorHex" className="text-sm font-semibold block mb-1.5 text-slate-900">
              Código HEX
            </label>
            <div className="flex gap-3 p-2 border border-slate-300 rounded-lg bg-slate-50 items-center">
              <input
                id="colorHexPicker"
                type="color"
                value={formData.codigo_hex}
                onChange={(e) => setFormData({ ...formData, codigo_hex: e.target.value })}
                className="w-10 h-10 rounded border border-slate-300 cursor-pointer"
                aria-label="Selector de color"
              />
              <input
                id="colorHex"
                type="text"
                value={formData.codigo_hex}
                onChange={(e) => setFormData({ ...formData, codigo_hex: e.target.value })}
                className="flex-1 bg-transparent uppercase font-mono text-sm focus:outline-none"
                placeholder="#FF0000"
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input
              id="colorActivo"
              type="checkbox"
              checked={formData.activo}
              onChange={(e) => setFormData({ ...formData, activo: e.target.checked })}
              className="h-4 w-4 rounded border-slate-300 text-primary focus:ring-primary"
            />
            <label htmlFor="colorActivo" className="text-sm font-medium text-slate-700">
              Color activo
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
