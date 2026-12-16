import { supabase } from '../../../shared/lib/supabase';
import type { Database } from '../../../types/supabase';
import { toNumber, validarRango, type RangoFechas } from '../../../shared/lib/format';

type Tablas = Database['public']['Tables'];
type ArgsRegistros = Database['public']['Functions']['admin_registros']['Args'];

// =====================================================================
// Errores
// =====================================================================
export class AdminServiceError extends Error {
  readonly codigo?: string;
  constructor(mensaje: string, codigo?: string) {
    super(mensaje);
    this.name = 'AdminServiceError';
    this.codigo = codigo;
  }
}

interface ErrorLike { message?: string; code?: string; details?: string }

/** Convierte cualquier error de Supabase o de red en un mensaje en español. */
export function traducirError(e: unknown): AdminServiceError {
  if (e instanceof AdminServiceError) return e;
  const err: ErrorLike = typeof e === 'object' && e !== null ? (e as ErrorLike) : { message: String(e) };
  const texto = `${err.message ?? ''} ${err.details ?? ''}`;
  const codigo = err.code;

  if (/failed to fetch|networkerror|load failed|network request failed/i.test(texto)) {
    return new AdminServiceError('No se pudo conectar con el servidor. Verifica tu conexión a internet.', 'red');
  }
  switch (codigo) {
    case 'LK001': return new AdminServiceError('La cantidad debe ser un entero mayor que 0.', codigo);
    case 'LK002': return new AdminServiceError('La operación no existe.', codigo);
    case 'LK003': return new AdminServiceError('La operación no tiene una tarifa válida.', codigo);
    case 'LK004': return new AdminServiceError('Un bulto guardado no se puede modificar.', codigo);
    case '23505':
      if (/prendas_codigo/i.test(texto)) return new AdminServiceError('Ya existe una prenda con ese código.', codigo);
      if (/colores_nombre/i.test(texto)) return new AdminServiceError('Ya existe un color con ese nombre.', codigo);
      return new AdminServiceError('Ya existe un registro con esos datos.', codigo);
    case '23503': return new AdminServiceError('No se puede hacer: hay registros que dependen de este dato.', codigo);
    case '23514': return new AdminServiceError('Algún valor no es válido. Revisa que el precio sea mayor que 0 y el color tenga el formato #RRGGBB.', codigo);
    case '23502': return new AdminServiceError('Falta un dato obligatorio.', codigo);
    case '42501': return new AdminServiceError('No tienes permiso para hacer esto.', codigo);
    case 'PGRST301': return new AdminServiceError('Tu sesión venció. Cierra sesión y vuelve a entrar.', codigo);
    default:
  }
  if (/row-level security|permission denied/i.test(texto)) return new AdminServiceError('No tienes permiso para hacer esto.', codigo);
  if (/jwt expired/i.test(texto)) return new AdminServiceError('Tu sesión venció. Cierra sesión y vuelve a entrar.', codigo);
  return new AdminServiceError('Ocurrió un error inesperado. Intenta nuevamente.', codigo);
}

// =====================================================================
// Operarios
// =====================================================================
export interface OperarioOpcion { id: string; nombre: string }

export async function obtenerOperarios(): Promise<OperarioOpcion[]> {
  const { data, error } = await supabase
    .from('perfiles')
    .select('id, nombres, apellidos')
    .eq('rol', 'trabajador')
    .order('apellidos')
    .order('nombres');
  if (error) throw traducirError(error);
  return (data ?? []).map((p) => ({ id: p.id, nombre: `${p.nombres} ${p.apellidos}`.trim() }));
}

async function mapaNombres(): Promise<Map<string, string>> {
  return new Map((await obtenerOperarios()).map((o) => [o.id, o.nombre]));
}

// =====================================================================
// Resumen por operario (pantallas Taller y Operarios)
// =====================================================================
export interface ResumenOperario {
  trabajadorId: string;
  nombre: string;
  piezas: number;
  importe: number;
  /** Horas de los días con todos sus turnos cerrados. */
  horasCerradas: number;
  /** Importe ganado en esos mismos días. */
  importeCerrado: number;
  diasCerrados: number;
  /** importeCerrado / horasCerradas; null si no hay horas cerradas. */
  porHora: number | null;
}

