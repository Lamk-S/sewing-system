import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../../../shared/lib/supabase'
import type { Tables } from '../../../types/supabase'

type PrendaRow = Tables<'prendas'>
type PrendaConOps = PrendaRow & { ops: number }

interface PrendaForm {
  codigo: string
  nombre: string
  activo: boolean
}

export default function PrendasList() {
  const qc = useQueryClient()
  const [form, setForm] = useState<PrendaForm>({ codigo: '', nombre: '', activo: true })
  const [error, setError] = useState<string>('')
  const [editing, setEditing] = useState<PrendaRow | null>(null)

  const { data: prendas } = useQuery({
    queryKey: ['prendas-list'],
    queryFn: async (): Promise<PrendaConOps[]> => {
      const { data } = await supabase.from('prendas').select('*').order('codigo').returns<PrendaRow[]>()
      const { data: ops } = await supabase.from('operaciones').select('prenda_id').returns<{ prenda_id: number }[]>()
      const counts = (ops ?? []).reduce<Record<number, number>>((acc, cur) => {
        acc[cur.prenda_id] = (acc[cur.prenda_id] ?? 0) + 1
        return acc
      }, {})
      return (data ?? []).map((p) => ({ ...p, ops: counts[p.id] ?? 0 }))
    },
  })

  const generarCodigo = () => {
    const n = (prendas?.length ?? 0) + 1
    setForm((f) => ({ ...f, codigo: `POL-${String(n).padStart(3, '0')}` }))
  }

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!form.nombre.trim()) throw new Error('Escribe el nombre de la prenda.')
      if (editing) {
        const { error } = await supabase.from('prendas').update({ nombre: form.nombre, activo: form.activo }).eq('id', editing.id)
        if (error) throw error
      } else {
        const { error } = await supabase.from('prendas').insert({ codigo: form.codigo || `GEN-${Date.now()}`, nombre: form.nombre, activo: form.activo })
        if (error) throw error
      }
    },
    onSuccess: () => {
      setForm({ codigo: '', nombre: '', activo: true })
      setEditing(null)
      setError('')
      qc.invalidateQueries({ queryKey: ['prendas-list'] })
    },
    onError: (e: unknown) => {
      const msg = e instanceof Error ? e.message : 'Error'
      setError(msg)
    },
  })

  const toggleActivo = useMutation({
    mutationFn: async (p: PrendaRow) => {
      const { error } = await supabase.from('prendas').update({ activo: !p.activo }).eq('id', p.id)
      if (error) throw error
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['prendas-list'] }),
  })

  const sinOps = (prendas ?? []).filter((p) => p.ops === 0 && p.activo).map((p) => p.codigo).join(' y ')

  return (
    <div className="mx-auto max-w-7xl px-4 lg:px-8 py-6">
      <h1 className="text-[22px] font-semibold">Prendas</h1>
      <p className="text-[12px] text-[#5A6478] mt-1">{(prendas ?? []).filter((p) => p.activo).length} prendas activas · una prenda desactivada deja de ofrecerse a los operarios.</p>
      {sinOps && (
        <div className="mt-3 p-3 rounded-lg border border-[#E3B23C]/50 bg-[#FFFBEB] text-[12px]">
          ⚠ {(prendas ?? []).filter((p) => p.ops === 0).length} prendas activas no tienen operaciones ({sinOps}). Un operario no puede registrar bultos de una prenda sin operaciones.{' '}
          <a href="/admin/operaciones" className="font-semibold text-[#1E3A5F] underline">Agregar operaciones →</a>
        </div>
      )}

      <div className="mt-4 grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-6">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-[14px] font-semibold">Todas las prendas</h3>
            <span className="text-[11px] text-[#5A6478]">Código y nombre</span>
          </div>
          {(prendas ?? []).map((p) => (
            <div key={p.id} className="flex items-center gap-3 p-3 bg-white border border-[#E2E8F0] rounded-lg">
              <span className="text-[11px] font-mono px-2 py-1 rounded bg-[#F1F5F9] border">{p.codigo}</span>
              <div className="flex-1 min-w-0">
                <p className="text-[13px] font-semibold truncate">{p.nombre}</p>
                <p className={`text-[11px] ${p.ops === 0 ? 'text-[#B45309] bg-[#FEF3C7] inline px-1 rounded' : 'text-[#5A6478]'}`}>{p.ops === 0 ? 'Sin operaciones' : `${p.ops} operaciones`}</p>
              </div>
              <button onClick={() => toggleActivo.mutate(p)} className={`w-12 h-6 rounded-full relative transition ${p.activo ? 'bg-[#1E3A5F]' : 'bg-[#CBD5E1]'}`}>
                <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full transition ${p.activo ? 'left-6' : 'left-0.5'}`} />
              </button>
              <span className="text-[11px]">{p.activo ? 'Activa' : 'Inactiva'}</span>
              <button onClick={() => { setEditing(p); setForm({ codigo: p.codigo, nombre: p.nombre, activo: p.activo ?? true }) }} className="px-3 py-1 rounded-lg border text-[12px] bg-white">
                Editar
              </button>
            </div>
          ))}
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 h-fit">
          <h3 className="text-[14px] font-semibold mb-3">{editing ? 'Editar prenda' : 'Nueva prenda'}</h3>
          <form onSubmit={(e) => { e.preventDefault(); saveMutation.mutate() }} className="space-y-3">
            <div>
              <label className="text-[12px] font-semibold">Código</label>
              <div className="flex gap-2 mt-1">
                <input value={form.codigo} onChange={(e) => setForm({ ...form, codigo: e.target.value.toUpperCase() })} placeholder="POL-003" className="flex-1 h-9 px-3 rounded-lg border border-[#E2E8F0] text-[13px]" />
                <button type="button" onClick={generarCodigo} className="px-3 h-9 rounded-lg border bg-white text-[12px]">
                  Generar
                </button>
              </div>
            </div>
            <div>
              <label className="text-[12px] font-semibold">Nombre</label>
              <input value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} placeholder="Ej.: Polo Cuello Redondo M/C" className={`mt-1 w-full h-9 px-3 rounded-lg border text-[13px] ${error ? 'border-[#B91C1C]' : 'border-[#E2E8F0]'}`} />
              {error && <p className="text-[11px] text-[#B91C1C] mt-1">⦿ {error}</p>}
            </div>
            <label className="flex items-center gap-2 text-[12px]">
              <input type="checkbox" checked={form.activo} onChange={(e) => setForm({ ...form, activo: e.target.checked })} /> Activa desde el inicio
            </label>
            <div className="flex gap-2 pt-2">
              <button type="submit" className="flex-1 h-9 rounded-lg bg-[#1E3A5F] text-white text-[13px] font-semibold">{editing ? 'Guardar' : 'Crear prenda'}</button>
              <button type="button" onClick={() => { setEditing(null); setForm({ codigo: '', nombre: '', activo: true }); setError('') }} className="px-4 h-9 rounded-lg border bg-white text-[13px]">
                Cancelar
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
