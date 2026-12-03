import { useState, useMemo } from 'react'
import { useAdmin } from '../../../shared/hooks/useAdmin'
import { DataTable, type ColumnDef } from '../../../shared/components/ui/DataTable'
import { OperacionForm } from './OperacionForm'
import { ConfirmDialog } from '../../../shared/components/ui/ConfirmDialog'
import { Plus, Edit, Power, PowerOff, Search, Filter, Scissors, Shirt } from 'lucide-react'
import { Badge } from '../../../shared/components/ui/badge'
import type { Database } from '../../../types/supabase'

type Operacion = Database['public']['Tables']['operaciones']['Row']
type PrendaRow = Database['public']['Tables']['prendas']['Row']
type EstadoFiltro = 'todos' | 'activos' | 'inactivos'

export default function OperacionesList() {
  const { operaciones, prendas, updateOperacion } = useAdmin()
  const [editing, setEditing] = useState<Operacion | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [confirm, setConfirm] = useState<{ open: boolean; op: Operacion | null }>({ open: false, op: null })
  const [isToggling, setIsToggling] = useState(false)
  const [filtroPrenda, setFiltroPrenda] = useState<string>('todas')
  const [filtroEstado, setFiltroEstado] = useState<EstadoFiltro>('todos')
  const [search, setSearch] = useState<string>('')

  const filtered = useMemo(() => {
    let list: Operacion[] = [...operaciones]
    if (filtroPrenda !== 'todas') {
      list = list.filter((o) => String(o.prenda_id) === filtroPrenda)
    }
    if (filtroEstado === 'activos') list = list.filter((o) => o.activo)
    if (filtroEstado === 'inactivos') list = list.filter((o) => !o.activo)
    if (search) {
      const s = search.toLowerCase()
      list = list.filter((o) => o.nombre.toLowerCase().includes(s))
    }
    return list
  }, [operaciones, filtroPrenda, filtroEstado, search])

  const handleToggle = (op: Operacion) => setConfirm({ open: true, op })
  const handleConfirm = async () => {
    if (!confirm.op) return
    setIsToggling(true)
    try {
      await updateOperacion({ id: confirm.op.id, updates: { activo: !confirm.op.activo } })
      setConfirm({ open: false, op: null })
    } finally {
      setIsToggling(false)
    }
  }

  const columns: ColumnDef<Operacion>[] = [
    {
      header: 'Operación',
      accessorKey: 'nombre',
      cell: (op) => (
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0">
            <Scissors size={14} className="text-slate-600" />
          </div>
          <span className={`font-medium text-[13px] ${op.activo ? 'text-slate-900' : 'text-slate-400 line-through'}`}>{op.nombre}</span>
        </div>
      ),
    },
    {
      header: 'Prenda',
      accessorKey: 'prenda_id',
      cell: (op) => {
        const prendaEncontrada = (prendas as PrendaRow[]).find((x) => x.id === op.prenda_id)
        return prendaEncontrada ? (
          <span className="text-slate-700 font-medium text-[12px] flex items-center gap-1.5">
            <span className="font-mono text-[11px] bg-slate-50 border border-slate-200 px-2 py-0.5 rounded-full">{prendaEncontrada.codigo}</span>
            {prendaEncontrada.nombre}
          </span>
        ) : (
          <span className="italic text-slate-400 text-[12px]">Sin asignar</span>
        )
      },
    },
    {
      header: 'Tarifa',
      accessorKey: 'precio_fijo',
      cell: (op) => (
        <span className="font-bold text-emerald-700 font-mono text-[13px] bg-emerald-50 border border-emerald-100 px-2.5 py-1 rounded-full">
          ${Number(op.precio_fijo).toFixed(2)}
        </span>
      ),
    },
    {
      header: 'Tiempo',
      accessorKey: 'tiempo_estimado_minutos',
      cell: (op) =>
        op.tiempo_estimado_minutos ? (
          <span className="text-[12px] text-slate-600 bg-slate-50 border border-slate-200 px-2 py-1 rounded-full">
            {op.tiempo_estimado_minutos} min
          </span>
        ) : (
          <span className="text-slate-400 text-[12px]">-</span>
        ),
    },
    {
      header: 'Estado',
      accessorKey: 'activo',
      cell: (op) => (
        <Badge className={`${op.activo ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-100 text-slate-500 border-slate-200'} border text-[11px] font-medium`}>
          {op.activo ? 'Activo' : 'Inactivo'}
        </Badge>
      ),
    },
    {
      header: 'Acciones',
      accessorKey: 'id',
      sortable: false,
      cell: (op) => (
        <div className="flex gap-1">
          <button
            onClick={() => {
              setEditing(op)
              setShowForm(true)
            }}
            className="min-h-10 min-w-10 p-2 text-slate-600 hover:text-[#1E3A5F] hover:bg-slate-50 rounded-lg border border-transparent hover:border-slate-200 transition-colors"
            aria-label={`Editar ${op.nombre}`}
          >
            <Edit size={16} />
          </button>
          <button
            onClick={() => handleToggle(op)}
            className={`min-h-10 min-w-10 p-2 rounded-lg border transition-colors ${op.activo ? 'text-amber-600 hover:bg-amber-50 hover:border-amber-200 border-transparent' : 'text-emerald-600 hover:bg-emerald-50 hover:border-emerald-200 border-transparent'}`}
            aria-label={op.activo ? 'Desactivar' : 'Activar'}
          >
            {op.activo ? <PowerOff size={16} /> : <Power size={16} />}
          </button>
        </div>
      ),
    },
  ]

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
        <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 flex-1">
            <div className="flex flex-col gap-1.5 min-w-0">
              <label htmlFor="filtroPrendaOperacion" className="text-[11px] font-semibold text-slate-700 flex items-center gap-1">
                <Shirt size={11} />
                Filtrar por prenda
              </label>
              <select
                id="filtroPrendaOperacion"
                value={filtroPrenda}
                onChange={(e) => setFiltroPrenda(e.target.value)}
                className="min-h-11 w-full border border-slate-200 rounded-lg px-3 text-[13px] bg-white focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F] outline-none"
              >
                <option value="todas">Todas las prendas</option>
                {(prendas as PrendaRow[]).map((prenda) => (
                  <option key={prenda.id} value={String(prenda.id)}>
                    {prenda.codigo} - {prenda.nombre}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5 min-w-0">
              <label htmlFor="filtroEstadoOp" className="text-[11px] font-semibold text-slate-700 flex items-center gap-1">
                <Filter size={11} />
                Estado
              </label>
              <select
                id="filtroEstadoOp"
                value={filtroEstado}
                onChange={(e) => setFiltroEstado(e.target.value as EstadoFiltro)}
                className="min-h-11 w-full border border-slate-200 rounded-lg px-3 text-[13px] bg-white focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F] outline-none"
              >
                <option value="todos">Todos</option>
                <option value="activos">Activos</option>
                <option value="inactivos">Inactivos</option>
              </select>
            </div>

            <div className="flex flex-col gap-1.5 min-w-0">
              <label htmlFor="searchOp" className="text-[11px] font-semibold text-slate-700 flex items-center gap-1">
                <Search size={11} />
                Buscar
              </label>
              <div className="flex gap-2">
                <input
                  id="searchOp"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Nombre operación"
                  className="min-h-11 flex-1 min-w-0 border border-slate-200 rounded-lg px-3 text-[13px] bg-white focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F] outline-none placeholder:text-slate-400"
                />
                <Badge variant="secondary" className="min-h-11 flex items-center px-3.5 rounded-full border border-slate-200 bg-slate-50 text-[12px] font-medium shrink-0">
                  {filtered.length} resultados
                </Badge>
              </div>
            </div>
          </div>

          <button
            onClick={() => {
              setEditing(null)
              setShowForm(true)
            }}
            className="min-h-11 bg-[#1E3A5F] hover:bg-[#1E3A5F]/90 text-white px-5 rounded-lg text-[13px] font-semibold flex items-center gap-2 shadow-sm transition-colors self-start xl:self-auto whitespace-nowrap"
          >
            <Plus size={16} />
            Nueva Operación
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
        <DataTable columns={columns} data={filtered} pageSize={25} />
      </div>

      {showForm && <OperacionForm operacion={editing} prendas={prendas as PrendaRow[]} onClose={() => { setShowForm(false); setEditing(null) }} />}
      <ConfirmDialog
        open={confirm.open}
        onOpenChange={(o) => setConfirm({ open: o, op: o ? confirm.op : null })}
        title={`${confirm.op?.activo ? 'Desactivar' : 'Activar'} operación`}
        description={confirm.op ? `¿Seguro ${confirm.op.activo ? 'desactivar' : 'activar'} "${confirm.op.nombre}"?` : undefined}
        confirmText={confirm.op?.activo ? 'Desactivar' : 'Activar'}
        variant={confirm.op?.activo ? 'warning' : 'default'}
        isLoading={isToggling}
        onConfirm={handleConfirm}
      />
    </div>
  )
}
