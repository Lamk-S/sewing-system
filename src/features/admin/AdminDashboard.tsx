import { useState, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { supabase } from '../../shared/lib/supabase'
import PrendasList from './PrendasAdmin/PrendasList'
import ColoresList from './ColoresAdmin/ColoresList'
import OperacionesList from './OperacionesAdmin/OperacionesList'
import HistorialGlobal from './HistorialGlobal'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../shared/components/ui/tabs'
import { Users, LayoutDashboard, Calendar as CalIcon, FileSpreadsheet, FileText, AlertCircle, History, Shirt, Scissors, Palette, Loader2, DollarSign, Package, Clock, TrendingUp, AlertTriangle, Filter, X, ShieldCheck } from 'lucide-react'
import { exportToPDF } from '../../shared/lib/exportUtils'
import { exportLiquidacionExcel, type DetalleProduccionRow, type ResumenLiquidacionRow } from './utils/exportLiquidacionExcel'
import { toast } from 'sonner'
import { Badge } from '../../shared/components/ui/badge'
import { usePersistentTab } from '../../shared/hooks/usePersistentTab'

type PerfilTrabajador = { id: string; nombres: string; apellidos: string; rol: string }
type TurnoConPerfil = { id: number; trabajador_id: string; fecha: string | null; hora_inicio: string; hora_fin: string | null; total_horas: number | null; estado: string | null; es_anomalo: boolean | null; perfiles: { nombres: string; apellidos: string } | null }
type RegistroConRelaciones = { id: number; cantidad: number | null; precio_aplicado: number | null; fecha_trabajo: string | null; created_at: string | null; talla: string | null; lote: string | null; trabajador_id: string | null; perfiles: { nombres: string; apellidos: string } | null; operaciones: { nombre: string; prendas: { codigo: string; nombre: string } | null } | null; colores: { nombre: string } | null }

const LIMIT_ADMIN = 5000
const getLocalFormattedDate = (date: Date) => date.toLocaleDateString('en-CA', { timeZone: 'America/Lima' })
const formatDisplayDate = (isoDate: string) => {
  if (!isoDate) return ''
  try {
    const d = new Date(isoDate + 'T12:00:00')
    return d.toLocaleDateString('es-PE', { day: '2-digit', month: 'short', year: 'numeric' })
  } catch { return isoDate }
}
const obtenerInicioSemana = (d: Date) => { const day = d.getDay(); const diff = d.getDate() - day + (day===0?-6:1); const nd = new Date(d.getTime()); nd.setDate(diff); nd.setHours(0,0,0,0); return nd }

const MetricCard = ({ title, value, subtitle, icon: Icon, highlight }: { title: string; value: string|number; subtitle?: string; icon: React.ElementType; highlight?: boolean }) => (
  <div className={`p-5 bg-white shadow-sm rounded-xl border ${highlight ? 'border-primary/20 ring-1 ring-primary/10' : 'border-slate-200'} h-full flex flex-col justify-between`}>
    <div className="flex items-center gap-3 mb-3">
      <div className={`p-2.5 rounded-xl ${highlight ? 'bg-[#1E3A5F] text-white shadow-sm' : 'bg-slate-100 text-slate-600'}`}>
        <Icon size={18} />
      </div>
      <p className="text-[13px] font-semibold text-slate-600 tracking-wide">{title}</p>
    </div>
    <div>
      <p className={`text-[28px] font-bold tracking-tight font-mono leading-none ${highlight ? 'text-[#1E3A5F]' : 'text-slate-900'}`}>{value}</p>
      {subtitle && <p className="text-[11px] text-slate-500 mt-2 font-medium">{subtitle}</p>}
    </div>
  </div>
)

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = usePersistentTab<'historial' | 'prendas' | 'operaciones' | 'colores'>('lamksew_admin_tab', 'historial')
  const [fromDate, setFromDate] = useState(''); const [toDate, setToDate] = useState(''); const [selectedTrabajador, setSelectedTrabajador] = useState('todos'); const [isExporting, setIsExporting] = useState(false)
  const { data, isLoading, isError, isFetching } = useQuery({
    queryKey: ['admin-dashboard-full', fromDate, toDate, selectedTrabajador],
    queryFn: async () => {
      const { data: perfilesData, error: pe } = await supabase.from('perfiles').select('id,nombres,apellidos,rol').eq('rol','trabajador').order('nombres'); if (pe) throw pe
      let qTurnos = supabase.from('turnos').select('*, perfiles(nombres,apellidos)'); let qRegistros = supabase.from('registros_produccion').select('id,cantidad,precio_aplicado,fecha_trabajo,created_at,talla,lote,trabajador_id,perfiles(nombres,apellidos),operaciones(nombre,prendas(codigo,nombre)),colores(nombre)').order('created_at',{ascending:false}).limit(LIMIT_ADMIN)
      if (fromDate) { qTurnos = qTurnos.gte('fecha', fromDate); qRegistros = qRegistros.gte('fecha_trabajo', fromDate) }
      if (toDate) { qTurnos = qTurnos.lte('fecha', toDate); qRegistros = qRegistros.lte('fecha_trabajo', toDate) }
      if (selectedTrabajador!=='todos') { qTurnos = qTurnos.eq('trabajador_id', selectedTrabajador); qRegistros = qRegistros.eq('trabajador_id', selectedTrabajador) }
      const [rTurnos, rRegistros] = await Promise.all([qTurnos, qRegistros]); if (rTurnos.error) throw rTurnos.error; if (rRegistros.error) throw rRegistros.error
      return { perfiles: (perfilesData as PerfilTrabajador[])||[], turnos: (rTurnos.data as TurnoConPerfil[])||[], registros: (rRegistros.data as RegistroConRelaciones[])||[] }
    }
  })
  const todayStr = useMemo(()=>getLocalFormattedDate(new Date()),[])
  const { resumenData, rankingData, eficienciaData, totalPiezas, totalGanado, totalHoras, eficienciaProm, turnosAbiertosAntiguos, turnosAnomalos, registrosSinTurno, registrosPrecioCero } = useMemo(()=>{
    if(!data) return { resumenData:[] as ResumenLiquidacionRow[], rankingData:[] as ResumenLiquidacionRow[], eficienciaData:[] as ResumenLiquidacionRow[], totalPiezas:0, totalGanado:0, totalHoras:0, eficienciaProm:0, turnosAbiertosAntiguos:[] as TurnoConPerfil[], turnosAnomalos:[] as TurnoConPerfil[], registrosSinTurno:[] as RegistroConRelaciones[], registrosPrecioCero:[] as RegistroConRelaciones[] }
    const map = new Map<string, ResumenLiquidacionRow>(); const ensure = (id:string,n?:string|null,a?:string|null)=>{ if(!map.has(id)) map.set(id,{id,nombres:n||'Desconocido',apellidos:a||'',total_piezas:0,total_horas:0,total_ganado:0,eficiencia:0}) }
    data.registros.forEach(r=>{ const id=r.trabajador_id||'desc'; ensure(id,r.perfiles?.nombres,r.perfiles?.apellidos); const e=map.get(id)!; e.total_piezas+=Number(r.cantidad)||0; e.total_ganado+=(Number(r.cantidad)||0)*(Number(r.precio_aplicado)||0) })
    data.turnos.forEach(t=>{ if(t.estado==='cerrado'&&t.total_horas){ ensure(t.trabajador_id,t.perfiles?.nombres,t.perfiles?.apellidos); map.get(t.trabajador_id)!.total_horas+=Number(t.total_horas)||0 } })
    const resumen = Array.from(map.values()).map(e=>({...e,eficiencia:e.total_horas>0?e.total_ganado/e.total_horas:0}))
    const ranking = [...resumen].sort((a,b)=>b.total_ganado-a.total_ganado); const eficiencia = [...resumen].filter(e=>e.total_horas>0).sort((a,b)=>b.eficiencia-a.eficiencia)
    const piezas = data.registros.reduce((acc,r)=>acc+(Number(r.cantidad)||0),0); const ganado = data.registros.reduce((acc,r)=>acc+(Number(r.cantidad)||0)*(Number(r.precio_aplicado)||0),0); const horas = data.turnos.filter(t=>t.estado==='cerrado'&&t.total_horas).reduce((acc,t)=>acc+(Number(t.total_horas)||0),0)
    const abiertos = data.turnos.filter(t=>t.estado==='abierto'&&t.fecha!==todayStr); const anomalos = data.turnos.filter(t=>t.es_anomalo===true || (t.estado==='cerrado'&&t.total_horas!=null&&(Number(t.total_horas)>12||Number(t.total_horas)<=0)))
    const turnosSet = new Set(data.turnos.map(t=>`${t.trabajador_id}-${t.fecha}`)); const sinTurno = data.registros.filter(r=>r.trabajador_id&&r.fecha_trabajo&&!turnosSet.has(`${r.trabajador_id}-${r.fecha_trabajo}`))
    const precioCero = data.registros.filter(r=>(Number(r.precio_aplicado)||0)<=0)
    return { resumenData:resumen, rankingData:ranking, eficienciaData:eficiencia, totalPiezas:piezas, totalGanado:ganado, totalHoras:horas, eficienciaProm:horas>0?ganado/horas:0, turnosAbiertosAntiguos:abiertos, turnosAnomalos:anomalos, registrosSinTurno:sinTurno, registrosPrecioCero:precioCero }
  },[data,todayStr])
  const detalleParaExport = useMemo((): DetalleProduccionRow[]=>{ if(!data) return []; return data.registros.map(r=>({ fecha_trabajo:r.fecha_trabajo, created_at:r.created_at, trabajador:`${r.perfiles?.nombres||''} ${r.perfiles?.apellidos||''}`.trim()||'Desconocido', codigo_prenda:r.operaciones?.prendas?.codigo||'-', nombre_prenda:r.operaciones?.prendas?.nombre||'-', operacion:r.operaciones?.nombre||'Eliminada', color:r.colores?.nombre||'-', talla:r.talla, lote:r.lote, cantidad:Number(r.cantidad)||0, precio_aplicado:Number(r.precio_aplicado)||0, subtotal:(Number(r.cantidad)||0)*(Number(r.precio_aplicado)||0) })) },[data])
  const setHoy = ()=>{ const t=getLocalFormattedDate(new Date()); setFromDate(t); setToDate(t) }; const setSemana = ()=>{ const now=new Date(); const lun=obtenerInicioSemana(now); const dom=new Date(lun); dom.setDate(lun.getDate()+6); setFromDate(getLocalFormattedDate(lun)); setToDate(getLocalFormattedDate(dom)) }
  const setQuincena = ()=>{ const now=new Date(); const day=now.getDate(); let f:Date,l:Date; if(day<=15){ f=new Date(now.getFullYear(),now.getMonth(),1); l=new Date(now.getFullYear(),now.getMonth(),15) } else { f=new Date(now.getFullYear(),now.getMonth(),16); l=new Date(now.getFullYear(),now.getMonth()+1,0) } setFromDate(getLocalFormattedDate(f)); setToDate(getLocalFormattedDate(l)) }
  const setMes = ()=>{ const now=new Date(); setFromDate(getLocalFormattedDate(new Date(now.getFullYear(),now.getMonth(),1))); setToDate(getLocalFormattedDate(new Date(now.getFullYear(),now.getMonth()+1,0))) }
  const limpiar = ()=>{ setFromDate(''); setToDate(''); setSelectedTrabajador('todos') }
  const handleExcel = async()=>{ if(!resumenData.length&&!detalleParaExport.length){ toast.error('Sin datos para exportar'); return } setIsExporting(true); try{ await exportLiquidacionExcel({fromDate,toDate,resumen:resumenData,detalle:detalleParaExport,fileName:`Liquidacion_LamkSew_${getLocalFormattedDate(new Date())}.xlsx`}); toast.success('Excel generado correctamente') } catch(e){ console.error(e); toast.error('Error al generar Excel') } finally{ setIsExporting(false) } }
  const handlePDF = async()=>{ if(!rankingData.length){ toast.error('Sin datos para PDF'); return } setIsExporting(true); try{ await exportToPDF(rankingData as unknown as Record<string, unknown>[],[{header:'Nombres',dataKey:'nombres'},{header:'Apellidos',dataKey:'apellidos'},{header:'Piezas',dataKey:'total_piezas',format:'number'},{header:'Horas',dataKey:'total_horas',format:'number'},{header:'Total a Pagar',dataKey:'total_ganado',format:'currency'}],`Ranking_${getLocalFormattedDate(new Date())}`,'Ranking de Producción - Liquidación'); toast.success('PDF generado correctamente') } catch(e){ console.error(e); toast.error('Error al generar PDF') } finally{ setIsExporting(false) } }
  const hasAnomalies = turnosAbiertosAntiguos.length>0||turnosAnomalos.length>0||registrosSinTurno.length>0||registrosPrecioCero.length>0
  const totalAlertas = turnosAbiertosAntiguos.length+turnosAnomalos.length+registrosSinTurno.length+registrosPrecioCero.length
  const rangoDisplay = fromDate && toDate ? `${formatDisplayDate(fromDate)} → ${formatDisplayDate(toDate)}` : fromDate ? `Desde ${formatDisplayDate(fromDate)}` : toDate ? `Hasta ${formatDisplayDate(toDate)}` : 'Todo el historial'
  const isLimitReached = (data?.registros.length ?? 0) >= LIMIT_ADMIN

  return (
    <div className="container mx-auto max-w-7xl px-4 md:px-6 py-6 md:py-8 space-y-6">
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-xl bg-[#1E3A5F]/10 flex items-center justify-center shrink-0">
            <LayoutDashboard className="text-[#1E3A5F]" size={24}/>
          </div>
          <div className="flex-1">
            <h1 className="text-2xl md:text-[26px] font-bold tracking-tight text-slate-900 leading-tight">Panel de Administración</h1>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 border font-medium text-[11px] gap-1.5">
                <ShieldCheck size={12}/> Tarifa congelada al registrar
              </Badge>
              <span className="text-[13px] text-slate-600">Liquidación garantizada sin cambios retroactivos • Cálculo con precio histórico fijo</span>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white p-5 md:p-6 rounded-xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-2.5 mb-5">
          <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center">
            <Filter size={16} className="text-slate-600"/>
          </div>
          <h2 className="font-semibold text-[14px] text-slate-900">Filtros de Período y Operario</h2>
          {(fromDate||toDate||selectedTrabajador!=='todos')&&<Badge variant="secondary" className="ml-1 text-[11px] font-medium">Filtros activos</Badge>}
        </div>
        
        <div className="grid lg:grid-cols-[auto_1fr] gap-6 items-end">
          <div className="flex flex-wrap gap-2">
            <button onClick={setHoy} className="min-h-11 px-4 text-[13px] font-semibold border border-slate-200 rounded-lg bg-white hover:bg-slate-50 hover:border-slate-300 transition-colors">Hoy</button>
            <button onClick={setSemana} className="min-h-11 px-4 text-[13px] font-semibold border border-slate-200 rounded-lg bg-white hover:bg-slate-50 hover:border-slate-300 transition-colors">Esta Semana</button>
            <button onClick={setQuincena} className="min-h-11 px-4 text-[13px] font-semibold border border-slate-200 rounded-lg bg-white hover:bg-slate-50 hover:border-slate-300 transition-colors">Quincena</button>
            <button onClick={setMes} className="min-h-11 px-4 text-[13px] font-semibold border border-slate-200 rounded-lg bg-white hover:bg-slate-50 hover:border-slate-300 transition-colors">Mes Actual</button>
          </div>
          
          <div className="grid md:grid-cols-[1fr_1fr_1fr_auto] gap-4 items-end">
            <div className="space-y-1.5">
              <label htmlFor="fromDate" className="text-[12px] font-semibold text-slate-700">Desde</label>
              <input id="fromDate" type="date" value={fromDate} onChange={e=>setFromDate(e.target.value)} className="min-h-11 w-full border border-slate-200 text-[13px] p-2.5 rounded-lg bg-white focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F] outline-none transition"/>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="toDate" className="text-[12px] font-semibold text-slate-700">Hasta</label>
              <input id="toDate" type="date" value={toDate} onChange={e=>setToDate(e.target.value)} className="min-h-11 w-full border border-slate-200 text-[13px] p-2.5 rounded-lg bg-white focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F] outline-none transition"/>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="filtroTrabajador" className="text-[12px] font-semibold text-slate-700">Operario</label>
              <select id="filtroTrabajador" value={selectedTrabajador} onChange={e=>setSelectedTrabajador(e.target.value)} className="min-h-11 w-full border border-slate-200 text-[13px] p-2.5 rounded-lg bg-white focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F] outline-none">
                <option value="todos">Todos los operarios</option>
                {data?.perfiles.map(p=><option key={p.id} value={p.id}>{p.nombres} {p.apellidos}</option>)}
              </select>
            </div>
            <button onClick={limpiar} className="min-h-11 px-4 text-[13px] font-medium border border-slate-200 rounded-lg bg-slate-50 hover:bg-slate-100 flex items-center gap-2 transition-colors">
              <X size={14}/>Limpiar
            </button>
          </div>
        </div>
        
        <div className="mt-6 flex flex-wrap gap-3 border-t border-slate-100 pt-5 items-center justify-between">
          <div className="flex flex-wrap gap-3">
            <button onClick={handleExcel} disabled={!resumenData.length||isLoading||isExporting} className="min-h-11 px-5 bg-[#1E3A5F] text-white rounded-lg text-[13px] font-semibold disabled:opacity-50 flex items-center gap-2 shadow-sm hover:bg-[#1E3A5F]/90 transition-colors">
              {isExporting?<Loader2 className="animate-spin" size={16}/>:<FileSpreadsheet size={16}/>}Exportar Liquidación Excel
            </button>
            <button onClick={handlePDF} disabled={!rankingData.length||isLoading||isExporting} className="min-h-11 px-5 bg-white border border-slate-200 rounded-lg text-[13px] font-semibold flex items-center gap-2 hover:bg-slate-50 transition-colors">
              <FileText size={16}/>PDF Resumen
            </button>
          </div>
          <span className="text-[12px] text-slate-500 flex items-center gap-1.5 bg-slate-50 px-3 py-1.5 rounded-full border">
            <CalIcon size={12}/> {rangoDisplay}
          </span>
        </div>
        {isLimitReached && (
          <div className="mt-4 p-3 bg-amber-50 border border-amber-200 rounded-lg flex items-start gap-2.5 text-amber-800">
            <AlertTriangle size={16} className="shrink-0 mt-0.5" />
            <p className="text-[12px] leading-snug">Se alcanzó el límite de {LIMIT_ADMIN} registros. Usa filtros de fecha para liquidaciones completas sin truncamiento.</p>
          </div>
        )}
      </div>

      {isError&&<div className="p-4 bg-red-50 border border-red-200 rounded-xl flex gap-3 text-red-800"><AlertCircle size={20} className="shrink-0"/><div><h3 className="font-semibold text-[13px]">Error al cargar datos</h3><p className="text-[13px] mt-1">No se pudieron cargar los datos de liquidación. Intenta recargar.</p></div></div>}

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
        <div className="flex items-start gap-3 mb-4">
          <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${hasAnomalies?'bg-amber-100 text-amber-700':'bg-emerald-50 text-emerald-700'}`}>
            {hasAnomalies?<AlertTriangle size={18}/>:<ShieldCheck size={18}/>}
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2.5">
              <h3 className="font-semibold text-[14px] text-slate-900">Centro de Alertas Operativas</h3>
              {hasAnomalies?
                <Badge className="bg-amber-100 text-amber-800 border-amber-200 border text-[11px] font-medium">{totalAlertas} requieren atención</Badge>:
                <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 border text-[11px] font-medium">Operación normal</Badge>
              }
            </div>
            <p className="text-[12px] text-slate-500 mt-1">
              {hasAnomalies ? 'Se detectaron inconsistencias entre asistencia y producción que requieren revisión' : 'Asistencia y producción cuadran correctamente. No hay inconsistencias.'}
            </p>
          </div>
        </div>
        
        {hasAnomalies&&<div className="grid md:grid-cols-2 gap-3 mt-1">
          {turnosAbiertosAntiguos.length>0&&(
            <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-4">
              <div className="flex items-center gap-2 mb-1">
                <Badge className="bg-amber-100 text-amber-800 border-amber-200 border text-[10px]">Turnos sin cerrar</Badge>
                <span className="text-[11px] font-bold text-amber-800">{turnosAbiertosAntiguos.length}</span>
              </div>
              <p className="text-[12px] font-medium text-amber-900">Turnos abiertos de días anteriores</p>
              <p className="text-[11px] text-amber-700/80 mt-1">Hay operarios que no cerraron su jornada. Verificar si olvidaron marcar salida.</p>
            </div>
          )}
          {turnosAnomalos.length>0&&(
            <div className="bg-red-50/70 border border-red-200 rounded-xl p-4">
              <div className="flex items-center gap-2 mb-1">
                <Badge className="bg-red-100 text-red-800 border-red-200 border text-[10px]">Duración fuera de rango</Badge>
                <span className="text-[11px] font-bold text-red-800">{turnosAnomalos.length}</span>
              </div>
              <p className="text-[12px] font-medium text-red-900">Jornadas con tiempo excesivo o muy corto</p>
              <p className="text-[11px] text-red-700/80 mt-1">Turnos de más de 12 horas o cerrados inmediatamente. Revisar entradas/salidas.</p>
            </div>
          )}
          {registrosSinTurno.length>0&&(
            <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-4">
              <div className="flex items-center gap-2 mb-1">
                <Badge className="bg-amber-100 text-amber-800 border-amber-200 border text-[10px]">Producción sin asistencia</Badge>
                <span className="text-[11px] font-bold text-amber-800">{registrosSinTurno.length}</span>
              </div>
              <p className="text-[12px] font-medium text-amber-900">Piezas registradas sin turno correspondiente</p>
              <p className="text-[11px] text-amber-700/80 mt-1">Producción registrada en días sin asistencia marcada. Verificar registro de asistencia.</p>
            </div>
          )}
          {registrosPrecioCero.length>0&&(
            <div className="bg-red-50/70 border border-red-200 rounded-xl p-4">
              <div className="flex items-center gap-2 mb-1">
                <Badge className="bg-red-100 text-red-800 border-red-200 border text-[10px]">Precio no definido</Badge>
                <span className="text-[11px] font-bold text-red-800">{registrosPrecioCero.length}</span>
              </div>
              <p className="text-[12px] font-medium text-red-900">Registros con tarifa en cero</p>
              <p className="text-[11px] text-red-700/80 mt-1">Operaciones con precio no configurado. Asignar tarifa en catálogo de operaciones.</p>
            </div>
          )}
        </div>}
      </div>

      {isLoading?
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">{[1,2,3,4].map(i=><div key={i} className="h-28 bg-slate-100 animate-pulse rounded-xl border border-slate-200"/>)}</div>:
        <div className={`grid sm:grid-cols-2 lg:grid-cols-4 gap-4 ${isFetching?'opacity-60 transition-opacity':''}`}>
          <MetricCard title="Total a Pagar" value={`$${totalGanado.toFixed(2)}`} subtitle="Con tarifa congelada al registrar" icon={DollarSign} highlight/>
          <MetricCard title="Piezas Producidas" value={totalPiezas.toLocaleString('es-PE')} subtitle="En período seleccionado" icon={Package}/>
          <MetricCard title="Horas Registradas" value={`${totalHoras.toFixed(1)}h`} subtitle="Solo turnos cerrados" icon={Clock}/>
          <MetricCard title="Eficiencia Promedio" value={`$${eficienciaProm.toFixed(2)}/h`} subtitle="Promedio por hora trabajada" icon={TrendingUp}/>
        </div>
      }

      <div className={`grid lg:grid-cols-2 gap-5 ${isFetching&&!isLoading?'opacity-60 transition-opacity':''}`}>
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 flex flex-col min-h-95">
          <div className="p-4 border-b border-slate-100 bg-slate-50/50 rounded-t-xl flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-[#1E3A5F]/10 flex items-center justify-center"><Users size={14} className="text-[#1E3A5F]"/></div>
            <h2 className="font-semibold text-[13px] text-slate-900">Ranking de Producción</h2>
          </div>
          <div className="overflow-y-auto p-2 flex-1 max-h-100">
            {rankingData.length===0?<div className="text-center py-16"><p className="text-[13px] text-slate-400">Sin datos en el período seleccionado</p></div>:rankingData.map(r=><div key={r.id} className="flex justify-between items-center p-3.5 hover:bg-slate-50 rounded-xl transition-colors border border-transparent hover:border-slate-100"><span className="font-medium text-[13px] text-slate-900">{r.nombres} {r.apellidos}</span><div className="text-right"><span className="block text-[11px] text-slate-500 font-medium">{r.total_piezas} piezas • {r.total_horas.toFixed(1)}h</span><span className="font-bold text-emerald-700 font-mono text-[13px]">${r.total_ganado.toFixed(2)}</span></div></div>)}
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 flex flex-col min-h-95">
          <div className="p-4 border-b border-slate-100 bg-slate-50/50 rounded-t-xl flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-[#1E3A5F]/10 flex items-center justify-center"><TrendingUp size={14} className="text-[#1E3A5F]"/></div>
            <h2 className="font-semibold text-[13px] text-slate-900">Eficiencia por Hora</h2>
          </div>
          <div className="overflow-y-auto p-2 flex-1 max-h-100">
            {eficienciaData.length===0?<div className="text-center py-16"><p className="text-[13px] text-slate-400">Sin datos de eficiencia</p></div>:eficienciaData.map(e=><div key={e.id} className="flex justify-between items-center p-3.5 hover:bg-slate-50 rounded-xl transition-colors border border-transparent hover:border-slate-100"><span className="font-medium text-[13px] text-slate-900">{e.nombres} {e.apellidos}</span><div className="text-right"><span className="block text-[11px] text-slate-500 font-medium">{e.total_horas.toFixed(1)} horas</span><span className="font-bold text-[#1E3A5F] font-mono text-[13px]">${e.eficiencia.toFixed(2)}/h</span></div></div>)}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5 md:p-6">
        <div className="flex items-center gap-2.5 mb-5">
          <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center"><ShieldCheck size={16} className="text-slate-700"/></div>
          <div>
            <h2 className="font-bold text-[16px] text-slate-900 leading-none">Gestión Operativa</h2>
            <p className="text-[11px] text-slate-500 mt-1">Catálogos y registro histórico de producción</p>
          </div>
        </div>
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as typeof activeTab)} className="w-full">
          <TabsList className="flex overflow-x-auto bg-slate-100 p-1 rounded-xl gap-1 h-auto">
            <TabsTrigger value="historial" className="flex gap-2 px-4 py-2.5 text-[13px] font-medium data-[state=active]:bg-white data-[state=active]:shadow-sm rounded-lg transition-all"><History size={14}/>Historial</TabsTrigger>
            <TabsTrigger value="prendas" className="flex gap-2 px-4 py-2.5 text-[13px] font-medium data-[state=active]:bg-white data-[state=active]:shadow-sm rounded-lg transition-all"><Shirt size={14}/>Prendas</TabsTrigger>
            <TabsTrigger value="operaciones" className="flex gap-2 px-4 py-2.5 text-[13px] font-medium data-[state=active]:bg-white data-[state=active]:shadow-sm rounded-lg transition-all"><Scissors size={14}/>Operaciones</TabsTrigger>
            <TabsTrigger value="colores" className="flex gap-2 px-4 py-2.5 text-[13px] font-medium data-[state=active]:bg-white data-[state=active]:shadow-sm rounded-lg transition-all"><Palette size={14}/>Colores</TabsTrigger>
          </TabsList>
          <TabsContent value="historial" className="mt-5"><HistorialGlobal/></TabsContent>
          <TabsContent value="prendas" className="mt-5"><PrendasList/></TabsContent>
          <TabsContent value="operaciones" className="mt-5"><OperacionesList/></TabsContent>
          <TabsContent value="colores" className="mt-5"><ColoresList/></TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