export async function obtenerResumenOperarios(rango: RangoFechas): Promise<ResumenOperario[]> {
  const mensaje = validarRango(rango.desde, rango.hasta);
  if (mensaje) throw new AdminServiceError(mensaje);
  const { data, error } = await supabase.rpc('admin_resumen_operarios', { p_desde: rango.desde, p_hasta: rango.hasta });
  if (error) throw traducirError(error);
  return (data ?? []).map((r) => {
    const horasCerradas = toNumber(r.horas_cerradas);
    const importeCerrado = toNumber(r.importe_cerrado);
    return {
      trabajadorId: r.trabajador_id,
      nombre: `${r.nombres} ${r.apellidos}`.trim(),
      piezas: toNumber(r.piezas),
      importe: toNumber(r.importe),
      horasCerradas,
      importeCerrado,
      diasCerrados: toNumber(r.dias_cerrados),
      porHora: horasCerradas > 0 ? importeCerrado / horasCerradas : null,
    };
  });
}

export interface TotalesResumen {
  piezas: number;
  importe: number;
  horas: number;
  /** Promedio ponderado del taller: importe de días cerrados / horas cerradas. */
  porHora: number | null;
  conProduccion: number;
}

export function calcularTotalesResumen(resumen: ResumenOperario[]): TotalesResumen {
  let piezas = 0, importe = 0, horas = 0, importeCerrado = 0, conProduccion = 0;
  for (const r of resumen) {
    piezas += r.piezas;
    importe += r.importe;
    horas += r.horasCerradas;
    importeCerrado += r.importeCerrado;
    if (r.piezas > 0) conProduccion += 1;
  }
  return { piezas, importe, horas, porHora: horas > 0 ? importeCerrado / horas : null, conProduccion };
}

/** Mediana del $/hora entre los operarios que tienen horas cerradas (promedio de los dos centrales si son pares). */
export function medianaPorHora(resumen: ResumenOperario[]): number | null {
  const v = resumen.flatMap((r) => (r.porHora === null ? [] : [r.porHora])).sort((a, b) => a - b);
  if (v.length === 0) return null;
  const mitad = Math.floor(v.length / 2);
  return v.length % 2 === 1 ? v[mitad] : (v[mitad - 1] + v[mitad]) / 2;
}

// =====================================================================
// Turnos
// =====================================================================
export type MotivoRevision = 'mas_12h' | 'cierre_inmediato' | 'revisar';

export interface TurnoAdmin {
  id: number;
  trabajadorId: string;
  nombre: string;
  fecha: string;
  horaInicio: string;
  horaFin: string | null;
  /** Horas cerradas (decimal). Un turno abierto no tiene todavía. */
  horas: number | null;
  estado: 'abierto' | 'cerrado';
  esAnomalo: boolean;
  motivo: MotivoRevision | null;
}

export function motivoAnomalia(esAnomalo: boolean, horas: number | null): MotivoRevision | null {
  if (!esAnomalo) return null;
  if (horas !== null && horas > 12) return 'mas_12h';
  if (horas !== null && horas < 0.1) return 'cierre_inmediato';
  return 'revisar';
}

export function etiquetaMotivo(m: MotivoRevision): string {
  if (m === 'mas_12h') return 'Anómalo · más de 12 h';
  if (m === 'cierre_inmediato') return 'Anómalo · cierre inmediato';
  return 'Anómalo · revisar';
}

type TurnoRow = Tablas['turnos']['Row'];

function aTurnoAdmin(t: TurnoRow, nombres: Map<string, string>): TurnoAdmin {
  const horas = t.total_horas === null ? null : toNumber(t.total_horas);
  const esAnomalo = Boolean(t.es_anomalo);
  return {
    id: t.id,
    trabajadorId: t.trabajador_id,
    nombre: nombres.get(t.trabajador_id) ?? 'Operario',
    fecha: t.fecha,
    horaInicio: t.hora_inicio,
    horaFin: t.hora_fin,
    horas,
    estado: t.estado === 'abierto' ? 'abierto' : 'cerrado',
    esAnomalo,
    motivo: motivoAnomalia(esAnomalo, horas),
  };
}

export async function obtenerTurnosAbiertos(): Promise<TurnoAdmin[]> {
  const [{ data, error }, nombres] = await Promise.all([
    supabase.from('turnos').select('*').eq('estado', 'abierto').order('hora_inicio'),
    mapaNombres(),
  ]);
  if (error) throw traducirError(error);
  return (data ?? []).map((t) => aTurnoAdmin(t, nombres));
}

