import { useState, useEffect, useMemo } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useQuery } from '@tanstack/react-query'
import { useAuth } from '../../shared/auth/AuthProvider'
import { db } from '../../shared/lib/db'
import { supabase } from '../../shared/lib/supabase'
import { toast } from 'sonner'
import { Clock, PlayCircle, StopCircle, Users, Activity, AlertTriangle, Timer, LogIn } from 'lucide-react'
import { useSyncCatalogs } from '../../shared/hooks/useSyncCatalogs'
import { calcularDuracionTurno } from './utils/time'
import { getLocalDateString } from './utils/date'
import { ConfirmDialog } from '../../shared/components/ui/ConfirmDialog'
import { Badge } from '../../shared/components/ui/badge'
import type { Database } from '../../types/supabase'

type Turno = Database['public']['Tables']['turnos']['Row']
type PerfilTurno = { id: number; hora_inicio: string; perfiles: { nombres: string; apellidos: string } | null }

function formatElapsed(seconds: number): string {
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60
  return [h, m, s].map(v => String(v).padStart(2, '0')).join(':')
}

function getElapsedSeconds(horaInicio?: string | null): number {
  if (!horaInicio) return 0
  const start = new Date(horaInicio).getTime()
  const now = Date.now()
  const diff = Math.floor((now - start) / 1000)
  return Math.max(0, diff)
}

