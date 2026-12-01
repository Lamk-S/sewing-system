import { useState } from 'react'
import { useAdmin } from '../../../shared/hooks/useAdmin'
import { DataTable } from '../../../shared/components/ui/DataTable'
import { OperacionForm } from './OperacionForm'
import { ConfirmDialog } from '../../../shared/components/ui/ConfirmDialog'
import { Plus, Edit, Power, PowerOff } from 'lucide-react'
import type { Database } from '../../../types/supabase'

type Operacion = Database['public']['Tables']['operaciones']['Row']

export default function OperacionesList() {
  const { operaciones, prendas, updateOperacion, loading } = useAdmin()

  const [editingOperacion, setEditingOperacion] = useState<Operacion | null>(null)
  const [showForm, setShowForm] = useState(false)

  const [confirmState, setConfirmState] = useState<{ open: boolean; op: Operacion | null }>({
    open: false,
    op: null,
  })
  const [isToggling, setIsToggling] = useState(false)

  const handleToggleEstado = (op: Operacion) => {
    setConfirmState({ open: true, op })
  }

  const handleConfirmToggle = async () => {
    if (!confirmState.op) return
    setIsToggling(true)
    try {
      await updateOperacion({
        id: confirmState.op.id,
        updates: { activo: !confirmState.op.activo },
      })
      setConfirmState({ open: false, op: null })
    } finally {
      setIsToggling(false)
    }
  }

  const columns = [
    {
      accessorKey: 'nombre',
      header: 'Operación',
      cell: (op: Operacion) => (
        <span className={`font-medium ${op.activo ? 'text-slate-800' : 'text-slate-400 line-through'}`}>{op.nombre}</span>
      ),
    },
    {
      accessorKey: 'prenda_id',
      header: 'Prenda',
      cell: (op: Operacion) => {
        const prenda = prendas.find((p) => p.id === op.prenda_id)
        return prenda ? (
          <span className="text-slate-600 font-medium">
            <span className="text-xs font-mono text-slate-400 mr-1.5">{prenda.codigo}</span>
            {prenda.nombre}
          </span>
        ) : (
          <span className="text-slate-400 italic">Sin asignar</span>
        )
      },
    },
    {
      accessorKey: 'precio_fijo',
      header: 'Precio Fijo',
      cell: (op: Operacion) => <span className="font-bold text-emerald-700 font-mono">${op.precio_fijo.toFixed(2)}</span>,
    },
    {
      accessorKey: 'tiempo_estimado_minutos',
      header: 'Tiempo (min)',
      cell: (op: Operacion) =>
        op.tiempo_estimado_minutos ? (
          <span className="text-slate-600">{op.tiempo_estimado_minutos} min</span>
        ) : (
          <span className="text-slate-400">-</span>
        ),
    },
    {
      accessorKey: 'activo',
      header: 'Estado',
      cell: (op: Operacion) => (
        <span
          className={`px-2.5 py-1 rounded-full text-xs font-medium border ${
            op.activo ? 'bg-emerald-100 text-emerald-800 border-emerald-200' : 'bg-slate-100 text-slate-500 border-slate-200'
          }`}
        >
          {op.activo ? 'Activo' : 'Inactivo'}
        </span>
      ),
    },
    {
      header: 'Acciones',
      cell: (op: Operacion) => (
        <div className="flex items-center gap-1">
          <button
            onClick={() => {
              setEditingOperacion(op)
              setShowForm(true)
            }}
            className="p-2 min-h-11 min-w-11 flex items-center justify-center text-blue-600 hover:bg-blue-50 rounded-md transition-colors focus:ring-2 focus:ring-blue-200 outline-none"
            aria-label={`Editar operación ${op.nombre}`}
            title="Editar"
          >
            <Edit size={18} />
          </button>
          <button
            onClick={() => handleToggleEstado(op)}
            className={`p-2 min-h-11 min-w-11 flex items-center justify-center rounded-md transition-colors focus:ring-2 outline-none ${
              op.activo ? 'text-amber-600 hover:bg-amber-50 focus:ring-amber-200' : 'text-emerald-600 hover:bg-emerald-50 focus:ring-emerald-200'
            }`}
            aria-label={op.activo ? `Desactivar operación ${op.nombre}` : `Activar operación ${op.nombre}`}
            title={op.activo ? 'Desactivar' : 'Activar'}
          >
            {op.activo ? <PowerOff size={18} /> : <Power size={18} />}
          </button>
        </div>
      ),
    },
  ]

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-bold text-slate-800">Catálogo de Operaciones</h2>
        <button
          onClick={() => {
            setEditingOperacion(null)
            setShowForm(true)
          }}
          className="flex items-center gap-2 bg-primary text-primary-foreground px-4 py-2 rounded-lg hover:bg-primary/90 transition-colors shadow-sm text-sm font-medium min-h-11"
          disabled={loading}
        >
          <Plus size={16} />
          Nueva Operación
        </button>
      </div>

      <DataTable columns={columns} data={operaciones} />

      {showForm && (
        <OperacionForm
          operacion={editingOperacion}
          prendas={prendas}
          onClose={() => {
            setShowForm(false)
            setEditingOperacion(null)
          }}
        />
      )}

      <ConfirmDialog
        open={confirmState.open}
        onOpenChange={(open) => setConfirmState({ open, op: open ? confirmState.op : null })}
        title={`${confirmState.op?.activo ? 'Desactivar' : 'Activar'} operación`}
        description={
          confirmState.op ? `¿Estás seguro de ${confirmState.op.activo ? 'desactivar' : 'activar'} la operación "${confirmState.op.nombre}"?` : undefined
        }
        confirmText={confirmState.op?.activo ? 'Desactivar' : 'Activar'}
        variant={confirmState.op?.activo ? 'warning' : 'default'}
        isLoading={isToggling}
        onConfirm={handleConfirmToggle}
      />
    </div>
  )
}
