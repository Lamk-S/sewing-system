import { useState, useEffect } from 'react'
import { useAdmin } from '../../../shared/hooks/useAdmin'
import { supabase } from '../../../shared/lib/supabase'
import { X, Wand2, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import type { Database } from '../../../types/supabase'

type Prenda = Database['public']['Tables']['prendas']['Row']
type Props = { prenda?: Prenda | null; onClose: () => void }

export function PrendaForm({ prenda, onClose }: Props) {
  const { createPrenda, updatePrenda } = useAdmin()
  const [isGenerating, setIsGenerating] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formData, setFormData] = useState(() => ({ nombre: prenda?.nombre ?? '', codigo: prenda?.codigo ?? '', activo: prenda?.activo ?? true }))

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  const handleAutoGenerateCode = async () => {
    if (!formData.nombre || formData.nombre.trim().length < 3) {
      toast.warning('Escribe al menos 3 letras para generar codigo')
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
      setFormData(prev => ({ ...prev, codigo: nuevoCodigo }))
      toast.success('Codigo generado')
    } catch (error) {
      console.error('Error generando codigo:', error)
      toast.error('No se pudo generar codigo')
    } finally {
      setIsGenerating(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.codigo.trim()) {
      toast.error('El codigo es obligatorio')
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
      console.error('Error guardando prenda:', error)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl p-6 w-full max-w-md shadow-xl border">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-xl font-bold">{prenda ? 'Editar Prenda' : 'Nueva Prenda'}</h3>
          <button onClick={onClose} type="button"><X size={20} /></button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-5">
          <input type="text" value={formData.nombre} onChange={e => setFormData({ ...formData, nombre: e.target.value })} className="w-full p-2.5 border rounded-lg" placeholder="Nombre" required autoFocus />
          <div className="flex gap-2">
            <input type="text" value={formData.codigo} onChange={e => setFormData({ ...formData, codigo: e.target.value })} className="flex-1 p-2.5 border rounded-lg font-mono uppercase bg-slate-50" required />
            <button type="button" onClick={handleAutoGenerateCode} disabled={isGenerating} className="px-3 bg-slate-100 border rounded-lg text-sm flex items-center gap-2">{isGenerating ? <Loader2 size={16} className="animate-spin" /> : <Wand2 size={16} />}Gen</button>
          </div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={formData.activo} onChange={e => setFormData({ ...formData, activo: e.target.checked })} />Activa</label>
          <div className="flex gap-3 pt-6 border-t">
            <button type="button" onClick={onClose} className="flex-1 bg-slate-100 py-2.5 rounded-lg">Cancelar</button>
            <button type="submit" disabled={isSubmitting} className="flex-1 bg-primary text-white py-2.5 rounded-lg flex justify-center gap-2">{isSubmitting && <Loader2 size={16} className="animate-spin" />}{prenda ? 'Guardar' : 'Crear'}</button>
          </div>
        </form>
      </div>
    </div>
  )
}
