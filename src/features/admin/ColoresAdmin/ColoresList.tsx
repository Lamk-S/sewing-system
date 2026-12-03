import { useState, useMemo } from 'react'
import { useAdmin } from '../../../shared/hooks/useAdmin'
import { DataTable, type ColumnDef } from '../../../shared/components/ui/DataTable'
import { ColorForm } from './ColorForm'
import { ConfirmDialog } from '../../../shared/components/ui/ConfirmDialog'
import { Plus, Edit, Power, PowerOff, Search, Filter, Palette } from 'lucide-react'
import { Badge } from '../../../shared/components/ui/badge'
import type { Database } from '../../../types/supabase'
type Color = Database['public']['Tables']['colores']['Row']
type EstadoFiltro = 'todos' | 'activos' | 'inactivos'
export default function ColoresList() {
  const { colores, updateColor } = useAdmin()
  const [editing,setEditing]=useState<Color|null>(null); const [showForm,setShowForm]=useState(false); const [confirm,setConfirm]=useState<{open:boolean; color:Color|null}>({open:false,color:null}); const [isToggling,setIsToggling]=useState(false)
  const [filtroEstado,setFiltroEstado]=useState<EstadoFiltro>('todos'); const [search,setSearch]=useState('')
  const filtered=useMemo(()=>{ let l=[...colores]; if(filtroEstado==='activos') l=l.filter(c=>c.activo); if(filtroEstado==='inactivos') l=l.filter(c=>!c.activo); if(search){ const s=search.toLowerCase(); l=l.filter(c=>c.nombre.toLowerCase().includes(s)||(c.codigo_hex||'').toLowerCase().includes(s)) } return l },[colores,filtroEstado,search])
  const handleToggle=(c:Color)=>setConfirm({open:true,color:c}); const handleConfirm=async()=>{ if(!confirm.color) return; setIsToggling(true); try{ await updateColor({id:confirm.color.id,updates:{activo:!confirm.color.activo}}); setConfirm({open:false,color:null}) } finally{ setIsToggling(false) } }
  const columns: ColumnDef<Color>[]=[
    {header:'Nombre',accessorKey:'nombre',cell:(c)=><div className="flex items-center gap-2.5"><div className="w-8 h-8 rounded-lg border border-slate-200 shadow-sm shrink-0" style={{backgroundColor:c.codigo_hex||'#e2e8f0'}}/><span className={`font-medium text-[13px] ${c.activo?'text-slate-900':'line-through text-slate-400'}`}>{c.nombre}</span></div>},
    {header:'HEX',accessorKey:'codigo_hex',cell:(c)=><span className="font-mono text-[12px] uppercase bg-slate-50 border border-slate-200 px-2.5 py-1 rounded-full">{c.codigo_hex||'N/A'}</span>},
    {header:'Estado',accessorKey:'activo',cell:(c)=><Badge className={`${c.activo?'bg-emerald-50 text-emerald-700 border-emerald-200':'bg-slate-100 text-slate-500 border-slate-200'} border text-[11px] font-medium`}>{c.activo?'Activo':'Inactivo'}</Badge>},
    {header:'Acciones',accessorKey:'id',sortable:false,cell:(c)=><div className="flex gap-1"><button onClick={()=>{setEditing(c); setShowForm(true)}} className="min-h-10 min-w-10 p-2 text-slate-600 hover:text-[#1E3A5F] hover:bg-slate-50 rounded-lg border border-transparent hover:border-slate-200 transition-colors"><Edit size={16}/></button><button onClick={()=>handleToggle(c)} className={`min-h-10 min-w-10 p-2 rounded-lg border transition-colors ${c.activo?'text-amber-600 hover:bg-amber-50 hover:border-amber-200 border-transparent':'text-emerald-600 hover:bg-emerald-50 hover:border-emerald-200 border-transparent'}`}>{c.activo?<PowerOff size={16}/>:<Power size={16}/>}</button></div>},
  ]
  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="flex flex-wrap gap-4 items-end">
            <div className="flex flex-col gap-1.5 min-w-35"><label htmlFor="filtroEstadoColor" className="text-[11px] font-semibold text-slate-700 flex items-center gap-1"><Filter size={11}/>Estado</label><select id="filtroEstadoColor" value={filtroEstado} onChange={e=>setFiltroEstado(e.target.value as EstadoFiltro)} className="min-h-11 w-full border border-slate-200 rounded-lg px-3 text-[13px] bg-white focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F] outline-none"><option value="todos">Todos</option><option value="activos">Activos</option><option value="inactivos">Inactivos</option></select></div>
            <div className="flex flex-col gap-1.5 min-w-50"><label htmlFor="searchColor" className="text-[11px] font-semibold text-slate-700 flex items-center gap-1"><Search size={11}/>Buscar</label><input id="searchColor" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Nombre o HEX" className="min-h-11 w-full border border-slate-200 rounded-lg px-3 text-[13px] bg-white focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F] outline-none placeholder:text-slate-400"/></div>
            <Badge variant="secondary" className="min-h-11 flex items-center px-3.5 rounded-full border border-slate-200 bg-slate-50 text-[12px] font-medium"><Palette size={12} className="mr-1.5"/>{filtered.length} resultados</Badge>
          </div>
          <button onClick={()=>{setEditing(null); setShowForm(true)}} className="min-h-11 bg-[#1E3A5F] hover:bg-[#1E3A5F]/90 text-white px-5 rounded-lg text-[13px] font-semibold flex items-center gap-2 shadow-sm transition-colors self-start lg:self-auto"><Plus size={16}/>Nuevo Color</button>
        </div>
      </div>
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
        <DataTable columns={columns} data={filtered}/>
      </div>
      {showForm&&<ColorForm color={editing} onClose={()=>{setShowForm(false); setEditing(null)}}/>}
      <ConfirmDialog open={confirm.open} onOpenChange={o=>setConfirm({open:o,color:o?confirm.color:null})} title={`${confirm.color?.activo?'Desactivar':'Activar'} color`} description={confirm.color?`¿Seguro ${confirm.color.activo?'desactivar':'activar'} "${confirm.color.nombre}"?`:undefined} confirmText={confirm.color?.activo?'Desactivar':'Activar'} variant={confirm.color?.activo?'warning':'default'} isLoading={isToggling} onConfirm={handleConfirm}/>
    </div>
  )
}
