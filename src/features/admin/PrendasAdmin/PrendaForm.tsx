import { useState, useEffect, useRef } from 'react'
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
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const dialogRef = useRef<HTMLDivElement>(null)
  const [formData, setFormData] = useState(() => ({ nombre: prenda?.nombre ?? '', codigo: prenda?.codigo ?? '', activo: prenda?.activo ?? true }))

  useEffect(() => { const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }; window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h) }, [onClose])
  useEffect(() => { dialogRef.current?.focus() }, [])

  const handleAutoGenerateCode = async () => {
    if (!formData.nombre || formData.nombre.trim().length < 3) { toast.warning('Escribe al menos 3 letras para generar código'); return }
    setIsGenerating(true)
    try {
      const prefijo = formData.nombre.replace(/\s+/g, '').substring(0, 3).toUpperCase()
      const { data, error } = await supabase.from('prendas').select('codigo').ilike('codigo', `${prefijo}-%`).order('codigo', { ascending: false }).limit(1)
      if (error) throw error
      let nextNum = 1
      if (data && data.length > 0) { const currentMax = data[0].codigo.split('-')[1]; if (currentMax && !isNaN(Number(currentMax))) nextNum = Number(currentMax) + 1 }
      const nuevoCodigo = `${prefijo}-${String(nextNum).padStart(3, '0')}`
      setFormData(prev => ({ ...prev, codigo: nuevoCodigo }))
      toast.success('Código generado')
    } catch (error) { console.error('Error generando código:', error); toast.error('No se pudo generar código'); setErrorMsg(error instanceof Error ? error.message : 'Error generando código') } finally { setIsGenerating(false) }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setErrorMsg(null)
    if (!formData.codigo.trim()) { toast.error('El código es obligatorio'); setErrorMsg('El código es obligatorio'); return }
    setIsSubmitting(true)
    try {
      const dataToSave = { ...formData, nombre: formData.nombre.trim(), codigo: formData.codigo.trim().toUpperCase() }
      if (prenda?.id) { await updatePrenda({ id: prenda.id, updates: dataToSave }) } else { await createPrenda(dataToSave) }
      onClose()
    } catch (error) { const msg = error instanceof Error ? error.message : 'Error guardando prenda'; console.error('Error guardando prenda:', error); setErrorMsg(msg); toast.error(msg) } finally { setIsSubmitting(false) }
  }

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="prendaFormTitle" className="bg-white rounded-xl p-6 w-full max-w-md shadow-xl border outline-none">
        <div className="flex justify-between items-center mb-6"><h3 id="prendaFormTitle" className="text-xl font-bold">{prenda ? 'Editar Prenda' : 'Nueva Prenda'}</h3><button onClick={onClose} type="button" aria-label="Cerrar"><X size={20} /></button></div>
        {errorMsg && (<div role="alert" className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-lg text-sm mb-4">{errorMsg}</div>)}
        <form onSubmit={handleSubmit} className="space-y-5">
          <div><label htmlFor="prendaNombre" className="text-sm font-semibold block mb-1">Nombre de prenda</label><input id="prendaNombre" type="text" value={formData.nombre} onChange={e => setFormData({ ...formData, nombre: e.target.value })} className="w-full p-2.5 border rounded-lg" placeholder="Ej. Polo Cuello Redondo" required autoFocus /></div>
          <div><label htmlFor="prendaCodigo" className="text-sm font-semibold block mb-1">Código único</label><div className="flex gap-2"><input id="prendaCodigo" type="text" value={formData.codigo} onChange={e => setFormData({ ...formData, codigo: e.target.value })} className="flex-1 p-2.5 border rounded-lg font-mono uppercase bg-slate-50" placeholder="Ej. POL-001" required /><button type="button" onClick={handleAutoGenerateCode} disabled={isGenerating || !formData.nombre.trim()} aria-disabled={isGenerating} className={`px-3 border rounded-lg text-sm flex items-center gap-2 transition ${isGenerating ? 'bg-slate-200 opacity-70' : 'bg-slate-100 hover:bg-slate-200'}`}><span className="flex items-center gap-1.5">{isGenerating ? <Loader2 size={16} className="animate-spin" /> : <Wand2 size={16} />}{isGenerating ? 'Generando...' : 'Generar'}</span></button></div></div>
          <label htmlFor="prendaActivo" className="flex items-center gap-2 text-sm"><input id="prendaActivo" type="checkbox" checked={formData.activo} onChange={e => setFormData({ ...formData, activo: e.target.checked })} />Prenda activa</label>
          <div className="flex gap-3 pt-6 border-t"><button type="button" onClick={onClose} className="flex-1 bg-slate-100 py-2.5 rounded-lg">Cancelar</button><button type="submit" disabled={isSubmitting} className="flex-1 bg-primary text-white py-2.5 rounded-lg flex justify-center gap-2 disabled:opacity-50">{isSubmitting && <Loader2 size={16} className="animate-spin" />}{prenda ? 'Guardar' : 'Crear'}</button></div>
        </form>
      </div>
    </div>
  )
}
