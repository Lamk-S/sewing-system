import { useQuery } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'
import type { Tables } from '../../types/supabase'

type PerfilRow = Tables<'perfiles'>
type RegistroRow = Tables<'registros_produccion'>
type TurnoRow = Tables<'turnos'>

export type Period = 'hoy' | '7d' | '30d' | 'custom'

export interface RankingOperario {
  id: string
  nombre: string
  piezas: number
  importe: number
  horas: number
  sHora: number
  dias: number
}
export interface TallerEnTurno {
  trabajador_id: string
  nombre: string
  hora: string
  duracion: string
}
export interface TallerAnomalo {
  id: number
  nombre: string
  tipo: string
  detalle: string
}
export interface TallerResult {
  ranking: RankingOperario[]
  enTurno: TallerEnTurno[]
  anomalos: TallerAnomalo[]
  rangoLabel: string
}

interface PerfilNombre {
  nombres: string
  apellidos: string
}

type RegistroConPerfil = RegistroRow & {
  perfiles: PerfilNombre | null
  operaciones?: { precio_fijo: number } | null
}

type TurnoConPerfil = TurnoRow & {
  perfiles: PerfilNombre | null
}

function formatDateISO(d: Date): string {
  return d.toISOString().slice(0, 10)
}

function getRange(period: Period, from?: string, to?: string) {
  const now = new Date()
  const fmt = formatDateISO
  if (period === 'hoy') return { desde: fmt(now), hasta: fmt(now), label: 'Hoy' }
  if (period === '7d') {
    const d = new Date()
    d.setDate(d.getDate() - 6)
    return { desde: fmt(d), hasta: fmt(now), label: '1 al 7 de diciembre' }
  }
  if (period === '30d') {
    const d = new Date()
    d.setDate(d.getDate() - 29)
    return { desde: fmt(d), hasta: fmt(now), label: 'Últimos 30 días' }
  }
  return { desde: from ?? fmt(now), hasta: to ?? fmt(now), label: `${from ?? ''} al ${to ?? ''}` }
}

function nombreCompleto(p: PerfilNombre | null | undefined): string {
  if (!p) return 'Operario'
  return `${p.nombres} ${p.apellidos}`.trim() || 'Operario'
}

function calcDuracion(horaInicioIso: string): { texto: string; horasDec: number } {
  const start = new Date(horaInicioIso)
  const diffMs = Date.now() - start.getTime()
  const totalMin = Math.max(0, Math.floor(diffMs / 60000))
  const h = Math.floor(totalMin / 60)
  const m = totalMin % 60
  return { texto: `${h} h ${m} min`, horasDec: totalMin / 60 }
}

export function useAdminTaller(period: Period, from: string, to: string) {
  const { desde, hasta, label } = getRange(period, from, to)

  const query = useQuery({
    queryKey: ['admin-taller', desde, hasta],
    queryFn: async (): Promise<TallerResult> => {
      const { data: registros } = await supabase
        .from('registros_produccion')
        .select('*, perfiles(nombres,apellidos), operaciones(precio_fijo)')
        .gte('fecha_trabajo', desde)
        .lte('fecha_trabajo', hasta)
        .returns<RegistroConPerfil[]>()

      const { data: turnos } = await supabase
        .from('turnos')
        .select('*, perfiles(nombres,apellidos)')
        .gte('fecha', desde)
        .lte('fecha', hasta)
        .returns<TurnoConPerfil[]>()

      const map = new Map<string, RankingOperario>()
      for (const r of registros ?? []) {
        const id = r.trabajador_id
        const cur = map.get(id) ?? { id, nombre: nombreCompleto(r.perfiles), piezas: 0, importe: 0, horas: 0, sHora: 0, dias: 0 }
        cur.piezas += r.cantidad
        cur.importe += r.cantidad * Number(r.precio_aplicado)
        if (!map.has(id)) cur.nombre = nombreCompleto(r.perfiles)
        map.set(id, cur)
      }

      const ranking: RankingOperario[] = Array.from(map.values()).map((r) => {
        const horasCerradas = (turnos ?? [])
          .filter((t) => t.trabajador_id === r.id && t.estado === 'cerrado')
          .reduce((acc, cur) => acc + Number(cur.total_horas ?? 0), 0)
        return { ...r, horas: horasCerradas, sHora: horasCerradas > 0 ? r.importe / horasCerradas : 0 }
      }).sort((a, b) => b.importe - a.importe)

      const enTurno: TallerEnTurno[] = (turnos ?? [])
        .filter((t) => t.estado === 'abierto')
        .map((t) => {
          const d = calcDuracion(t.hora_inicio)
          return {
            trabajador_id: t.trabajador_id,
            nombre: nombreCompleto(t.perfiles),
            hora: new Date(t.hora_inicio).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' }),
            duracion: d.texto,
          }
        })

      const anomalos: TallerAnomalo[] = (turnos ?? [])
        .filter((t) => t.es_anomalo)
        .map((t) => ({
          id: t.id,
          nombre: nombreCompleto(t.perfiles),
          tipo: t.total_horas !== null && Number(t.total_horas) < 0.2 ? 'Turno cerrado casi al instante' : 'Turno anómalo',
          detalle: `${new Date(t.fecha).toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric' })} · ${t.total_horas ?? ''} h`,
        }))

      return { ranking, enTurno, anomalos, rangoLabel: label }
    },
  })

  return { ...query, data: query.data, updatedAt: '2 min', refetch: query.refetch }
}