export async function obtenerTurnosDelDia(fecha: string): Promise<TurnoAdmin[]> {
  const mensaje = validarRango(fecha, fecha);
  if (mensaje) throw new AdminServiceError(mensaje);
  const [{ data, error }, nombres] = await Promise.all([
    supabase.from('turnos').select('*').eq('fecha', fecha).order('hora_inicio'),
    mapaNombres(),
  ]);
  if (error) throw traducirError(error);
  return (data ?? []).map((t) => aTurnoAdmin(t, nombres));
}

/** Últimos turnos; con soloAnomalos filtra sobre todos los turnos (no solo sobre los últimos). */
export async function obtenerTurnosRecientes(soloAnomalos: boolean, limite = 30): Promise<TurnoAdmin[]> {
  let consulta = supabase.from('turnos').select('*');
  if (soloAnomalos) consulta = consulta.eq('es_anomalo', true);
  const [{ data, error }, nombres] = await Promise.all([
    consulta.order('fecha', { ascending: false }).order('hora_inicio', { ascending: false }).limit(limite),
    mapaNombres(),
  ]);
  if (error) throw traducirError(error);
  return (data ?? []).map((t) => aTurnoAdmin(t, nombres));
}

export async function contarTurnosAnomalos(): Promise<number> {
  const { count, error } = await supabase.from('turnos').select('id', { count: 'exact', head: true }).eq('es_anomalo', true);
  if (error) throw traducirError(error);
  return count ?? 0;
}

export interface TurnosParaRevisar { items: TurnoAdmin[]; total: number }

/** Turnos anómalos dentro del rango (los más recientes primero). */
export async function obtenerTurnosParaRevisar(rango: RangoFechas, limite = 20): Promise<TurnosParaRevisar> {
  const mensaje = validarRango(rango.desde, rango.hasta);
  if (mensaje) throw new AdminServiceError(mensaje);
  const [{ data, error, count }, nombres] = await Promise.all([
    supabase
      .from('turnos')
      .select('*', { count: 'exact' })
      .eq('es_anomalo', true)
      .gte('fecha', rango.desde)
      .lte('fecha', rango.hasta)
      .order('fecha', { ascending: false })
      .order('hora_inicio', { ascending: false })
      .limit(limite),
    mapaNombres(),
  ]);
  if (error) throw traducirError(error);
  const items = (data ?? []).map((t) => aTurnoAdmin(t, nombres));
  return { items, total: count ?? items.length };
}

// =====================================================================
// Panel Taller (una sola carga para toda la pantalla)
// =====================================================================
export interface PanelTaller {
  resumen: ResumenOperario[];
  totales: TotalesResumen;
  enTurno: TurnoAdmin[];
  paraRevisar: TurnosParaRevisar;
  actualizadoEn: Date;
}

export async function obtenerPanelTaller(rango: RangoFechas): Promise<PanelTaller> {
  const [resumen, enTurno, paraRevisar] = await Promise.all([
    obtenerResumenOperarios(rango),
    obtenerTurnosAbiertos(),
    obtenerTurnosParaRevisar(rango),
  ]);
  return { resumen, totales: calcularTotalesResumen(resumen), enTurno, paraRevisar, actualizadoEn: new Date() };
}

// =====================================================================
// Registros (bultos)
// =====================================================================
export interface FiltrosRegistros {
  rango: RangoFechas;
  operarioId?: string;
  prendaId?: number;
  colorId?: number;
  buscar?: string;
}

export interface RegistroAdmin {
  id: number;
  creadoEn: string | null;
  fechaTrabajo: string;
  trabajadorId: string;
  operario: string;
  prendaCodigo: string;
  prendaNombre: string;
  operacion: string;
  color: string;
  colorHex: string | null;
  talla: string;
  lote: string | null;
  cantidad: number;
  tarifa: number;
  importe: number;
}

export interface PaginaRegistros {
  filas: RegistroAdmin[];
  /** Totales de TODO el filtro, no solo de esta página. */
  totalFilas: number;
  totalPiezas: number;
  totalImporte: number;
  /** Página realmente devuelta (si la pedida quedó fuera de rango, es la 1). */
  pagina: number;
}

