import { useCallback, useEffect, useMemo, useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import type { Database } from '../../types/supabase';
import {
  rangoDePreset,
  toNumber,
  type PresetRango,
  type RangoFechas,
} from '../lib/format';
import {
  calcularTotalesResumen,
  contarTurnosAnomalos,
  medianaPorHora,
  obtenerOperarios,
  obtenerPanelTaller,
  obtenerResumenOperarios,
  obtenerTurnosDelDia,
  obtenerTurnosRecientes,
  type PanelTaller,
  type ResumenOperario,
  type TurnoAdmin,
} from '../../features/admin/services/adminService';

export function useRangoFechas(inicial: Exclude<PresetRango, 'custom'> = '7dias') {
  const [preset, setPreset] = useState<PresetRango>(inicial);
  const [manual, setManual] = useState<RangoFechas | null>(null);
  const rango = useMemo<RangoFechas>(() => (preset === 'custom' && manual ? manual : rangoDePreset(preset === 'custom' ? inicial : preset)), [preset, manual, inicial]);
  const elegirPreset = useCallback((p: Exclude<PresetRango, 'custom'>) => setPreset(p), []);
  const elegirRango = useCallback((r: RangoFechas) => { setManual(r); setPreset('custom'); }, []);
  return { preset, rango, elegirPreset, elegirRango };
}

export function useAhora(intervaloMs = 30_000): number {
  const [ahora, setAhora] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setAhora(Date.now()), intervaloMs);
    return () => window.clearInterval(id);
  }, [intervaloMs]);
  return ahora;
}

const REFRESCO_MS = 60_000;

export function useTallerPanel(rango: RangoFechas) {
  return useQuery<PanelTaller, Error>({
    queryKey: ['admin', 'taller', rango.desde, rango.hasta],
    queryFn: () => obtenerPanelTaller(rango),
    placeholderData: keepPreviousData,
    refetchInterval: REFRESCO_MS,
    staleTime: 30_000,
  });
}

export function useOperariosResumen(rango: RangoFechas) {
  const consulta = useQuery<ResumenOperario[], Error>({
    queryKey: ['admin', 'operarios', rango.desde, rango.hasta],
    queryFn: () => obtenerResumenOperarios(rango),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });
  const resumen = consulta.data;
  const totales = useMemo(() => (resumen ? calcularTotalesResumen(resumen) : null), [resumen]);
  const mediana = useMemo(() => (resumen ? medianaPorHora(resumen) : null), [resumen]);
  return { ...consulta, totales, mediana };
}

export function useTurnosMonitor(fecha: string, soloAnomalos: boolean) {
  const operarios = useQuery({ queryKey: ['admin', 'operarios-lista'], queryFn: obtenerOperarios, staleTime: 5 * 60_000 });
  const delDia = useQuery<TurnoAdmin[], Error>({
    queryKey: ['admin', 'turnos', 'dia', fecha],
    queryFn: () => obtenerTurnosDelDia(fecha),
    placeholderData: keepPreviousData,
    refetchInterval: REFRESCO_MS,
    staleTime: 30_000,
  });
  const recientes = useQuery<TurnoAdmin[], Error>({
    queryKey: ['admin', 'turnos', 'recientes', soloAnomalos],
    queryFn: () => obtenerTurnosRecientes(soloAnomalos),
    placeholderData: keepPreviousData,
    refetchInterval: REFRESCO_MS,
    staleTime: 30_000,
  });
  const anomalos = useQuery<number, Error>({
    queryKey: ['admin', 'turnos', 'anomalos'],
    queryFn: contarTurnosAnomalos,
    refetchInterval: REFRESCO_MS,
    staleTime: 30_000,
  });
  const refrescar = useCallback(() => {
    void Promise.all([operarios.refetch(), delDia.refetch(), recientes.refetch(), anomalos.refetch()]);
  }, [operarios, delDia, recientes, anomalos]);
  const actualizadoEn = Math.max(delDia.dataUpdatedAt, recientes.dataUpdatedAt, 0);
  const error = delDia.error ?? recientes.error ?? operarios.error ?? null;
  return { operarios, delDia, recientes, anomalos, refrescar, actualizadoEn, error };
}

type PerfilRow = Database['public']['Tables']['perfiles']['Row'];
type RegistroRow = Database['public']['Tables']['registros_produccion']['Row'];
type PrendaRow = Database['public']['Tables']['prendas']['Row'];
type OperacionRow = Database['public']['Tables']['operaciones']['Row'];
type ColorRow = Database['public']['Tables']['colores']['Row'];
export type DateRange = RangoFechas;
export type RangePreset = PresetRango;
export function getRangeForPreset(preset: RangePreset, custom?: DateRange): DateRange {
  if (preset === 'custom') return custom ?? rangoDePreset('7dias');
  return rangoDePreset(preset);
}
type PerfilLite = Pick<PerfilRow, 'id' | 'nombres' | 'apellidos' | 'rol'>;
type RegistroWithJoins = RegistroRow & { trabajador?: PerfilLite | null; operacion?: (OperacionRow & { prenda?: PrendaRow | null }) | null; color?: ColorRow | null; };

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