export default function TurnoManager() {
  const { session, isAdmin } = useAuth()
  const [guardando, setGuardando] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [nowTick, setNowTick] = useState(() => new Date())
  const { triggerSync } = useSyncCatalogs()

  useEffect(() => {
    const id = setInterval(() => setNowTick(new Date()), 1000)
    return () => clearInterval(id)
  }, [])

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
    refetchInterval: 10000
  })

  const elapsedSeconds = useMemo(() => {
    if (!turnoActivo?.hora_inicio) return 0
    const start = new Date(turnoActivo.hora_inicio).getTime()
    return Math.max(0, Math.floor((nowTick.getTime() - start) / 1000))
  }, [turnoActivo?.hora_inicio, nowTick])

  if (!session) return null

  if (isAdmin) {
    return (
      <div className="max-w-4xl mx-auto p-4 mt-2">
        <div className="flex items-center gap-3 mb-6 border-b pb-4">
          <div className="w-10 h-10 rounded-lg bg-primary text-primary-foreground flex items-center justify-center">
            <Users size={20} />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">Monitor de Taller</h2>
            <p className="text-xs text-slate-500">Operarios en turno activo • actualización cada 10s</p>
          </div>
        </div>

        <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
          {loadingAdmin ? (
            <div className="p-12 flex flex-col items-center justify-center gap-3 text-slate-500">
              <Clock className="animate-spin" />
              <span className="text-sm">Cargando turnos activos...</span>
            </div>
          ) : !turnosGlobales || turnosGlobales.length===0 ? (
            <div className="p-16 text-center">
              <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mx-auto mb-3">
                <Activity className="text-slate-400" />
              </div>
              <p className="font-medium text-slate-700">El taller está vacío</p>
              <p className="text-sm text-slate-500 mt-1">No hay operarios en turno</p>
            </div>
          ) : (
            <div className="divide-y">
              {turnosGlobales.map(t => {
                const elapsed = getElapsedSeconds(t.hora_inicio)
                const hours = elapsed / 3600
                const isLong = hours > 12
                return (
                  <div key={t.id} className="p-4 flex justify-between items-center gap-4 hover:bg-slate-50">
                    <div className="min-w-0">
                      <h3 className="font-semibold text-slate-900 truncate">{t.perfiles?.nombres} {t.perfiles?.apellidos}</h3>
                      <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5">
                        <LogIn size={12} />
                        Entrada {new Date(t.hora_inicio).toLocaleTimeString('es-PE', { timeZone: 'America/Lima', hour: '2-digit', minute: '2-digit' })} • {formatElapsed(elapsed)} transcurridos
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {isLong && <Badge variant="warning" className="text-[11px]">+12h</Badge>}
                      <span className={`px-3 py-1.5 rounded-full text-xs font-medium border ${isLong ? 'bg-amber-50 border-amber-200 text-amber-800' : 'bg-emerald-50 border-emerald-200 text-emerald-800'}`}>
                        En línea
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    )
  }

  const iniciarTurno = async () => {
    setGuardando(true)
    try{
      const existente = await db.turnos.where('trabajador_id').equals(session.user.id).filter(t=>t.estado==='abierto').first() as Turno | undefined
      if(existente && existente.fecha !== getLocalDateString(new Date())){ toast.error(`Tienes turno abierto del ${existente.fecha}. Cierralo primero.`); return }
      const localId = crypto.randomUUID(); const fechaActual = getLocalDateString(new Date()); const horaInicio = new Date().toISOString()
      await db.turnos.add({ local_id: localId, trabajador_id: session.user.id, fecha: fechaActual, hora_inicio: horaInicio, estado:'abierto', sync_status:'pending' })
      toast.success("Turno iniciado • Control de jornada activo"); triggerSync()
    }catch(error){
      console.error(error)
      toast.error("Error al iniciar turno")
    } finally{ setGuardando(false) }
  }

  const confirmarFinalizar = () => setConfirmOpen(true)

  const finalizarTurno = async () => {
    if(!turnoActivo || !turnoActivo.id) return
    setGuardando(true)
    try{
      if(turnoActivo.fecha !== getLocalDateString(new Date())){ toast.warning(`Cerrando turno desfasado del ${turnoActivo.fecha}.`) }
      const horaFin = new Date().toISOString(); const duracion = calcularDuracionTurno(turnoActivo.hora_inicio, horaFin)
      await db.turnos.update(turnoActivo.id, { hora_fin: horaFin, total_horas: duracion, estado:'cerrado', sync_status:'pending' })
      toast.success(`Turno cerrado: ${duracion.toFixed(2)} hrs`); triggerSync()
      setConfirmOpen(false)
    }catch(error){
      console.error(error)
      toast.error("Error al cerrar turno")
    } finally{ setGuardando(false) }
  }

  if(turnoActivo===undefined) return <div className="flex justify-center py-20"><Clock className="animate-spin text-primary" /></div>

  const esDesfasado = turnoActivo ? turnoActivo.fecha !== getLocalDateString(new Date()) : false
  const horaInicioFormateada = turnoActivo?.hora_inicio ? new Date(turnoActivo.hora_inicio).toLocaleTimeString('es-PE', { timeZone: 'America/Lima', hour: '2-digit', minute: '2-digit', second: '2-digit' }) : '-'

  return (
    <div className="max-w-md mx-auto mt-6">
      <div className="bg-white rounded-2xl shadow-sm border p-6 sm:p-7">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Timer size={20} className="text-primary" />
            Control de Asistencia
          </h2>
          <span className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border ${turnoActivo ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-slate-100 text-slate-600 border-slate-200'}`}>
            {turnoActivo ? 'En Turno' : 'Fuera de Turno'}
          </span>
        </div>

        {esDesfasado && turnoActivo && (
          <div className="bg-amber-50 border border-amber-200 p-3 rounded-lg mb-5 flex gap-2.5" role="alert">
            <AlertTriangle className="text-amber-600 shrink-0 mt-0.5" size={18} aria-hidden="true" />
            <div>
              <p className="text-[13px] font-semibold text-amber-900">Turno abierto del {turnoActivo.fecha}</p>
              <p className="text-xs text-amber-800 mt-0.5">Debe cerrarse para iniciar uno nuevo hoy.</p>
            </div>
          </div>
        )}

        <div className={`rounded-xl border p-5 mb-6 ${turnoActivo ? "bg-emerald-50/60 border-emerald-200" : "bg-slate-50 border-slate-200"}`}>
          <div className="flex flex-col items-center text-center gap-1">
            <div className={`w-14 h-14 rounded-full flex items-center justify-center mb-1 ${turnoActivo ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-500'}`}>
              <Clock size={28} />
            </div>
            <span className={`text-xl font-bold tracking-tight ${turnoActivo ? 'text-emerald-900' : 'text-slate-800'}`}>
              {turnoActivo ? "Estás en Turno" : "Fuera de Turno"}
            </span>

            {turnoActivo ? (
              <div className="mt-3 w-full space-y-2">
                <div className="flex justify-between text-[13px] bg-white rounded-lg border px-3 py-2.5">
                  <span className="text-slate-500">Hora de inicio</span>
                  <span className="font-mono font-semibold text-slate-900">{horaInicioFormateada}</span>
                </div>
                <div className="flex justify-between items-center bg-slate-900 text-white rounded-lg px-3 py-2.5">
                  <span className="text-[12px] uppercase tracking-widest opacity-70">Transcurrido</span>
                  <span className="font-mono text-lg font-bold tracking-widest">{formatElapsed(elapsedSeconds)}</span>
                </div>
              </div>
            ) : (
              <p className="text-sm text-slate-500 mt-1">Inicia tu turno para registrar producción</p>
            )}
          </div>
        </div>

        <div>
          {!turnoActivo ? (
            <button
              onClick={iniciarTurno}
              disabled={guardando}
              className="w-full bg-primary text-primary-foreground font-semibold min-h-12 py-3.5 rounded-xl flex items-center justify-center gap-2 shadow-sm hover:bg-primary/90 disabled:opacity-50 transition focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 outline-none"
            >
              <PlayCircle size={20} aria-hidden="true" />
              Iniciar Turno Ahora
            </button>
          ) : (
            <button
              onClick={confirmarFinalizar}
              disabled={guardando}
              className="w-full bg-white border-2 border-slate-300 hover:border-slate-400 hover:bg-slate-50 font-semibold min-h-12 py-3.5 rounded-xl flex items-center justify-center gap-2 disabled:opacity-50 transition focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 outline-none"
            >
              <StopCircle size={20} aria-hidden="true" />
              Finalizar Turno
            </button>
          )}
        </div>

        <p className="text-[11px] text-center text-slate-400 mt-4">
          Horario Lima • Cálculo automático de horas
        </p>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Finalizar Turno"
        description={`¿Estás seguro de finalizar tu turno actual? Llevas ${formatElapsed(elapsedSeconds)} trabajando. Esta acción cerrará tu jornada.`}
        confirmText="Finalizar Turno"
        cancelText="Seguir en turno"
        variant="warning"
        isLoading={guardando}
        onConfirm={finalizarTurno}
      />
    </div>
  )
}