export interface OperariosResult {
  ranking: RankingOperario[]
  mediana: number
  rango: string
  diasTotal: number
  totales: { piezas: number; importe: number; horas: number; sHora: number }
  insight: string
}

export function useAdminOperarios(period: Period) {
  const { desde, hasta, label } = getRange(period)

  return useQuery({
    queryKey: ['admin-operarios', desde, hasta],
    queryFn: async (): Promise<OperariosResult> => {
      const { data: registros } = await supabase
        .from('registros_produccion')
        .select('*, perfiles(nombres,apellidos)')
        .gte('fecha_trabajo', desde)
        .lte('fecha_trabajo', hasta)
        .returns<(RegistroRow & { perfiles: PerfilNombre | null })[]>()

      const { data: turnos } = await supabase
        .from('turnos')
        .select('*')
        .gte('fecha', desde)
        .lte('fecha', hasta)
        .eq('estado', 'cerrado')
        .returns<TurnoRow[]>()

      const map = new Map<string, RankingOperario>()
      for (const r of registros ?? []) {
        const id = r.trabajador_id
        const cur = map.get(id) ?? { id, nombre: nombreCompleto(r.perfiles), piezas: 0, importe: 0, horas: 0, sHora: 0, dias: 0 }
        cur.piezas += r.cantidad
        cur.importe += r.cantidad * Number(r.precio_aplicado)
        map.set(id, cur)
      }

      const ranking: RankingOperario[] = Array.from(map.values())
        .map((r) => {
          const turnosTrab = (turnos ?? []).filter((t) => t.trabajador_id === r.id)
          const horas = turnosTrab.reduce((acc, cur) => acc + Number(cur.total_horas ?? 0), 0)
          const dias = new Set(turnosTrab.map((t) => t.fecha)).size
          return { ...r, horas, sHora: horas > 0 ? r.importe / horas : 0, dias }
        })
        .sort((a, b) => b.importe - a.importe)

      const sHoras = ranking.map((r) => r.sHora).sort((a, b) => a - b)
      const mediana = sHoras.length ? sHoras[Math.floor(sHoras.length / 2)] : 0
      const maxPiezas = ranking.reduce<RankingOperario | null>((acc, cur) => (!acc || cur.piezas > acc.piezas ? cur : acc), null)

      return {
        ranking,
        mediana,
        rango: label,
        diasTotal: 7,
        totales: {
          piezas: ranking.reduce((a, b) => a + b.piezas, 0),
          importe: ranking.reduce((a, b) => a + b.importe, 0),
          horas: ranking.reduce((a, b) => a + b.horas, 0),
          sHora: ranking.length ? ranking.reduce((a, b) => a + b.sHora, 0) / ranking.length : 0,
        },
        insight: maxPiezas
          ? `Más piezas no siempre significa más por hora: ${maxPiezas.nombre} confeccionó más piezas (${maxPiezas.piezas}), pero ${ranking[0]?.nombre ?? ''} ganó más por hora.`
          : '',
      }
    },
  })
}

export interface GanttRow {
  id: string
  nombre: string
  label: string
  bar: { left: number; width: number } | null
}
export interface TurnoListaRow {
  id: number
  nombre: string
  fechaLabel: string
  entrada: string
  salida: string
  duracion: string
  estado: string
  es_anomalo: boolean | null
  estadoLabel: string
}
export interface TurnosResult {
  gantt: GanttRow[]
  lista: TurnoListaRow[]
  enTurnoCount: number
  totalOperarios: number
  anomalosCount: number
}

