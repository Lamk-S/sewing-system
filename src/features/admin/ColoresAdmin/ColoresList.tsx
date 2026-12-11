import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../../../shared/lib/supabase'
import type { Tables } from '../../../types/supabase'

type ColorRow = Tables<'colores'>

interface ColorForm {
  nombre: string
  codigo_hex: string
  activo: boolean
}

export default function ColoresList() {
  const qc = useQueryClient()
  const [editing, setEditing] = useState<ColorRow | null>(null)
  const [form, setForm] = useState<ColorForm>({ nombre: '', codigo_hex: '#000000', activo: true })
  const [error, setError] = useState<string>('')

  const { data: colores } = useQuery({
    queryKey: ['colores-list'],
    queryFn: async (): Promise<ColorRow[]> => {
      const { data } = await supabase.from('colores').select('*').order('nombre').returns<ColorRow[]>()
      return data ?? []
    },
  })

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!form.nombre.trim()) throw new Error('Nombre requerido')
      if (!/^#[0-9A-Fa-f]{6}$/.test(form.codigo_hex)) throw new Error('Seis dígitos, con #. Ejemplo: #000080.')
      if (editing) {
        const { error } = await supabase.from('colores').update({ nombre: form.nombre, codigo_hex: form.codigo_hex, activo: form.activo }).eq('id', editing.id)
        if (error) throw error
      } else {
        const { error } = await supabase.from('colores').insert(form)
        if (error) throw error
      }
    },
    onSuccess: () => {
      setEditing(null)
      setForm({ nombre: '', codigo_hex: '#000000', activo: true })
      setError('')
      qc.invalidateQueries({ queryKey: ['colores-list'] })
    },
    onError: (e: unknown) => {
      const msg = e instanceof Error ? e.message : 'Error'
      setError(msg)
    },
  })

  const activosCount = (colores ?? []).filter((c) => c.activo).length

  return (
    <div className="mx-auto max-w-7xl px-4 lg:px-8 py-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-[22px] font-semibold">Colores</h1>
          <p className="text-[12px] text-[#5A6478]">{activosCount} colores activos · así los ve el operario al registrar un bulto.</p>
        </div>
        <button onClick={() => { setEditing(null); setForm({ nombre: '', codigo_hex: '#000000', activo: true }) }} className="h-9 px-4 rounded-lg bg-[#1E3A5F] text-white text-[13px]">
          + Nuevo color
        </button>
      </div>

      <div className="mt-4 grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-6">
        <div>
          <h3 className="text-[14px] font-semibold border-b pb-2 mb-3">Carta de colores</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {(colores ?? []).map((c) => (
              <button key={c.id} onClick={() => { setEditing(c); setForm({ nombre: c.nombre, codigo_hex: c.codigo_hex ?? '#000000', activo: c.activo ?? true }) }} className={`text-left p-3 rounded-xl border bg-white ${editing?.id === c.id ? 'border-[#1E3A5F] ring-2 ring-[#1E3A5F]/20' : 'border-[#E2E8F0]'} ${!c.activo ? 'opacity-60' : ''}`}>
                <div className="w-full h-16 rounded-lg border mb-2" style={{ background: c.codigo_hex ?? '#ccc' }} />
                <p className="text-[13px] font-semibold">{c.nombre}</p>
                <p className="text-[11px] font-mono text-[#5A6478]">{c.codigo_hex}</p>
              </button>
            ))}
          </div>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 h-fit">
          <h3 className="text-[14px] font-semibold mb-3">{editing ? 'Editar color' : 'Nuevo color'}</h3>
          <form onSubmit={(e) => { e.preventDefault(); saveMutation.mutate() }} className="space-y-3">
            <div className="h-12 rounded-lg flex items-center justify-center text-white font-semibold" style={{ background: form.codigo_hex }}>{form.nombre || 'Color'}</div>
            <div>
              <label className="text-[12px] font-semibold">Nombre</label>
              <input value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} className="mt-1 w-full h-9 px-3 rounded-lg border border-[#E2E8F0] text-[13px]" />
            </div>
            <div>
              <label className="text-[12px] font-semibold">Código de color</label>
              <div className="flex gap-2 mt-1">
                <input type="color" value={form.codigo_hex} onChange={(e) => setForm({ ...form, codigo_hex: e.target.value })} className="w-9 h-9 rounded" />
                <input value={form.codigo_hex} onChange={(e) => setForm({ ...form, codigo_hex: e.target.value })} className="flex-1 h-9 px-3 rounded-lg border border-[#E2E8F0] font-mono text-[13px]" />
              </div>
            </div>
            <div className="p-3 rounded-lg bg-[#F8FAFC] border border-dashed">
              <p className="text-[11px] font-semibold">Cómo se ve en la app del operario</p>
              <div className="mt-2 flex items-center gap-3">
                <div className="w-12 h-12 rounded-full border-4 border-white shadow flex items-center justify-center" style={{ background: '#F6F4EE' }}>
                  <span className="w-8 h-8 rounded-full" style={{ background: form.codigo_hex }} />
                </div>
                <span className="text-[12px] flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full" style={{ background: form.codigo_hex }} /> {form.nombre || 'Color'}
                </span>
              </div>
            </div>
            <label className="flex items-center gap-2 text-[12px]">
              <input type="checkbox" checked={form.activo} onChange={(e) => setForm({ ...form, activo: e.target.checked })} /> Activo
            </label>
            {error && <p className="text-[11px] text-[#B91C1C]">{error}</p>}
            <div className="flex gap-2">
              <button type="submit" className="flex-1 h-9 rounded-lg bg-[#1E3A5F] text-white text-[13px] font-semibold">Guardar cambios</button>
              <button type="button" onClick={() => { setEditing(null); setForm({ nombre: '', codigo_hex: '#000000', activo: true }) }} className="px-4 h-9 rounded-lg border bg-white text-[13px]">
                Cancelar
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
