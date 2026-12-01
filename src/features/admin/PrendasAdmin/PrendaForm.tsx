import { useState } from 'react'
import { useAdmin } from '../../../shared/hooks/useAdmin'
import { supabase } from '../../../shared/lib/supabase'
import { Wand2, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '../../../shared/components/ui/dialog'
import type { Database } from '../../../types/supabase'

type Prenda = Database['public']['Tables']['prendas']['Row']
type Props = { prenda?: Prenda | null; onClose: () => void }

export function PrendaForm({ prenda, onClose }: Props) {
  const { createPrenda, updatePrenda } = useAdmin()
  const [isGenerating, setIsGenerating] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [formData, setFormData] = useState(() => ({
    nombre: prenda?.nombre ?? '',
    codigo: prenda?.codigo ?? '',
    activo: prenda?.activo ?? true,
  }))

  const handleAutoGenerateCode = async () => {
    if (!formData.nombre || formData.nombre.trim().length < 3) {
      toast.warning('Escribe al menos 3 letras para generar código')
      return
    }
    setIsGenerating(true)
    try {
      const prefijo = formData.nombre.replace(/\s+/g, '').substring(0, 3).toUpperCase()
      const { data, error } = await supabase.from('prendas').select('codigo').ilike('codigo', `${prefijo}-%`).order('codigo', { ascending: false }).limit(1)
      if (error) throw error
      let nextNum = 1
      if (data && data.length > 0) {
        const currentMax = data[0].codigo.split('-')[1]
        if (currentMax && !isNaN(Number(currentMax))) nextNum = Number(currentMax) + 1
      }
      const nuevoCodigo = `${prefijo}-${String(nextNum).padStart(3, '0')}`
      setFormData((prev) => ({ ...prev, codigo: nuevoCodigo }))
      toast.success('Código generado')
    } catch (error) {
      console.error('Error generando código:', error)
      toast.error('No se pudo generar código')
      setErrorMsg(error instanceof Error ? error.message : 'Error generando código')
    } finally {
      setIsGenerating(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg(null)
    if (!formData.codigo.trim()) {
      toast.error('El código es obligatorio')
      setErrorMsg('El código es obligatorio')
      return
    }
    setIsSubmitting(true)
    try {
      const dataToSave = { ...formData, nombre: formData.nombre.trim(), codigo: formData.codigo.trim().toUpperCase() }
      if (prenda?.id) {
        await updatePrenda({ id: prenda.id, updates: dataToSave })
      } else {
        await createPrenda(dataToSave)
      }
      onClose()
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Error guardando prenda'
      console.error('Error guardando prenda:', error)
      setErrorMsg(msg)
      toast.error(msg)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={true} onOpenChange={(open) => !open && onClose()}>
      <DialogContent aria-labelledby="prendaFormTitle" aria-describedby="prendaFormDesc">
        <DialogHeader>
          <DialogTitle id="prendaFormTitle">{prenda ? 'Editar Prenda' : 'Nueva Prenda'}</DialogTitle>
          <DialogDescription id="prendaFormDesc">Completa los datos de la prenda. Código único requerido.</DialogDescription>
        </DialogHeader>

        {errorMsg && (
          <div role="alert" className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-lg text-sm">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label htmlFor="prendaNombre" className="text-sm font-semibold block mb-1.5 text-slate-900">
              Nombre de prenda
            </label>
            <input
              id="prendaNombre"
              type="text"
              value={formData.nombre}
              onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
              className="w-full p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none text-sm"
              placeholder="Ej. Polo Cuello Redondo"
              required
              autoFocus
            />
          </div>

          <div>
            <label htmlFor="prendaCodigo" className="text-sm font-semibold block mb-1.5 text-slate-900">
              Código único
            </label>
            <div className="flex gap-2">
              <input
                id="prendaCodigo"
                type="text"
                value={formData.codigo}
                onChange={(e) => setFormData({ ...formData, codigo: e.target.value })}
                className="flex-1 p-2.5 border border-slate-300 rounded-lg font-mono uppercase bg-slate-50 focus:ring-2 focus:ring-primary focus:border-primary outline-none text-sm"
                placeholder="Ej. POL-001"
                required
              />
              <button
                type="button"
                onClick={handleAutoGenerateCode}
                disabled={isGenerating || !formData.nombre.trim()}
                aria-disabled={isGenerating}
                className="px-3 border border-slate-300 rounded-lg text-sm flex items-center gap-2 transition min-h-11 bg-slate-100 hover:bg-slate-200 disabled:opacity-50"
              >
                {isGenerating ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <Wand2 size={16} aria-hidden="true" />}
                {isGenerating ? 'Generando...' : 'Generar'}
              </button>
            </div>
            <p className="text-xs text-slate-500 mt-1">Formato recomendado: 3 letras + guion + número (POL-001)</p>
          </div>

          <div className="flex items-center gap-2">
            <input
              id="prendaActivo"
              type="checkbox"
              checked={formData.activo}
              onChange={(e) => setFormData({ ...formData, activo: e.target.checked })}
              className="h-4 w-4 rounded border-slate-300 text-primary focus:ring-primary"
            />
            <label htmlFor="prendaActivo" className="text-sm font-medium text-slate-700">
              Prenda activa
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
              {isSubmitting && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
              {prenda ? 'Guardar' : 'Crear'}
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
