import { useState, useEffect, useRef } from 'react'
import { useAdmin } from '../../../shared/hooks/useAdmin'
import { X, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import type { Database } from '../../../types/supabase'

type Color = Database['public']['Tables']['colores']['Row']
type Props = { color?: Color | null; onClose: () => void }

export function ColorForm({ color, onClose }: Props) {
  const { createColor, updateColor } = useAdmin()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const dialogRef = useRef<HTMLDivElement>(null)
  const [formData, setFormData] = useState({ nombre: color?.nombre ?? '', codigo_hex: color?.codigo_hex ?? '#000000', activo: color?.activo ?? true })

  useEffect(() => { const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }; window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h) }, [onClose])
  useEffect(() => { dialogRef.current?.focus() }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setErrorMsg(null)
    if (!formData.nombre.trim()) { toast.error('Nombre obligatorio'); setErrorMsg('El nombre es obligatorio'); return }
    setIsSubmitting(true)
    try { if (color?.id) { await updateColor({ id: color.id, updates: { ...formData, nombre: formData.nombre.trim() } }) } else { await createColor({ ...formData, nombre: formData.nombre.trim() }) } onClose() }
    catch (error) { const msg = error instanceof Error ? error.message : 'Error al guardar color'; console.error(error); setErrorMsg(msg); toast.error(msg) } finally { setIsSubmitting(false) }
  }

  return (
    <div className="fixed inset-0 bg-slate-900/40 flex items-center justify-center p-4 z-50">
      <div ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="colorFormTitle" className="bg-white rounded-xl p-6 w-full max-w-md border shadow-xl outline-none">
        <div className="flex justify-between mb-6"><h3 id="colorFormTitle" className="text-xl font-bold">{color ? 'Editar' : 'Nuevo'} Color</h3><button onClick={onClose} type="button" aria-label="Cerrar"><X size={20} /></button></div>
        {errorMsg && (<div role="alert" className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-lg text-sm mb-4">{errorMsg}</div>)}
        <form onSubmit={handleSubmit} className="space-y-5">
          <div><label htmlFor="colorNombre" className="text-sm font-semibold block mb-1">Nombre del color</label><input id="colorNombre" value={formData.nombre} onChange={e => setFormData({ ...formData, nombre: e.target.value })} className="w-full p-2.5 border rounded-lg" placeholder="Ej. Rojo Carmesí" required autoFocus /></div>
          <div><label htmlFor="colorHex" className="text-sm font-semibold block mb-1">Código HEX</label><div className="flex gap-3 p-2 border rounded-lg bg-slate-50"><input id="colorHexPicker" type="color" value={formData.codigo_hex} onChange={e => setFormData({ ...formData, codigo_hex: e.target.value })} className="w-10 h-10 rounded" aria-label="Selector de color" /><input id="colorHex" type="text" value={formData.codigo_hex} onChange={e => setFormData({ ...formData, codigo_hex: e.target.value })} className="flex-1 bg-transparent uppercase font-mono" placeholder="#FF0000" /></div></div>
          <label htmlFor="colorActivo" className="flex items-center gap-2 text-sm"><input id="colorActivo" type="checkbox" checked={formData.activo} onChange={e => setFormData({ ...formData, activo: e.target.checked })} />Color activo</label>
          <div className="flex gap-3 pt-4 border-t"><button type="button" onClick={onClose} className="flex-1 bg-slate-100 py-2.5 rounded-lg">Cancelar</button><button type="submit" disabled={isSubmitting} className="flex-1 bg-primary text-white py-2.5 rounded-lg flex justify-center gap-2 disabled:opacity-50">{isSubmitting && <Loader2 className="animate-spin" size={16} />}Guardar</button></div>
        </form>
      </div>
    </div>
  )
}