export function useAdminTurnos(fecha: string, soloAnomalos: boolean) {
  return useQuery({
    queryKey: ['admin-turnos', fecha, soloAnomalos],
    queryFn: async (): Promise<TurnosResult> => {
      const { data: turnosDia } = await supabase
        .from('turnos')
        .select('*, perfiles(nombres,apellidos)')
        .eq('fecha', fecha)
        .returns<TurnoConPerfil[]>()

      const { data: all } = await supabase
        .from('turnos')
        .select('*, perfiles(nombres,apellidos)')
        .order('hora_inicio', { ascending: false })
        .limit(50)
        .returns<TurnoConPerfil[]>()

      const { data: perfiles } = await supabase.from('perfiles').select('*').eq('rol', 'trabajador').returns<PerfilRow[]>()

      const enTurnoCount = (turnosDia ?? []).filter((t) => t.estado === 'abierto').length

      const gantt: GanttRow[] = (perfiles ?? []).map((p) => {
        const t = (turnosDia ?? []).find((x) => x.trabajador_id === p.id && x.estado === 'abierto')
        if (t) {
          const start = new Date(t.hora_inicio)
          const left = ((start.getHours() - 6) / 14) * 100
          const dur = (Date.now() - start.getTime()) / 3600000
          return {
            id: p.id,
            nombre: `${p.nombres} ${p.apellidos}`.trim(),
            label: `${String(start.getHours()).padStart(2, '0')}:${String(start.getMinutes()).padStart(2, '0')} · ${Math.floor(dur)} h ${Math.floor((dur % 1) * 60)} min`,
            bar: { left: Math.max(0, left), width: Math.min(100, (dur / 14) * 100) },
          }
        }
        return { id: p.id, nombre: `${p.nombres} ${p.apellidos}`.trim(), label: 'Sin turno todavía', bar: null }
      })

      const base = soloAnomalos ? (all ?? []).filter((t) => t.es_anomalo) : (all ?? [])

      const lista: TurnoListaRow[] = base.map((t) => {
        const entrada = new Date(t.hora_inicio).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' })
        const salida = t.hora_fin ? new Date(t.hora_fin).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' }) : '—'
        const horas = t.total_horas !== null ? Number(t.total_horas) : null
        const duracion = horas !== null ? `${Math.floor(horas)} h ${Math.round((horas % 1) * 60)} min` : calcDuracion(t.hora_inicio).texto
        const estadoLabel = t.es_anomalo ? (horas !== null && horas < 0.2 ? 'Anómalo · cierre inmediato' : 'Anómalo · más de 12 h') : t.estado === 'abierto' ? 'Abierto' : 'Cerrado'
        return {
          id: t.id,
          nombre: nombreCompleto(t.perfiles),
          fechaLabel: new Date(t.fecha).toLocaleDateString('es-PE', { weekday: 'short', day: 'numeric', month: 'short' }),
          entrada,
          salida,
          duracion,
          estado: t.estado,
          es_anomalo: t.es_anomalo,
          estadoLabel,
        }
      })

      return {
        gantt,
        lista,
        enTurnoCount,
        totalOperarios: gantt.length,
        anomalosCount: (all ?? []).filter((t) => t.es_anomalo).length,
      }
    },
  })
}

type RegistroConRelaciones = RegistroRow & {
  perfiles: PerfilNombre | null
  operaciones: { nombre: string; prendas: { nombre: string } | null } | null
  colores: { nombre: string; codigo_hex: string | null } | null
}

export interface RegistrosResult {
  rows: RegistroConRelaciones[]
  total: number
  piezas: number
  importe: number
  operarios: string[]
  prendas: string[]
}

export function useAdminRegistros(params: { q: string; desde: string; hasta: string; operario: string; prenda: string; page: number }) {
  const { q, desde, hasta, operario, prenda, page } = params

  return useQuery({
    queryKey: ['admin-registros', q, desde, hasta, operario, prenda, page],
    queryFn: async (): Promise<RegistrosResult> => {
      let queryBuilder = supabase
        .from('registros_produccion')
        .select('*, perfiles(nombres,apellidos), operaciones!inner(nombre, prendas!inner(nombre)), colores(nombre,codigo_hex)', { count: 'exact' })
        .order('created_at', { ascending: false })
        .range((page - 1) * 10, page * 10 - 1)

      if (desde) queryBuilder = queryBuilder.gte('fecha_trabajo', desde)
      if (hasta) queryBuilder = queryBuilder.lte('fecha_trabajo', hasta)
      if (q) queryBuilder = queryBuilder.ilike('lote', `%${q}%`)

      const { data, count } = await queryBuilder.returns<RegistroConRelaciones[]>()

      const total = count ?? 0
      const piezas = (data ?? []).reduce((acc, cur) => acc + cur.cantidad, 0)
      const importe = (data ?? []).reduce((acc, cur) => acc + cur.cantidad * Number(cur.precio_aplicado), 0)

      const { data: perf } = await supabase.from('perfiles').select('nombres,apellidos').eq('rol', 'trabajador').returns<PerfilNombre[]>()
      const operarios = (perf ?? []).map((p) => `${p.nombres} ${p.apellidos}`.trim())

      const { data: prendasData } = await supabase.from('prendas').select('nombre').returns<{ nombre: string }[]>()

      let rows = data ?? []
      if (operario && operario !== 'Todos') {
        rows = rows.filter((r) => `${r.perfiles?.nombres ?? ''} ${r.perfiles?.apellidos ?? ''}`.trim() === operario)
      }
      if (prenda && prenda !== 'Todas') {
        rows = rows.filter((r) => r.operaciones?.prendas?.nombre === prenda)
      }

      return {
        rows,
        total,
        piezas,
        importe,
        operarios,
        prendas: (prendasData ?? []).map((p) => p.nombre),
      }
    },
  })
}