const MAX_BUSQUEDA = 100;
export const TAMANO_LOTE_EXPORTACION = 1000;
export const MAX_FILAS_EXPORTACION = 50_000;

function argsRegistros(f: FiltrosRegistros, limite: number, desplazamiento: number): ArgsRegistros {
  const args: ArgsRegistros = { p_desde: f.rango.desde, p_hasta: f.rango.hasta, p_limit: limite, p_offset: desplazamiento };
  if (f.operarioId) args.p_operario = f.operarioId;
  if (f.prendaId !== undefined && Number.isInteger(f.prendaId)) args.p_prenda = f.prendaId;
  if (f.colorId !== undefined && Number.isInteger(f.colorId)) args.p_color = f.colorId;
  const buscar = f.buscar?.trim().slice(0, MAX_BUSQUEDA);
  if (buscar) args.p_buscar = buscar;
  return args;
}

async function pedirRegistros(f: FiltrosRegistros, limite: number, desplazamiento: number) {
  const mensaje = validarRango(f.rango.desde, f.rango.hasta);
  if (mensaje) throw new AdminServiceError(mensaje);
  const { data, error } = await supabase.rpc('admin_registros', argsRegistros(f, limite, desplazamiento));
  if (error) throw traducirError(error);
  const filas: RegistroAdmin[] = (data ?? []).map((r) => ({
    id: r.id,
    creadoEn: r.created_at,
    fechaTrabajo: r.fecha_trabajo,
    trabajadorId: r.trabajador_id,
    operario: r.operario,
    prendaCodigo: r.prenda_codigo,
    prendaNombre: r.prenda_nombre,
    operacion: r.operacion,
    color: r.color,
    colorHex: r.color_hex,
    talla: r.talla,
    lote: r.lote,
    cantidad: toNumber(r.cantidad),
    tarifa: toNumber(r.precio_aplicado),
    importe: toNumber(r.importe),
  }));
  const primera = data?.[0];
  return {
    filas,
    totalFilas: primera ? toNumber(primera.total_filas) : 0,
    totalPiezas: primera ? toNumber(primera.total_piezas) : 0,
    totalImporte: primera ? toNumber(primera.total_importe) : 0,
  };
}

export async function obtenerRegistros(f: FiltrosRegistros, pagina = 1, tamano = 10): Promise<PaginaRegistros> {
  const p = Math.max(1, Math.floor(pagina));
  const t = Math.min(Math.max(1, Math.floor(tamano)), TAMANO_LOTE_EXPORTACION);
  const r = await pedirRegistros(f, t, (p - 1) * t);
  if (r.filas.length === 0 && p > 1) return { ...(await pedirRegistros(f, t, 0)), pagina: 1 };
  return { ...r, pagina: p };
}

export interface OpcionesExportacion {
  alProgresar?: (cargadas: number, total: number) => void;
  senal?: AbortSignal;
}

/** Todos los registros del filtro, pedidos de a 1000. Es lo que debe usar cualquier exportación. */
export async function obtenerTodosLosRegistros(f: FiltrosRegistros, opciones: OpcionesExportacion = {}): Promise<RegistroAdmin[]> {
  const acumulado = new Map<number, RegistroAdmin>(); // por id: si entran bultos nuevos a mitad de la descarga no se duplica nada
  let desplazamiento = 0;
  let total = 0;
  do {
    if (opciones.senal?.aborted) throw new AdminServiceError('Exportación cancelada.');
    const lote = await pedirRegistros(f, TAMANO_LOTE_EXPORTACION, desplazamiento);
    total = lote.totalFilas;
    if (total > MAX_FILAS_EXPORTACION) {
      throw new AdminServiceError(`Hay ${total.toLocaleString('en-US')} registros en este filtro. Acota las fechas o el operario (máximo ${MAX_FILAS_EXPORTACION.toLocaleString('en-US')}).`);
    }
    for (const fila of lote.filas) acumulado.set(fila.id, fila);
    desplazamiento += TAMANO_LOTE_EXPORTACION;
    opciones.alProgresar?.(Math.min(acumulado.size, total), total);
    if (lote.filas.length === 0) break;
  } while (desplazamiento < total);
  return [...acumulado.values()];
}

