import { useState, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { supabase } from '../../shared/lib/supabase'
import { DataTable, type ColumnDef } from '../../shared/components/ui/DataTable'
import { Badge } from '../../shared/components/ui/badge'
import { History, FileX, Loader2, Filter, Calendar, User, Shirt, DollarSign, AlertTriangle } from 'lucide-react'

type RegistroGlobal = {
  id: number
  cantidad: number | null
  precio_aplicado: number | null
  fecha_trabajo: string | null
  created_at: string | null
  talla: string | null
  lote: string | null
  trabajador_id: string | null
  perfiles: { nombres: string; apellidos: string } | null
  operaciones: { nombre: string; precio_fijo: number; prendas: { nombre: string; codigo: string } | null } | null
  colores: { nombre: string; codigo_hex: string | null } | null
}

type RegistroDisplay = RegistroGlobal & { subtotal: number }

type PerfilOpt = { id: string; nombres: string; apellidos: string }
type PrendaOpt = { id: number; nombre: string; codigo: string }
type AnomaliaFiltro = 'todos' | 'precio_cero' | 'normal'

const LIMIT_REGISTROS = 5000

export default function HistorialGlobal() {
  const [search, setSearch] = useState('')
  const [filtroOperario, setFiltroOperario] = useState('todos')
  const [filtroPrenda, setFiltroPrenda] = useState('todos')
  const [filtroAnomalia, setFiltroAnomalia] = useState<AnomaliaFiltro>('todos')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')

  const { data, isLoading } = useQuery({
    queryKey: ['historial-global-full', fromDate, toDate, filtroOperario],
    queryFn: async () => {
      let q = supabase.from('registros_produccion').select(`id,cantidad,precio_aplicado,fecha_trabajo,created_at,talla,lote,trabajador_id,perfiles(nombres,apellidos),operaciones(nombre,precio_fijo,prendas(nombre,codigo)),colores(nombre,codigo_hex)`).order('created_at',{ascending:false}).limit(LIMIT_REGISTROS)
      if (fromDate) q = q.gte('fecha_trabajo', fromDate)
      if (toDate) q = q.lte('fecha_trabajo', toDate)
      if (filtroOperario!=='todos') q = q.eq('trabajador_id', filtroOperario)
      const { data: regs, error } = await q
      if (error) throw error
      const { data: perfiles } = await supabase.from('perfiles').select('id,nombres,apellidos').eq('rol','trabajador')
      const { data: prendas } = await supabase.from('prendas').select('id,nombre,codigo')
      return { registros: (regs as RegistroGlobal[])||[], perfiles: (perfiles as PerfilOpt[])||[], prendas: (prendas as PrendaOpt[])||[] }
    }
  })

  const registrosFiltrados: RegistroDisplay[] = useMemo(()=>{
    if (!data) return []
    let list: RegistroGlobal[] = [...data.registros]
    if (filtroPrenda!=='todos') list = list.filter(r=>String(r.operaciones?.prendas?.codigo||'')===filtroPrenda || r.operaciones?.prendas?.nombre===filtroPrenda)
    if (filtroAnomalia==='precio_cero') list = list.filter(r=>(Number(r.precio_aplicado)||0)<=0)
    if (filtroAnomalia==='normal') list = list.filter(r=>(Number(r.precio_aplicado)||0)>0)
    if (search) { const s=search.toLowerCase(); list = list.filter(r=>`${r.perfiles?.nombres||''} ${r.perfiles?.apellidos||''} ${r.lote||''} ${r.operaciones?.nombre||''} ${r.operaciones?.prendas?.codigo||''} ${r.colores?.nombre||''}`.toLowerCase().includes(s)) }
    return list.map(r=>({ ...r, subtotal: (Number(r.cantidad)||0)*(Number(r.precio_aplicado)||0) }))
  },[data, search, filtroPrenda, filtroAnomalia])

  const totales = useMemo(()=>{ const piezas=registrosFiltrados.reduce((a,r)=>a+(Number(r.cantidad)||0),0); const importe=registrosFiltrados.reduce((a,r)=>a+r.subtotal,0); return { piezas, importe, count: registrosFiltrados.length } },[registrosFiltrados])

  const columns: ColumnDef<RegistroDisplay>[] = [
    { header:'Fecha/Hora', accessorKey:'created_at', cell:(r)=>{ const dt=r.created_at?new Date(r.created_at):null; return <span className="text-[12px] font-medium text-slate-600 whitespace-nowrap">{dt?dt.toLocaleString('es-PE',{timeZone:'America/Lima',dateStyle:'short',timeStyle:'short'}):'-'}</span> } },
    { header:'Trabajador', accessorKey:'perfiles.nombres', cell:(r)=><span className="font-semibold text-slate-900 text-[13px] whitespace-nowrap">{r.perfiles?.nombres} {r.perfiles?.apellidos}</span> },
    { header:'Prenda', accessorKey:'operaciones.prendas.codigo', cell:(r)=>r.operaciones?.prendas?<Badge variant="secondary" className="font-mono text-[11px] border border-slate-200 bg-slate-50">{r.operaciones.prendas.codigo}</Badge>:<span className="text-slate-400">-</span> },
    { header:'Lote/OP', accessorKey:'lote', cell:(r)=><span className="font-mono text-[12px] text-slate-600 bg-slate-50 px-2 py-1 rounded border border-slate-200 whitespace-nowrap">{r.lote||'-'}</span> },
    { header:'Operación', accessorKey:'operaciones.nombre', cell:(r)=>{ const anom=(Number(r.precio_aplicado)||0)<=0; return <div className="flex items-center gap-2 min-w-40"><span className={`text-[13px] ${anom?'text-red-600 font-medium':''}`}>{r.operaciones?.nombre||<span className="line-through text-red-500">Eliminada</span>}</span>{anom&&<Badge variant="destructive" className="text-[9px] whitespace-nowrap">Sin tarifa</Badge>}</div> } },
    { header:'Color/Talla', accessorKey:'colores.nombre', cell:(r)=><div className="flex items-center gap-1.5 min-w-32.5">{r.colores?.codigo_hex&&<div className="w-3 h-3 rounded-full border shadow-sm shrink-0" style={{backgroundColor:r.colores.codigo_hex}}/>}<span className="text-[12px] text-slate-700 truncate">{r.colores?.nombre||'-'} {r.talla?`/ ${r.talla}`:''}</span></div> },
    { header:'Cant.', accessorKey:'cantidad', cell:(r)=><span className="font-bold font-mono text-slate-900 text-[13px]">{r.cantidad}</span> },
    { header:'Tarifa', accessorKey:'precio_aplicado', cell:(r)=><span className="font-mono text-[12px] text-slate-600">${(Number(r.precio_aplicado)||0).toFixed(2)}</span> },
    { header:'Subtotal', accessorKey:'subtotal', cell:(r)=>{ return <span className="font-bold font-mono text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full text-[12px] border border-emerald-100 whitespace-nowrap">${r.subtotal.toFixed(2)}</span> } },
  ]

  if (isLoading) return <div className="flex flex-col items-center py-20 text-slate-500"><Loader2 className="animate-spin mb-3" size={32}/><span className="text-[13px]">Cargando historial...</span></div>
  if (!data || data.registros.length===0) return <div className="p-16 text-center bg-white rounded-xl border border-slate-200 shadow-sm"><FileX size={48} className="mx-auto mb-4 text-slate-300"/><p className="font-bold text-slate-700">Historial vacío</p><p className="text-[13px] text-slate-500 mt-1">No hay registros en el período seleccionado.</p></div>

  const isLimitReached = data.registros.length >= LIMIT_REGISTROS

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 overflow-visible">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0">
              <Filter size={14} className="text-slate-700"/>
            </div>
            <h3 className="font-semibold text-[13px] text-slate-900 whitespace-nowrap">Filtros Combinables</h3>
          </div>
          <Badge variant="secondary" className="text-[11px] font-medium border border-slate-200 bg-slate-50 px-3 py-1.5 rounded-full whitespace-nowrap self-start sm:self-auto">
            {totales.count} registros • {totales.piezas} pzas • ${totales.importe.toFixed(2)}
          </Badge>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
          <div className="flex flex-col gap-1.5 min-w-0 xl:col-span-1">
            <label htmlFor="searchHistorial" className="text-[11px] font-semibold text-slate-700">Búsqueda</label>
            <input id="searchHistorial" placeholder="Operario, lote, operación, código" value={search} onChange={e=>setSearch(e.target.value)} className="min-h-11 min-w-0 w-full border border-slate-200 rounded-lg px-3 text-[13px] bg-white focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F] outline-none placeholder:text-slate-400"/>
          </div>

          <div className="flex flex-col gap-1.5 min-w-0">
            <label htmlFor="filtroOperarioHist" className="text-[11px] font-semibold text-slate-700 flex items-center gap-1"><User size={11}/>Operario</label>
            <select id="filtroOperarioHist" value={filtroOperario} onChange={e=>setFiltroOperario(e.target.value)} className="min-h-11 min-w-0 w-full border border-slate-200 rounded-lg px-2.5 text-[13px] bg-white focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F] outline-none">
              <option value="todos">Todos</option>
              {data.perfiles.map(p=><option key={p.id} value={p.id}>{p.nombres} {p.apellidos}</option>)}
            </select>
          </div>

          <div className="flex flex-col gap-1.5 min-w-0">
            <label htmlFor="filtroPrendaHist" className="text-[11px] font-semibold text-slate-700 flex items-center gap-1"><Shirt size={11}/>Prenda</label>
            <select id="filtroPrendaHist" value={filtroPrenda} onChange={e=>setFiltroPrenda(e.target.value)} className="min-h-11 min-w-0 w-full border border-slate-200 rounded-lg px-2.5 text-[13px] bg-white focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F] outline-none">
              <option value="todos">Todas</option>
              {data.prendas.map(pr=><option key={pr.id} value={pr.codigo}>{pr.codigo} - {pr.nombre}</option>)}
            </select>
          </div>

          <div className="flex flex-col gap-1.5 min-w-0">
            <label htmlFor="filtroAnomaliaHist" className="text-[11px] font-semibold text-slate-700 flex items-center gap-1"><DollarSign size={11}/>Tarifa</label>
            <select id="filtroAnomaliaHist" value={filtroAnomalia} onChange={e=>setFiltroAnomalia(e.target.value as AnomaliaFiltro)} className="min-h-11 min-w-0 w-full border border-slate-200 rounded-lg px-2.5 text-[13px] bg-white focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F] outline-none">
              <option value="todos">Todos</option>
              <option value="precio_cero">Sin tarifa asignada</option>
              <option value="normal">Con tarifa</option>
            </select>
          </div>

          <div className="flex flex-col gap-1.5 min-w-0">
            <label htmlFor="fromHist" className="text-[11px] font-semibold text-slate-700 flex items-center gap-1"><Calendar size={11}/>Desde</label>
            <input id="fromHist" type="date" value={fromDate} onChange={e=>setFromDate(e.target.value)} className="min-h-11 min-w-0 w-full border border-slate-200 rounded-lg px-2.5 text-[13px] bg-white focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F] outline-none"/>
          </div>

          <div className="flex flex-col gap-1.5 min-w-0">
            <label htmlFor="toHist" className="text-[11px] font-semibold text-slate-700">Hasta</label>
            <input id="toHist" type="date" value={toDate} onChange={e=>setToDate(e.target.value)} className="min-h-11 min-w-0 w-full border border-slate-200 rounded-lg px-2.5 text-[13px] bg-white focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F] outline-none"/>
          </div>
        </div>

        {isLimitReached && (
          <div className="mt-4 p-3 bg-amber-50 border border-amber-200 rounded-lg flex items-start gap-2.5 text-amber-800">
            <AlertTriangle size={16} className="shrink-0 mt-0.5" />
            <p className="text-[12px] leading-snug">Se alcanzó el límite de {LIMIT_REGISTROS} registros. Refina por fechas u operario para una liquidación completa. La exportación Excel usa los datos filtrados actualmente.</p>
          </div>
        )}
      </div>
      
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-white border border-slate-200 shadow-sm flex items-center justify-center shrink-0"><History size={14} className="text-slate-700"/></div>
          <h3 className="font-semibold text-[13px] text-slate-900">Últimos Registros</h3>
          <span className="text-[11px] text-slate-500 ml-auto hidden sm:block">Tarifa congelada al momento del registro</span>
        </div>
        <div className="p-4">
          <DataTable data={registrosFiltrados} columns={columns} hideSearch pageSize={10}/>
        </div>
      </div>
    </div>
  )
}
