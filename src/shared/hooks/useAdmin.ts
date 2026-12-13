import { useEffect, useState, useCallback, useMemo } from 'react';
import { supabase } from '../lib/supabase';
import type { Database } from '../../types/supabase';
type PerfilRow = Database['public']['Tables']['perfiles']['Row'];
type RegistroRow = Database['public']['Tables']['registros_produccion']['Row'];
type TurnoRow = Database['public']['Tables']['turnos']['Row'];
type PrendaRow = Database['public']['Tables']['prendas']['Row'];
type OperacionRow = Database['public']['Tables']['operaciones']['Row'];
type ColorRow = Database['public']['Tables']['colores']['Row'];
export interface DateRange { desde: string; hasta: string; }
export type RangePreset = 'hoy' | '7dias' | '30dias' | 'custom';
function getLimaDateStr(d: Date = new Date()): string { return d.toLocaleDateString('en-CA', { timeZone: 'America/Lima' }); }
function addDaysLima(dateStr: string, days: number): string { const [y, m, day] = dateStr.split('-').map(Number); const dd = new Date(Date.UTC(y, m - 1, day)); dd.setUTCDate(dd.getUTCDate() + days); return dd.toISOString().slice(0, 10); }
export function getRangeForPreset(preset: RangePreset, custom?: DateRange): DateRange { const hoy = getLimaDateStr(); if (preset === 'hoy') return { desde: hoy, hasta: hoy }; if (preset === '7dias') return { desde: addDaysLima(hoy, -6), hasta: hoy }; if (preset === '30dias') return { desde: addDaysLima(hoy, -29), hasta: hoy }; if (custom) return custom; return { desde: addDaysLima(hoy, -6), hasta: hoy }; }
function toNumber(v: number | string | null | undefined): number { if (v === null || v === undefined) return 0; if (typeof v === 'number') return v; const n = Number(v); return Number.isFinite(n) ? n : 0; }
function calcMinutesDiff(horaInicio: string, now: Date): number { const start = new Date(horaInicio); return Math.max(0, Math.floor((now.getTime() - start.getTime()) / 60000)); }
function formatDurationMinutes(totalMin: number): string { const h = Math.floor(totalMin / 60); const m = totalMin % 60; if (h <= 0) return `${m} min`; return `${h} h ${String(m).padStart(2, '0')} min`; }
export interface ProduccionOperario { trabajadorId: string; nombre: string; importe: number; piezas: number; horas: number; porHora: number; }
export interface EnTurnoAhora { trabajadorId: string; nombre: string; horaInicio: string; desdeLabel: string; duracionMin: number; duracionLabel: string; }
export interface TurnoRevision { id: number; trabajadorId: string; nombre: string; fecha: string; motivo: 'anomalia' | 'cierre_instantaneo' | 'mas_12h'; label: string; detalle: string; }
type PerfilLite = Pick<PerfilRow, 'id' | 'nombres' | 'apellidos' | 'rol'>;
type RegistroWithJoins = RegistroRow & { trabajador?: PerfilLite | null; operacion?: (OperacionRow & { prenda?: PrendaRow | null }) | null; color?: ColorRow | null; };
export function useTallerDashboard(range: DateRange) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<{ totalOperarios: number; totalPiezas: number; totalImporte: number; produccionPorOperario: ProduccionOperario[]; enTurnoAhora: EnTurnoAhora[]; paraRevisar: TurnoRevision[]; lastUpdated: Date | null; }>({ totalOperarios: 0, totalPiezas: 0, totalImporte: 0, produccionPorOperario: [], enTurnoAhora: [], paraRevisar: [], lastUpdated: null });
  const fetchData = useCallback(async () => {
    try {
      const { data: perfiles, error: errPerfiles } = await supabase.from('perfiles').select('id, nombres, apellidos, rol').eq('rol', 'trabajador');
      if (errPerfiles) throw errPerfiles;
      const perfilesMap = new Map<string, PerfilLite>();
      for (const p of (perfiles ?? []) as PerfilLite[]) { const tid = p.id; if (!tid) continue; perfilesMap.set(tid, p); }
      const { data: registros, error: errReg } = await supabase.from('registros_produccion').select('*').gte('fecha_trabajo', range.desde).lte('fecha_trabajo', range.hasta).order('fecha_trabajo', { ascending: false }).limit(2000);
      if (errReg) throw errReg;
      const { data: turnosRango, error: errTurnos } = await supabase.from('turnos').select('*').gte('fecha', range.desde).lte('fecha', range.hasta).order('fecha', { ascending: false }).limit(2000);
      if (errTurnos) throw errTurnos;
      const { data: turnosAbiertos } = await supabase.from('turnos').select('*').eq('estado', 'abierto');
      const mapProd = new Map<string, { piezas: number; importe: number }>();
      let totalPiezas = 0; let totalImporte = 0;
      for (const reg of (registros ?? []) as RegistroRow[]) { const tid = reg.trabajador_id; if (!tid) continue; const cantidad = toNumber(reg.cantidad); const precio = toNumber(reg.precio_aplicado); const importe = cantidad * precio; totalPiezas += cantidad; totalImporte += importe; const prev = mapProd.get(tid) ?? { piezas: 0, importe: 0 }; mapProd.set(tid, { piezas: prev.piezas + cantidad, importe: prev.importe + importe }); }
      const horasMap = new Map<string, number>();
      for (const t of (turnosRango ?? []) as TurnoRow[]) { const tid = t.trabajador_id; if (!tid) continue; if (t.estado !== 'cerrado') continue; const h = toNumber(t.total_horas); horasMap.set(tid, (horasMap.get(tid) ?? 0) + h); }
      const produccionPorOperario: ProduccionOperario[] = [];
      for (const [tid, v] of mapProd.entries()) { const perfil = perfilesMap.get(tid); const nombre = perfil ? `${perfil.nombres} ${perfil.apellidos}`.trim() : tid.slice(0, 8); const horas = horasMap.get(tid) ?? 0; const porHora = horas > 0 ? v.importe / horas : 0; produccionPorOperario.push({ trabajadorId: tid, nombre, importe: v.importe, piezas: v.piezas, horas, porHora }); }
      produccionPorOperario.sort((a, b) => b.importe - a.importe);
      const enTurnoAhora: EnTurnoAhora[] = []; const now = new Date();
      for (const t of (turnosAbiertos ?? []) as TurnoRow[]) { const tid = t.trabajador_id; if (!tid) continue; const perfil = perfilesMap.get(tid); if (!perfil) continue; const durMin = calcMinutesDiff(t.hora_inicio, now); const hora = new Date(t.hora_inicio).toLocaleTimeString('es-PE', { timeZone: 'America/Lima', hour: '2-digit', minute: '2-digit' }); enTurnoAhora.push({ trabajadorId: tid, nombre: `${perfil.nombres} ${perfil.apellidos}`.trim(), horaInicio: t.hora_inicio, desdeLabel: hora, duracionMin: durMin, duracionLabel: formatDurationMinutes(durMin) }); }
      enTurnoAhora.sort((a, b) => a.horaInicio.localeCompare(b.horaInicio));
      const paraRevisar: TurnoRevision[] = []; const allTurnos = [...((turnosRango as TurnoRow[]) ?? []), ...((turnosAbiertos as TurnoRow[]) ?? [])]; const seen = new Set<number>();
      for (const t of allTurnos) { if (seen.has(t.id)) continue; seen.add(t.id); const tid = t.trabajador_id; if (!tid) continue; if (!t.es_anomalo) continue; const perfil = perfilesMap.get(tid); const nombre = perfil ? `${perfil.nombres} ${perfil.apellidos}`.trim() : 'Operario'; const horas = toNumber(t.total_horas); let motivo: TurnoRevision['motivo'] = 'anomalia'; let label = 'Turno anómalo'; let detalle = `${t.fecha} · ${horas} h`; if (horas > 12) { motivo = 'mas_12h'; label = 'Turno anómalo · más de 12 h'; detalle = `${nombre} · ${new Date(t.fecha).toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric' })} · ${Math.floor(horas)} h ${Math.round((horas % 1) * 60)} min`; } else if (horas < 0.1) { motivo = 'cierre_instantaneo'; label = 'Turno cerrado casi al instante'; const mins = Math.round(horas * 60); detalle = `${nombre} · ${new Date(t.fecha).toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric' })} · ${mins} min`; } else { detalle = `${nombre} · ${new Date(t.fecha).toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric' })} · ${horas} h`; } paraRevisar.push({ id: t.id, trabajadorId: tid, nombre, fecha: t.fecha, motivo, label, detalle }); }
      setData({ totalOperarios: mapProd.size, totalPiezas, totalImporte, produccionPorOperario, enTurnoAhora, paraRevisar: paraRevisar.slice(0, 10), lastUpdated: new Date() });
      setError(null);
    } catch (e) { const msg = e instanceof Error ? e.message : 'Error al cargar taller'; setError(msg); } finally { setLoading(false); }
  }, [range.desde, range.hasta]);
  useEffect(() => { void fetchData(); }, [fetchData]);
  return { ...data, loading, error, refetch: fetchData };
}
export function useOperariosRanking(range: DateRange) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [state, setState] = useState<{ produccionPorOperario: ProduccionOperario[]; totalPiezas: number; totalImporte: number; diasCerrados: Map<string, number>; totalHoras: number; lastUpdated: Date | null; }>({ produccionPorOperario: [], totalPiezas: 0, totalImporte: 0, diasCerrados: new Map(), totalHoras: 0, lastUpdated: null });
  const mediana = useMemo(() => { const porHoras = state.produccionPorOperario.map((p) => p.porHora).filter((n) => n > 0).sort((a, b) => a - b); return porHoras.length ? porHoras[Math.floor(porHoras.length / 2)] : 0; }, [state.produccionPorOperario]);
  const fetchData = useCallback(async () => {
    try {
      const { data: perfiles } = await supabase.from('perfiles').select('id, nombres, apellidos, rol').eq('rol', 'trabajador');
      const perfilesMap = new Map<string, PerfilLite>();
      for (const p of (perfiles ?? []) as PerfilLite[]) { const tid = p.id; if (!tid) continue; perfilesMap.set(tid, p); }
      const { data: registros } = await supabase.from('registros_produccion').select('*').gte('fecha_trabajo', range.desde).lte('fecha_trabajo', range.hasta).limit(2000);
      const { data: turnos } = await supabase.from('turnos').select('trabajador_id, total_horas, fecha').gte('fecha', range.desde).lte('fecha', range.hasta).eq('estado', 'cerrado');
      const mapProd = new Map<string, { piezas: number; importe: number }>();
      let totalPiezas = 0; let totalImporte = 0;
      for (const reg of (registros ?? []) as RegistroRow[]) { const tid = reg.trabajador_id; if (!tid) continue; const cantidad = toNumber(reg.cantidad); const precio = toNumber(reg.precio_aplicado); totalPiezas += cantidad; totalImporte += cantidad * precio; const prev = mapProd.get(tid) ?? { piezas: 0, importe: 0 }; mapProd.set(tid, { piezas: prev.piezas + cantidad, importe: prev.importe + cantidad * precio }); }
      const horasMap = new Map<string, number>();
      for (const t of (turnos ?? []) as TurnoRow[]) { const tid = t.trabajador_id; if (!tid) continue; horasMap.set(tid, (horasMap.get(tid) ?? 0) + toNumber(t.total_horas)); }
      const produccionPorOperario: ProduccionOperario[] = [];
      for (const [tid, v] of mapProd.entries()) { const perfil = perfilesMap.get(tid); const nombre = perfil ? `${perfil.nombres} ${perfil.apellidos}`.trim() : tid.slice(0, 8); const horas = horasMap.get(tid) ?? 0; produccionPorOperario.push({ trabajadorId: tid, nombre, importe: v.importe, piezas: v.piezas, horas, porHora: horas > 0 ? v.importe / horas : 0 }); }
      produccionPorOperario.sort((a, b) => b.importe - a.importe);
      const horasTotales = (turnos ?? []).reduce((acc: number, t: { total_horas: number | null }) => acc + toNumber(t.total_horas), 0);
      const diasMap = new Map<string, Set<string>>();
      for (const t of (turnos ?? []) as { trabajador_id: string; fecha: string }[]) { const tid = t.trabajador_id; if (!tid) continue; if (!diasMap.has(tid)) diasMap.set(tid, new Set()); diasMap.get(tid)!.add(t.fecha); }
      const diasCount = new Map<string, number>(); for (const [k, v] of diasMap) diasCount.set(k, v.size);
      setState({ produccionPorOperario, totalPiezas, totalImporte, diasCerrados: diasCount, totalHoras: horasTotales, lastUpdated: new Date() });
      setError(null);
    } catch (e) { setError(e instanceof Error ? e.message : 'Error'); } finally { setLoading(false); }
  }, [range.desde, range.hasta]);
  useEffect(() => { void fetchData(); }, [fetchData]);
  return { produccionPorOperario: state.produccionPorOperario, totalPiezas: state.totalPiezas, totalImporte: state.totalImporte, diasCerrados: state.diasCerrados, totalHoras: state.totalHoras, lastUpdated: state.lastUpdated, mediana, loading, error, refetch: fetchData };
}
export function useTurnosMonitor(fecha: string) {
  const [loading, setLoading] = useState(true); const [error, setError] = useState<string | null>(null); const [turnosHoy, setTurnosHoy] = useState<TurnoRow[]>([]); const [perfiles, setPerfiles] = useState<PerfilLite[]>([]); const [recientes, setRecientes] = useState<TurnoRow[]>([]);
  const fetchData = useCallback(async () => {
    try { const { data: perf } = await supabase.from('perfiles').select('id, nombres, apellidos, rol').eq('rol', 'trabajador').order('nombres'); setPerfiles((perf as PerfilLite[]) ?? []); const { data: hoy } = await supabase.from('turnos').select('*').eq('fecha', fecha).order('hora_inicio', { ascending: true }); setTurnosHoy((hoy as TurnoRow[]) ?? []); const { data: rec } = await supabase.from('turnos').select('*').order('fecha', { ascending: false }).order('hora_inicio', { ascending: false }).limit(30); setRecientes((rec as TurnoRow[]) ?? []); setError(null); } catch (e) { setError(e instanceof Error ? e.message : 'Error turnos'); } finally { setLoading(false); }
  }, [fecha]);
  useEffect(() => { void fetchData(); }, [fetchData]);
  const ganttData = useMemo(() => { return perfiles.map((p) => { const t = turnosHoy.find((x) => { const tid = x.trabajador_id; if (!tid) return false; return tid === p.id; }); return { perfil: p, turno: t ?? null }; }); }, [perfiles, turnosHoy]);
  return { ganttData, recientes, perfiles, loading, error, refetch: fetchData };
}
export interface HistorialFiltros { search: string; desde: string; hasta: string; operarioId: string; prendaId: string; colorId: string; page: number; pageSize: number; }
export function useHistorialGlobal(filtros: HistorialFiltros) {
  const [loading, setLoading] = useState(true); const [error, setError] = useState<string | null>(null); const [rows, setRows] = useState<RegistroWithJoins[]>([]); const [total, setTotal] = useState(0); const [totales, setTotales] = useState({ piezas: 0, importe: 0 });
  const fetchData = useCallback(async () => {
    try {
      let query = supabase.from('registros_produccion').select(`*, trabajador:perfiles!trabajador_id(id, nombres, apellidos), operacion:operaciones!operacion_id(id, nombre, prenda_id, creado_en, prenda:prendas!prenda_id(id, nombre, codigo, creado_en)), color:colores!color_id(id, nombre, codigo_hex, creado_en)`, { count: 'exact' }).gte('fecha_trabajo', filtros.desde).lte('fecha_trabajo', filtros.hasta).order('fecha_trabajo', { ascending: false }).order('created_at', { ascending: false });
      if (filtros.operarioId !== 'todos' && filtros.operarioId) { const trabajadorId = filtros.operarioId; if (!trabajadorId) return; query = query.eq('trabajador_id', trabajadorId); }
      if (filtros.prendaId !== 'todos' && filtros.prendaId) { const { data: ops } = await supabase.from('operaciones').select('id').eq('prenda_id', Number(filtros.prendaId)); const ids = (ops ?? []).map((o: { id: number }) => o.id); if (ids.length) query = query.in('operacion_id', ids); else { setRows([]); setTotal(0); setTotales({ piezas: 0, importe: 0 }); setLoading(false); return; } }
      if (filtros.colorId !== 'todos' && filtros.colorId) { query = query.eq('color_id', Number(filtros.colorId)); }
      if (filtros.search.trim()) { const s = filtros.search.trim(); query = query.or(`lote.ilike.%${s}%`); }
      const from = (filtros.page - 1) * filtros.pageSize; const to = from + filtros.pageSize - 1;
      const { data, error, count } = await query.range(from, to); if (error) throw error; setRows((data as unknown as RegistroWithJoins[]) ?? []); setTotal(count ?? 0);
      let qTot = supabase.from('registros_produccion').select('cantidad, precio_aplicado, operacion_id, trabajador_id').gte('fecha_trabajo', filtros.desde).lte('fecha_trabajo', filtros.hasta);
      if (filtros.operarioId !== 'todos' && filtros.operarioId) { const tid = filtros.operarioId; if (!tid) return; qTot = qTot.eq('trabajador_id', tid); }
      if (filtros.colorId !== 'todos' && filtros.colorId) qTot = qTot.eq('color_id', Number(filtros.colorId));
      if (filtros.prendaId !== 'todos' && filtros.prendaId) { const { data: ops } = await supabase.from('operaciones').select('id').eq('prenda_id', Number(filtros.prendaId)); const ids = (ops ?? []).map((o: { id: number }) => o.id); if (ids.length) qTot = qTot.in('operacion_id', ids); }
      const { data: totData } = await qTot.limit(5000); let piezas = 0; let importe = 0; for (const r of (totData ?? []) as { cantidad: number; precio_aplicado: number }[]) { const c = toNumber(r.cantidad); const p = toNumber(r.precio_aplicado); piezas += c; importe += c * p; } setTotales({ piezas, importe }); setError(null);
    } catch (e) { setError(e instanceof Error ? e.message : 'Error historial'); } finally { setLoading(false); }
  }, [filtros]);
  useEffect(() => { void fetchData(); }, [fetchData]);
  return { rows, total, totales, loading, error, refetch: fetchData };
}
export function usePrendasAdmin() {
  const [loading, setLoading] = useState(true); const [error, setError] = useState<string | null>(null); const [prendas, setPrendas] = useState<{ id: number; codigo: string; nombre: string; activo: boolean; operacionesCount: number }[]>([]);
  const fetchData = useCallback(async () => {
    try {
      const { data: prendasData, error: e1 } = await supabase.from('prendas').select('id, codigo, nombre, activo, creado_en').order('codigo');
      if (e1) throw e1;
      const { data: ops, error: e2 } = await supabase.from('operaciones').select('id, prenda_id, activo, creado_en');
      if (e2) throw e2;
      const countMap = new Map<number, number>();
      for (const o of (ops ?? []) as { prenda_id: number }[]) { const pid = o.prenda_id; if (!pid) continue; countMap.set(pid, (countMap.get(pid) ?? 0) + 1); }
      const mapped = (prendasData ?? []).map((p: PrendaRow) => ({ id: p.id, codigo: p.codigo, nombre: p.nombre, activo: Boolean(p.activo), operacionesCount: countMap.get(p.id) ?? 0 }));
      setPrendas(mapped); setError(null);
    } catch (e) { setError(e instanceof Error ? e.message : 'Error prendas'); } finally { setLoading(false); }
  }, []);
  useEffect(() => { void fetchData(); }, [fetchData]);
  return { prendas, loading, error, refetch: fetchData };
}
export function useOperacionesAdmin(prendaId: number | null) {
  const [loading, setLoading] = useState(true); const [error, setError] = useState<string | null>(null); const [operaciones, setOperaciones] = useState<{ id: number; prenda_id: number; nombre: string; precio_fijo: number; tiempo_estimado_minutos: number; activo: boolean | null }[]>([]); const [prenda, setPrenda] = useState<PrendaRow | null>(null);
  const fetchData = useCallback(async () => {
    if (prendaId === null) { setOperaciones([]); setPrenda(null); setLoading(false); return; }
    try {
      const { data: pr } = await supabase.from('prendas').select('id, codigo, nombre, activo, creado_en').eq('id', prendaId).single();
      setPrenda(pr as PrendaRow | null);
      const { data, error } = await supabase.from('operaciones').select('id, prenda_id, nombre, precio_fijo, tiempo_estimado_minutos, activo, creado_en').eq('prenda_id', prendaId).order('id');
      if (error) throw error;
      setOperaciones((data ?? []).map((o: OperacionRow) => ({ id: o.id, prenda_id: o.prenda_id, nombre: o.nombre, precio_fijo: toNumber(o.precio_fijo), tiempo_estimado_minutos: toNumber(o.tiempo_estimado_minutos), activo: o.activo })));
      setError(null);
    } catch (e) { setError(e instanceof Error ? e.message : 'Error operaciones'); } finally { setLoading(false); }
  }, [prendaId]);
  useEffect(() => { void fetchData(); }, [fetchData]);
  return { operaciones, prenda, loading, error, refetch: fetchData };
}
export function useColoresAdmin() {
  const [loading, setLoading] = useState(true); const [error, setError] = useState<string | null>(null); const [colores, setColores] = useState<ColorRow[]>([]);
  const fetchData = useCallback(async () => {
    try { const { data, error } = await supabase.from('colores').select('id, nombre, codigo_hex, activo, creado_en').order('nombre'); if (error) throw error; setColores((data as ColorRow[]) ?? []); setError(null); } catch (e) { setError(e instanceof Error ? e.message : 'Error colores'); } finally { setLoading(false); }
  }, []);
  useEffect(() => { void fetchData(); }, [fetchData]);
  return { colores, loading, error, refetch: fetchData };
}
