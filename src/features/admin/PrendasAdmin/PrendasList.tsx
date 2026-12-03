import { useState, useMemo } from 'react'
import { useAdmin } from '../../../shared/hooks/useAdmin'
import { DataTable, type ColumnDef } from '../../../shared/components/ui/DataTable'
import { PrendaForm } from './PrendaForm'
import { ConfirmDialog } from '../../../shared/components/ui/ConfirmDialog'
import { Plus, Edit, Power, PowerOff, Search, Filter, Shirt, Package } from 'lucide-react'
import { Badge } from '../../../shared/components/ui/badge'
import type { Database } from '../../../types/supabase'
type Prenda = Database['public']['Tables']['prendas']['Row']
type EstadoFiltro = 'todos' | 'activos' | 'inactivos'
export default function PrendasList() {
  const { prendas, updatePrenda } = useAdmin()
  const [editing, setEditing]=useState<Prenda|null>(null); const [showForm,setShowForm]=useState(false); const [confirm,setConfirm]=useState<{open:boolean; prenda:Prenda|null}>({open:false,prenda:null}); const [isToggling,setIsToggling]=useState(false)
  const [filtroEstado,setFiltroEstado]=useState<EstadoFiltro>('todos'); const [search,setSearch]=useState('')
  const filtered = useMemo(()=>{ let l=[...prendas]; if(filtroEstado==='activos') l=l.filter(p=>p.activo); if(filtroEstado==='inactivos') l=l.filter(p=>!p.activo); if(search){ const s=search.toLowerCase(); l=l.filter(p=>p.nombre.toLowerCase().includes(s)||p.codigo.toLowerCase().includes(s)) } return l },[prendas,filtroEstado,search])
  const handleToggle=(p:Prenda)=>setConfirm({open:true,prenda:p}); const handleConfirm=async()=>{ if(!confirm.prenda) return; setIsToggling(true); try{ await updatePrenda({id:confirm.prenda.id,updates:{activo:!confirm.prenda.activo}}); setConfirm({open:false,prenda:null}) } finally{ setIsToggling(false) } }
  const columns: ColumnDef<Prenda>[]=[
    {header:'Código',accessorKey:'codigo',cell:(p)=><span className="font-mono font-bold text-[13px] bg-slate-50 border border-slate-200 px-2.5 py-1 rounded-full">{p.codigo}</span>},
    {header:'Nombre',accessorKey:'nombre',cell:(p)=><div className="flex items-center gap-2"><div className="w-8 h-8 rounded-lg bg-[#1E3A5F]/10 flex items-center justify-center shrink-0"><Shirt size={14} className="text-[#1E3A5F]"/></div><span className={`font-medium text-[13px] ${p.activo?'text-slate-900':'line-through text-slate-400'}`}>{p.nombre}</span></div>},
    {header:'Estado',accessorKey:'activo',cell:(p)=><Badge className={`${p.activo?'bg-emerald-50 text-emerald-700 border-emerald-200':'bg-slate-100 text-slate-500 border-slate-200'} border text-[11px] font-medium`}>{p.activo?'Activo':'Inactivo'}</Badge>},
    {header:'Acciones',accessorKey:'id',sortable:false,cell:(p)=><div className="flex gap-1"><button onClick={()=>{setEditing(p); setShowForm(true)}} className="min-h-10 min-w-10 p-2 text-slate-600 hover:text-[#1E3A5F] hover:bg-slate-50 rounded-lg border border-transparent hover:border-slate-200 transition-colors" aria-label={`Editar ${p.nombre}`}><Edit size={16}/></button><button onClick={()=>handleToggle(p)} className={`min-h-10 min-w-10 p-2 rounded-lg border transition-colors ${p.activo?'text-amber-600 hover:bg-amber-50 border-transparent hover:border-amber-200':'text-emerald-600 hover:bg-emerald-50 border-transparent hover:border-emerald-200'}`} aria-label={p.activo?'Desactivar':'Activar'}>{p.activo?<PowerOff size={16}/>:<Power size={16}/>}</button></div>},
  ]
  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="flex flex-wrap gap-4 items-end">
            <div className="flex flex-col gap-1.5 min-w-35"><label htmlFor="filtroEstadoPrenda" className="text-[11px] font-semibold text-slate-700 flex items-center gap-1"><Filter size={11}/>Estado</label><select id="filtroEstadoPrenda" value={filtroEstado} onChange={e=>setFiltroEstado(e.target.value as EstadoFiltro)} className="min-h-11 w-full border border-slate-200 rounded-lg px-3 text-[13px] bg-white focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F] outline-none"><option value="todos">Todos</option><option value="activos">Activos</option><option value="inactivos">Inactivos</option></select></div>
            <div className="flex flex-col gap-1.5 min-w-50"><label htmlFor="searchPrenda" className="text-[11px] font-semibold text-slate-700 flex items-center gap-1"><Search size={11}/>Buscar</label><input id="searchPrenda" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Nombre o código" className="min-h-11 w-full border border-slate-200 rounded-lg px-3 text-[13px] bg-white focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F] outline-none placeholder:text-slate-400"/></div>
            <Badge variant="secondary" className="min-h-11 flex items-center px-3.5 rounded-full border border-slate-200 bg-slate-50 text-[12px] font-medium"><Package size={12} className="mr-1.5"/>{filtered.length} resultados</Badge>
          </div>
          <button onClick={()=>{setEditing(null); setShowForm(true)}} className="min-h-11 bg-[#1E3A5F] hover:bg-[#1E3A5F]/90 text-white px-5 rounded-lg text-[13px] font-semibold flex items-center gap-2 shadow-sm transition-colors self-start lg:self-auto"><Plus size={16}/>Nueva Prenda</button>
        </div>
      </div>
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
        <DataTable columns={columns} data={filtered}/>
      </div>
      {showForm&&<PrendaForm prenda={editing} onClose={()=>{setShowForm(false); setEditing(null)}}/>}
      <ConfirmDialog open={confirm.open} onOpenChange={o=>setConfirm({open:o,prenda:o?confirm.prenda:null})} title={`${confirm.prenda?.activo?'Desactivar':'Activar'} prenda`} description={confirm.prenda?`¿Seguro ${confirm.prenda.activo?'desactivar':'activar'} "${confirm.prenda.codigo} - ${confirm.prenda.nombre}"?`:undefined} confirmText={confirm.prenda?.activo?'Desactivar':'Activar'} variant={confirm.prenda?.activo?'warning':'default'} isLoading={isToggling} onConfirm={handleConfirm}/>
    </div>
  )
}
