import { useCallback, useEffect, useMemo, useState } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient, type QueryKey } from '@tanstack/react-query';
import { rangoDePreset, type PresetRango, type RangoFechas } from '../lib/format';
import {
  calcularTotalesResumen,
  contarTurnosAnomalos,
  medianaPorHora,
  obtenerColores,
  obtenerOperaciones,
  obtenerOperarios,
  obtenerPanelTaller,
  obtenerPrendas,
  obtenerRegistros,
  obtenerResumenOperarios,
  obtenerTurnosDelDia,
  obtenerTurnosRecientes,
  type ColorAdmin,
  type FiltrosRegistros,
  type OperacionAdmin,
  type PaginaRegistros,
  type PanelTaller,
  type PrendaAdmin,
  type ResumenOperario,
  type TurnoAdmin,
} from '../../features/admin/services/adminService';

// =====================================================================
// Hooks del panel del administrador: leen y escriben a través del 
// servicio, con TanStack Query.
// =====================================================================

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

// =====================================================================
// Registros
// =====================================================================
export const FILAS_POR_PAGINA = 10;

export function useDebounce<T>(valor: T, ms = 350): T {
  const [retrasado, setRetrasado] = useState(valor);
  useEffect(() => {
    const id = window.setTimeout(() => setRetrasado(valor), ms);
    return () => window.clearTimeout(id);
  }, [valor, ms]);
  return retrasado;
}

export function useRegistros(filtros: FiltrosRegistros, pagina: number, habilitado = true) {
  return useQuery<PaginaRegistros, Error>({
    queryKey: ['admin', 'registros', filtros, pagina],
    queryFn: () => obtenerRegistros(filtros, pagina, FILAS_POR_PAGINA),
    placeholderData: keepPreviousData,
    enabled: habilitado,
    staleTime: 15_000,
  });
}

export function useOpcionesRegistros() {
  const operarios = useQuery({ queryKey: ['admin', 'operarios-lista'], queryFn: obtenerOperarios, staleTime: 5 * 60_000 });
  const prendas = useQuery({ queryKey: ['admin', 'prendas'], queryFn: obtenerPrendas, staleTime: 60_000 });
  const colores = useQuery({ queryKey: ['admin', 'colores'], queryFn: obtenerColores, staleTime: 60_000 });
  return { operarios: operarios.data ?? [], prendas: prendas.data ?? [], colores: colores.data ?? [] };
}

// =====================================================================
// Catálogos (Prendas, Operaciones, Colores)
// =====================================================================
export function usePrendas() {
  return useQuery<PrendaAdmin[], Error>({ queryKey: ['admin', 'prendas'], queryFn: obtenerPrendas, staleTime: 30_000 });
}

export function useColores() {
  return useQuery<ColorAdmin[], Error>({ queryKey: ['admin', 'colores'], queryFn: obtenerColores, staleTime: 30_000 });
}

export function useOperaciones(prendaId: number | null) {
  return useQuery<OperacionAdmin[], Error>({
    queryKey: ['admin', 'operaciones', prendaId],
    queryFn: () => obtenerOperaciones(prendaId as number),
    enabled: prendaId !== null,
    staleTime: 30_000,
  });
}

export function useMutacionAdmin<Args>(accion: (args: Args) => Promise<void>, invalidar: QueryKey[]) {
  const cliente = useQueryClient();
  return useMutation<void, Error, Args>({
    mutationFn: accion,
    onSuccess: async () => {
      await Promise.all(invalidar.map((queryKey) => cliente.invalidateQueries({ queryKey })));
    },
  });
}