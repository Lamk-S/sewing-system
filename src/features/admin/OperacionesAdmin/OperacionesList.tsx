import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../../../shared/lib/supabase'
import type { Tables } from '../../../types/supabase'

type PrendaRow = Tables<'prendas'>
type OperacionRow = Tables<'operaciones'>

type PrendaConteo = PrendaRow & { opsCount: number }

interface EditForm {
  precio_fijo: string
  tiempo_estimado_minutos: string
}
interface NewForm {
  nombre: string
  precio_fijo: string
  tiempo_estimado_minutos: string
}

export default function OperacionesList() {
  const qc = useQueryClient()
  const [selectedPrenda, setSelectedPrenda] = useState<PrendaConteo | null>(null)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [editForm, setEditForm] = useState<EditForm>({ precio_fijo: '', tiempo_estimado_minutos: '' })
  const [newOpen, setNewOpen] = useState<boolean>(false)
  const [newForm, setNewForm] = useState<NewForm>({ nombre: '', precio_fijo: '', tiempo_estimado_minutos: '' })

  const { data: prendas } = useQuery({
    queryKey: ['prendas-ops'],
    queryFn: async (): Promise<PrendaConteo[]> => {
      const { data: prendasData } = await supabase.from('prendas').select('*').order('codigo').returns<PrendaRow[]>()
      const { data: opsAll } = await supabase.from('operaciones').select('prenda_id').returns<{ prenda_id: number }[]>()
      const counts = (opsAll ?? []).reduce<Record<number, number>>((acc, cur) => {
        acc[cur.prenda_id] = (acc[cur.prenda_id] ?? 0) + 1
        return acc
      }, {})
      const list = (prendasData ?? []).map((p) => ({ ...p, opsCount: counts[p.id] ?? 0 }))
      if (!selectedPrenda && list[0]) setSelectedPrenda(list[0])
      return list
    },
  })

  const { data: ops } = useQuery({
    queryKey: ['operaciones', selectedPrenda?.id],
    enabled: !!selectedPrenda?.id,
    queryFn: async (): Promise<OperacionRow[]> => {
      const { data } = await supabase.from('operaciones').select('*').eq('prenda_id', selectedPrenda!.id).order('id').returns<OperacionRow[]>()
      return data ?? []
    },
  })

  const toggleActivo = useMutation({
    mutationFn: async (o: OperacionRow) => {
      const { error } = await supabase.from('operaciones').update({ activo: !o.activo }).eq('id', o.id)
      if (error) throw error
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['operaciones'] })
      qc.invalidateQueries({ queryKey: ['prendas-ops'] })
    },
  })

  const saveEdit = async (id: number) => {
    const precio = parseFloat(editForm.precio_fijo)
    const minutos = parseFloat(editForm.tiempo_estimado_minutos)
    if (!(precio > 0) || !(minutos >= 0)) {
      alert('Precio >0 y minutos >=0')
      return
    }
    const { error } = await supabase.from('operaciones').update({ precio_fijo: precio, tiempo_estimado_minutos: minutos }).eq('id', id)
    if (error) {
      alert(error.message)
      return
    }
    setEditingId(null)
    qc.invalidateQueries({ queryKey: ['operaciones'] })
  }

  const createOp = async () => {
    if (!selectedPrenda) return
    if (!newForm.nombre.trim() || !(parseFloat(newForm.precio_fijo) > 0)) {
      alert('Nombre y precio requerido')
      return
    }
    const { error } = await supabase.from('operaciones').insert({
      prenda_id: selectedPrenda.id,
      nombre: newForm.nombre,
      precio_fijo: parseFloat(newForm.precio_fijo),
      tiempo_estimado_minutos: parseFloat(newForm.tiempo_estimado_minutos) || 0,
    })
    if (error) {
      alert(error.message)
      return
    }
    setNewOpen(false)
    setNewForm({ nombre: '', precio_fijo: '', tiempo_estimado_minutos: '' })
    qc.invalidateQueries({ queryKey: ['operaciones'] })
    qc.invalidateQueries({ queryKey: ['prendas-ops'] })
  }

  return (
    <div className="mx-auto max-w-7xl px-4 lg:px-8 py-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-[22px] font-semibold">Operaciones</h1>
          <p className="text-[12px] text-[#5A6478]">Cada operación pertenece a una prenda y tiene un precio fijo por pieza.</p>
        </div>
        <button onClick={() => setNewOpen(true)} className="h-9 px-4 rounded-lg bg-[#1E3A5F] text-white text-[13px]">
          + Nueva operación
        </button>
      </div>

      <div className="mt-4 grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-6">
        <div className="space-y-2">
          <h3 className="text-[12px] font-mono uppercase text-[#5A6478]">Prenda</h3>
          {(prendas ?? []).map((p) => (
            <button
              key={p.id}
              onClick={() => setSelectedPrenda(p)}
              className={`w-full text-left p-3 rounded-lg border flex gap-2 ${selectedPrenda?.id === p.id ? 'bg-[#F0F4F9] border-[#1E3A5F]' : 'bg-white border-[#E2E8F0]'}`}
            >
              <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-[#F1F5F9] border h-fit">{p.codigo}</span>
              <div className="flex-1">
                <p className="text-[13px] font-medium leading-tight">{p.nombre}</p>
                <p className="text-[11px] text-[#5A6478]">
                  {p.opsCount} ops{' '}
                  {p.opsCount === 0 && (
                    <span className="ml-1 px-1.5 py-0.5 rounded-full border border-dashed border-[#E3B23C] text-[#B45309]">Sin operaciones</span>
                  )}
                </p>
              </div>
            </button>
          ))}
        </div>

        <div className="bg-white rounded-xl border border-[#E2E8F0]">
          <div className="px-5 py-3 border-b flex items-center justify-between">
            <h3 className="text-[14px] font-semibold">
              {selectedPrenda?.nombre} <span className="text-[11px] font-mono text-[#5A6478]">{selectedPrenda?.codigo}</span>
            </h3>
            <span className="text-[11px] text-[#5A6478]">{(ops ?? []).length} operaciones</span>
          </div>

          {newOpen && (
            <div className="px-5 py-3 border-b bg-[#F8FAFC] grid grid-cols-[1fr_100px_100px_100px] gap-2 items-end">
              <div>
                <label className="text-[11px]">Nombre</label>
                <input value={newForm.nombre} onChange={(e) => setNewForm({ ...newForm, nombre: e.target.value })} className="w-full h-8 px-2 rounded border text-[13px]" />
              </div>
              <div>
                <label className="text-[11px]">Precio</label>
                <input type="number" step="0.01" value={newForm.precio_fijo} onChange={(e) => setNewForm({ ...newForm, precio_fijo: e.target.value })} className="w-full h-8 px-2 rounded border text-[13px]" />
              </div>
              <div>
                <label className="text-[11px]">Minutos</label>
                <input type="number" step="0.1" value={newForm.tiempo_estimado_minutos} onChange={(e) => setNewForm({ ...newForm, tiempo_estimado_minutos: e.target.value })} className="w-full h-8 px-2 rounded border text-[13px]" />
              </div>
              <div className="flex gap-1">
                <button onClick={createOp} className="h-8 px-3 rounded bg-[#1E3A5F] text-white text-[12px]">
                  Crear
                </button>
                <button onClick={() => setNewOpen(false)} className="h-8 px-3 rounded border bg-white text-[12px]">
                  Cancelar
                </button>
              </div>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-[13px]">
              <thead className="text-[11px] font-mono text-[#5A6478] uppercase border-b">
                <tr>
                  <th className="text-left px-5 py-2">Operación</th>
                  <th className="text-right">Precio por pieza</th>
                  <th className="text-right">Minutos</th>
                  <th className="text-right">$ por minuto</th>
                  <th className="text-right">Estado</th>
                  <th className="text-right pr-5"></th>
                </tr>
              </thead>
              <tbody>
                {(ops ?? []).map((o) => {
                  const porMin = o.tiempo_estimado_minutos > 0 ? (Number(o.precio_fijo) / Number(o.tiempo_estimado_minutos)).toFixed(2) : '—'
                  const isEditing = editingId === o.id
                  return (
                    <tr key={o.id} className="border-b last:border-0">
                      <td className="px-5 py-2.5 font-medium">{o.nombre}</td>
                      <td className="text-right">
                        {isEditing ? (
                          <input value={editForm.precio_fijo} onChange={(e) => setEditForm({ ...editForm, precio_fijo: e.target.value })} className="w-20 h-8 px-2 rounded border text-right" />
                        ) : (
                          <span className="font-mono">${Number(o.precio_fijo).toFixed(2)}</span>
                        )}
                      </td>
                      <td className="text-right">
                        {isEditing ? (
                          <input value={editForm.tiempo_estimado_minutos} onChange={(e) => setEditForm({ ...editForm, tiempo_estimado_minutos: e.target.value })} className="w-16 h-8 px-2 rounded border text-right" />
                        ) : (
                          <span className="font-mono">{Number(o.tiempo_estimado_minutos).toFixed(1)}</span>
                        )}
                      </td>
                      <td className="text-right font-mono text-[#5A6478]">${porMin}</td>
                      <td className="text-right">
                        <span className={`px-2 py-1 rounded-full text-[11px] border ${o.activo ? 'bg-[#D1FAE5] border-[#6EE7B7] text-[#047857]' : 'bg-[#F1F5F9] border-[#E2E8F0]'}`}>{o.activo ? 'Activa' : 'Inactiva'}</span>
                      </td>
                      <td className="text-right pr-5">
                        {isEditing ? (
                          <span className="flex justify-end gap-1">
                            <button onClick={() => saveEdit(o.id)} className="px-3 py-1 rounded bg-[#1E3A5F] text-white text-[12px]">
                              Guardar
                            </button>
                            <button onClick={() => setEditingId(null)} className="px-3 py-1 rounded border bg-white text-[12px]">
                              Cancelar
                            </button>
                          </span>
                        ) : (
                          <span className="flex justify-end gap-1">
                            <button
                              onClick={() => {
                                setEditingId(o.id)
                                setEditForm({ precio_fijo: String(o.precio_fijo), tiempo_estimado_minutos: String(o.tiempo_estimado_minutos) })
                              }}
                              className="px-3 py-1 rounded border bg-white text-[12px]"
                            >
                              Editar
                            </button>
                            <button onClick={() => toggleActivo.mutate(o)} className="px-3 py-1 rounded border bg-white text-[12px]">
                              {o.activo ? 'Desactivar' : 'Activar'}
                            </button>
                          </span>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}