// =====================================================================
// Validaciones de catálogos (también sirven para validar en el formulario)
// =====================================================================
function limpiarTexto(valor: string, etiqueta: string, max: number): string {
  const limpio = valor.replace(/\p{Cc}/gu, ' ').replace(/\s+/g, ' ').trim();
  if (!limpio) throw new AdminServiceError(`Escribe ${etiqueta}.`);
  if (limpio.length > max) throw new AdminServiceError(`${etiqueta.charAt(0).toUpperCase()}${etiqueta.slice(1)} no puede pasar de ${max} caracteres.`);
  return limpio;
}

export function validarNombre(valor: string, etiqueta = 'el nombre', max = 80): string {
  return limpiarTexto(valor, etiqueta, max);
}

export function validarCodigoPrenda(valor: string): string {
  const codigo = valor.trim().toUpperCase();
  if (!/^[A-Z0-9][A-Z0-9-]{1,19}$/.test(codigo)) {
    throw new AdminServiceError('El código debe tener de 2 a 20 caracteres: letras, números y guion (por ejemplo POL-001).');
  }
  return codigo;
}

function aNumero(valor: number | string): number {
  if (typeof valor === 'number') return valor;
  const t = valor.trim().replace(',', '.');
  return t === '' ? Number.NaN : Number(t);
}

export function validarPrecio(valor: number | string): number {
  const n = aNumero(valor);
  const redondeado = Math.round(n * 100) / 100;
  if (!Number.isFinite(n) || redondeado <= 0 || redondeado > 9999.99) {
    throw new AdminServiceError('El precio debe ser mayor que 0 (máximo 9,999.99).');
  }
  return redondeado;
}

export function validarMinutos(valor: number | string): number {
  const n = aNumero(valor);
  const redondeado = Math.round(n * 10) / 10;
  if (!Number.isFinite(n) || redondeado < 0 || redondeado > 999.9) {
    throw new AdminServiceError('Los minutos deben estar entre 0 y 999.9.');
  }
  return redondeado;
}

export function validarColorHex(valor: string): string {
  const hex = valor.trim();
  if (!/^#[0-9A-Fa-f]{6}$/.test(hex)) {
    throw new AdminServiceError('El color debe tener seis dígitos hexadecimales con # (por ejemplo #1E3A5F).');
  }
  return hex.toUpperCase();
}

async function actualizarFila(promesa: PromiseLike<{ data: { id: number }[] | null; error: unknown }>): Promise<void> {
  const { data, error } = await promesa;
  if (error) throw traducirError(error);
  // Con RLS, una actualización sin permiso no falla: simplemente no toca ninguna fila.
  if (!data || data.length === 0) throw new AdminServiceError('No se pudo guardar: el registro ya no existe o no tienes permiso.');
}

// =====================================================================
// Prendas
// =====================================================================
export interface PrendaAdmin {
  id: number;
  codigo: string;
  nombre: string;
  activo: boolean;
  operacionesActivas: number;
  operacionesTotal: number;
}

export async function obtenerPrendas(): Promise<PrendaAdmin[]> {
  const [prendas, operaciones] = await Promise.all([
    supabase.from('prendas').select('id, codigo, nombre, activo').order('codigo'),
    supabase.from('operaciones').select('prenda_id, activo'),
  ]);
  if (prendas.error) throw traducirError(prendas.error);
  if (operaciones.error) throw traducirError(operaciones.error);
  const conteo = new Map<number, { activas: number; total: number }>();
  for (const o of operaciones.data ?? []) {
    const c = conteo.get(o.prenda_id) ?? { activas: 0, total: 0 };
    c.total += 1;
    if (o.activo ?? true) c.activas += 1;
    conteo.set(o.prenda_id, c);
  }
  return (prendas.data ?? []).map((p) => ({
    id: p.id,
    codigo: p.codigo,
    nombre: p.nombre,
    activo: p.activo ?? true,
    operacionesActivas: conteo.get(p.id)?.activas ?? 0,
    operacionesTotal: conteo.get(p.id)?.total ?? 0,
  }));
}

export async function crearPrenda(datos: { codigo: string; nombre: string; activo?: boolean }): Promise<void> {
  const fila: Tablas['prendas']['Insert'] = {
    codigo: validarCodigoPrenda(datos.codigo),
    nombre: validarNombre(datos.nombre),
    activo: datos.activo ?? true,
  };
  const { error } = await supabase.from('prendas').insert(fila);
  if (error) throw traducirError(error);
}

