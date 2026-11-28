import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useQuery } from '@tanstack/react-query'
import { useAuth } from '../../shared/auth/AuthProvider'
import { db } from '../../shared/lib/db'
import { supabase } from '../../shared/lib/supabase'
import { toast } from 'sonner'
import { Clock, PlayCircle, StopCircle, Users, Activity, AlertTriangle } from 'lucide-react'
import { useSyncCatalogs } from '../../shared/hooks/useSyncCatalogs'
import { calcularDuracionTurno } from './utils/time'
import { getLocalDateString } from './utils/date'
import type { Database } from '../../types/supabase'

type Turno = Database['public']['Tables']['turnos']['Row']
type PerfilTurno = { id: number; hora_inicio: string; perfiles: { nombres: string; apellidos: string } | null }

export default function TurnoManager() {
  const { session, isAdmin } = useAuth()
  const [guardando, setGuardando] = useState(false)
  const { triggerSync } = useSyncCatalogs()

  const turnoActivo = useLiveQuery(async () => {
    if (!session || isAdmin) return null
    const result = await db.turnos.where('trabajador_id').equals(session.user.id).filter(t => t.estado === 'abierto').first() as Turno | undefined
    return result ?? null
  }, [session, isAdmin])

  const { data: turnosGlobales, isLoading: loadingAdmin } = useQuery({
    queryKey: ['turnos-abiertos-admin'],
    queryFn: async () => {
      const { data, error } = await supabase.from('turnos').select('*, perfiles(nombres, apellidos)').eq('estado','abierto').order('hora_inicio',{ascending:false})
      if(error) throw error
      return data as PerfilTurno[]
    },
    enabled: isAdmin,
    refetchInterval:30000
  })

  if (!session) return null
  if (isAdmin) {
    return <div className="max-w-4xl mx-auto p-4 mt-4"><div className="flex gap-3 mb-6 border-b pb-4"><Users /><h2 className="text-2xl font-bold">Monitor de Taller</h2></div><div className="bg-white rounded-xl border">{loadingAdmin ? <div className="p-12 flex justify-center"><Clock className="animate-spin" /></div> : turnosGlobales?.length===0 ? <div className="p-16 text-center"><Activity className="mx-auto" /><p>El taller esta vacio</p></div> : <div className="divide-y">{turnosGlobales?.map(t=><div key={t.id} className="p-4 flex justify-between"><div><h3 className="font-bold">{t.perfiles?.nombres} {t.perfiles?.apellidos}</h3><p className="text-sm">{new Date(t.hora_inicio).toLocaleTimeString()}</p></div><span className="bg-emerald-50 border px-3 py-1 rounded">En linea</span></div>)}</div>}</div></div>
  }

  const iniciarTurno = async () => {
    setGuardando(true)
    try{
      const existente = await db.turnos.where('trabajador_id').equals(session.user.id).filter(t=>t.estado==='abierto').first() as Turno | undefined
      if(existente && existente.fecha !== getLocalDateString(new Date())){ toast.error(`Tienes turno abierto del ${existente.fecha}. Cierralo primero.`); return }
      const localId = crypto.randomUUID(); const fechaActual = getLocalDateString(new Date()); const horaInicio = new Date().toISOString()
      await db.turnos.add({ local_id: localId, trabajador_id: session.user.id, fecha: fechaActual, hora_inicio: horaInicio, estado:'abierto', sync_status:'pending' })
      toast.success("Turno local iniciado"); triggerSync()
    }catch(error){
      console.error(error)
      toast.error("Error al iniciar turno")
    } finally{ setGuardando(false) }
  }

  const finalizarTurno = async () => {
    if(!turnoActivo || !turnoActivo.id) return
    setGuardando(true)
    try{
      if(turnoActivo.fecha !== getLocalDateString(new Date())){ toast.warning(`Cerrando turno desfasado del ${turnoActivo.fecha}.`) }
      const horaFin = new Date().toISOString(); const duracion = calcularDuracionTurno(turnoActivo.hora_inicio, horaFin)
      await db.turnos.update(turnoActivo.id, { hora_fin: horaFin, total_horas: duracion, estado:'cerrado', sync_status:'pending' })
      toast.success(`Turno cerrado: ${duracion.toFixed(2)} hrs`); triggerSync()
    }catch(error){
      console.error(error)
      toast.error("Error al cerrar")
    } finally{ setGuardando(false) }
  }

  if(turnoActivo===undefined) return <div className="flex justify-center py-20"><Clock className="animate-spin" /></div>
  const esDesfasado = turnoActivo ? turnoActivo.fecha !== getLocalDateString(new Date()) : false

  return (
    <div className="max-w-md mx-auto p-6 bg-white rounded-xl shadow-sm mt-8 border">
      <h2 className="text-2xl font-bold text-center">Control de Asistencia</h2>
      {esDesfasado && turnoActivo && <div className="bg-amber-50 border border-amber-200 p-3 rounded-lg mt-4 flex gap-2"><AlertTriangle className="text-amber-600" size={18}/><p className="text-xs text-amber-800">Turno abierto del {turnoActivo.fecha}. Debe cerrarse para iniciar uno nuevo hoy.</p></div>}
      <div className={`p-6 rounded-lg my-6 border ${turnoActivo ? "bg-emerald-50 border-emerald-200" : "bg-slate-50"}`}><div className="flex justify-center gap-2"><Clock size={28} /><span className="text-xl font-bold">{turnoActivo ? "Estás en Turno" : "Fuera de Turno"}</span></div></div>
      <div>{!turnoActivo ? <button onClick={iniciarTurno} disabled={guardando} className="w-full bg-primary text-white font-bold py-4 rounded-md flex justify-center gap-2"><PlayCircle />Iniciar Turno Ahora</button> : <button onClick={finalizarTurno} disabled={guardando} className="w-full bg-white border-2 font-bold py-4 rounded-md flex justify-center gap-2"><StopCircle />Finalizar Turno</button>}</div>
    </div>
  )
}