/** El código no se cambia después de crear la prenda: aparece en filtros y reportes. */
export async function actualizarPrenda(id: number, cambios: { nombre?: string; activo?: boolean }): Promise<void> {
  const patch: Tablas['prendas']['Update'] = {};
  if (cambios.nombre !== undefined) patch.nombre = validarNombre(cambios.nombre);
  if (cambios.activo !== undefined) patch.activo = cambios.activo;
  await actualizarFila(supabase.from('prendas').update(patch).eq('id', id).select('id'));
}

// =====================================================================
// Operaciones
// =====================================================================
export interface OperacionAdmin {
  id: number;
  prendaId: number;
  nombre: string;
  precio: number;
  minutos: number;
  activo: boolean;
}

export async function obtenerOperaciones(prendaId: number): Promise<OperacionAdmin[]> {
  const { data, error } = await supabase
    .from('operaciones')
    .select('id, prenda_id, nombre, precio_fijo, tiempo_estimado_minutos, activo')
    .eq('prenda_id', prendaId)
    .order('id');
  if (error) throw traducirError(error);
  return (data ?? []).map((o) => ({
    id: o.id,
    prendaId: o.prenda_id,
    nombre: o.nombre,
    precio: toNumber(o.precio_fijo),
    minutos: toNumber(o.tiempo_estimado_minutos),
    activo: o.activo ?? true,
  }));
}

export async function crearOperacion(datos: { prendaId: number; nombre: string; precio: number | string; minutos: number | string; activo?: boolean }): Promise<void> {
  const fila: Tablas['operaciones']['Insert'] = {
    prenda_id: datos.prendaId,
    nombre: validarNombre(datos.nombre),
    precio_fijo: validarPrecio(datos.precio),
    tiempo_estimado_minutos: validarMinutos(datos.minutos),
    activo: datos.activo ?? true,
  };
  const { error } = await supabase.from('operaciones').insert(fila);
  if (error) throw traducirError(error);
}

/** Un precio nuevo solo afecta a los bultos que se registren después; los ya guardados conservan su tarifa. */
export async function actualizarOperacion(id: number, cambios: { nombre?: string; precio?: number | string; minutos?: number | string; activo?: boolean }): Promise<void> {
  const patch: Tablas['operaciones']['Update'] = {};
  if (cambios.nombre !== undefined) patch.nombre = validarNombre(cambios.nombre);
  if (cambios.precio !== undefined) patch.precio_fijo = validarPrecio(cambios.precio);
  if (cambios.minutos !== undefined) patch.tiempo_estimado_minutos = validarMinutos(cambios.minutos);
  if (cambios.activo !== undefined) patch.activo = cambios.activo;
  await actualizarFila(supabase.from('operaciones').update(patch).eq('id', id).select('id'));
}

// =====================================================================
// Colores
// =====================================================================
export interface ColorAdmin { id: number; nombre: string; hex: string | null; activo: boolean }

export async function obtenerColores(): Promise<ColorAdmin[]> {
  const { data, error } = await supabase.from('colores').select('id, nombre, codigo_hex, activo').order('nombre');
  if (error) throw traducirError(error);
  return (data ?? []).map((c) => ({ id: c.id, nombre: c.nombre, hex: c.codigo_hex, activo: c.activo ?? true }));
}

export async function crearColor(datos: { nombre: string; hex: string; activo?: boolean }): Promise<void> {
  const fila: Tablas['colores']['Insert'] = {
    nombre: validarNombre(datos.nombre, 'el nombre del color', 40),
    codigo_hex: validarColorHex(datos.hex),
    activo: datos.activo ?? true,
  };
  const { error } = await supabase.from('colores').insert(fila);
  if (error) throw traducirError(error);
}

export async function actualizarColor(id: number, cambios: { nombre?: string; hex?: string; activo?: boolean }): Promise<void> {
  const patch: Tablas['colores']['Update'] = {};
  if (cambios.nombre !== undefined) patch.nombre = validarNombre(cambios.nombre, 'el nombre del color', 40);
  if (cambios.hex !== undefined) patch.codigo_hex = validarColorHex(cambios.hex);
  if (cambios.activo !== undefined) patch.activo = cambios.activo;
  await actualizarFila(supabase.from('colores').update(patch).eq('id', id).select('id'));
}