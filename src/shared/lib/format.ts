export const ZONA_TALLER = 'America/Lima';
const LOCALE = 'es-PE';

// ---------- Números ----------
const FMT_DINERO = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const FMT_ENTERO = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

export function toNumber(v: number | string | null | undefined): number {
  if (v === null || v === undefined || v === '') return 0;
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? n : 0;
}
/** 1948.95 -> "$1,948.95" */
export function formatDinero(v: number | string | null | undefined): string {
  return `$${FMT_DINERO.format(toNumber(v))}`;
}
/** 19380 -> "19,380" */
export function formatPiezas(v: number | string | null | undefined): string {
  return FMT_ENTERO.format(toNumber(v));
}
/** Horas decimales con un decimal: 52 -> "52.0" */
export function formatHoras(v: number | string | null | undefined): string {
  return toNumber(v).toFixed(1);
}

// ---------- Fechas (cadenas AAAA-MM-DD, sin horas) ----------
const SOLO_FECHA = /^\d{4}-\d{2}-\d{2}$/;

export function esFechaValida(f: string): boolean {
  if (!SOLO_FECHA.test(f)) return false;
  const d = new Date(`${f}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === f;
}
/** Fecha de hoy en Lima. */
export function hoyLima(ahora: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: ZONA_TALLER, year: 'numeric', month: '2-digit', day: '2-digit' }).format(ahora);
}
export function sumarDias(fecha: string, dias: number): string {
  const d = new Date(`${fecha}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}
/** Cantidad de días del rango, ambos extremos incluidos. */
export function diasEnRango(desde: string, hasta: string): number {
  const ms = new Date(`${hasta}T00:00:00Z`).getTime() - new Date(`${desde}T00:00:00Z`).getTime();
  return Math.max(0, Math.round(ms / 86_400_000) + 1);
}

export type PresetRango = 'hoy' | '7dias' | '30dias' | 'custom';
export interface RangoFechas { desde: string; hasta: string }

export function rangoDePreset(preset: Exclude<PresetRango, 'custom'>, ahora: Date = new Date()): RangoFechas {
  const hoy = hoyLima(ahora);
  if (preset === 'hoy') return { desde: hoy, hasta: hoy };
  return { desde: sumarDias(hoy, preset === '7dias' ? -6 : -29), hasta: hoy };
}
/** Devuelve un mensaje de error si el rango no es válido, o null. */
export function validarRango(desde: string, hasta: string): string | null {
  if (!esFechaValida(desde) || !esFechaValida(hasta)) return 'Escribe fechas válidas.';
  if (desde > hasta) return 'La fecha "Desde" no puede ser posterior a "Hasta".';
  return null;
}

// ---------- Fechas para mostrar ----------
const sinPunto = (s: string) => s.replace(/\./g, '').toLowerCase();
const aMediodia = (fecha: string) => new Date(`${fecha}T12:00:00Z`); // el mediodía evita saltos de día por zona horaria

/** "7 dic" (con día de la semana: "lun 7 dic") */
export function formatDiaCorto(fecha: string, conSemana = false): string {
  const d = aMediodia(fecha);
  const dia = new Intl.DateTimeFormat(LOCALE, { timeZone: 'UTC', day: 'numeric' }).format(d);
  const mes = sinPunto(new Intl.DateTimeFormat(LOCALE, { timeZone: 'UTC', month: 'short' }).format(d));
  if (!conSemana) return `${dia} ${mes}`;
  const sem = sinPunto(new Intl.DateTimeFormat(LOCALE, { timeZone: 'UTC', weekday: 'short' }).format(d));
  return `${sem} ${dia} ${mes}`;
}
/** "Lunes 7 de diciembre" */
export function formatDiaLargo(fecha: string): string {
  const t = new Intl.DateTimeFormat(LOCALE, { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long' }).format(aMediodia(fecha)).replace(',', '');
  return t.charAt(0).toUpperCase() + t.slice(1);
}
/** "miércoles 2" (día de la semana y número, para listas compactas) */
export function formatDiaSemana(fecha: string): string {
  const d = aMediodia(fecha);
  const sem = new Intl.DateTimeFormat(LOCALE, { timeZone: 'UTC', weekday: 'long' }).format(d).toLowerCase();
  return `${sem} ${new Intl.DateTimeFormat(LOCALE, { timeZone: 'UTC', day: 'numeric' }).format(d)}`;
}
/** "1 al 7 de diciembre" / "7 de diciembre" / "28 de noviembre al 7 de diciembre" */
export function formatRango(desde: string, hasta: string): string {
  const a = aMediodia(desde);
  const b = aMediodia(hasta);
  const f = (d: Date, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(LOCALE, { timeZone: 'UTC', ...o }).format(d);
  if (desde === hasta) return `${f(b, { day: 'numeric' })} de ${f(b, { month: 'long' }).toLowerCase()}`;
  const mesA = f(a, { month: 'long' }).toLowerCase();
  const mesB = f(b, { month: 'long' }).toLowerCase();
  if (mesA === mesB && a.getUTCFullYear() === b.getUTCFullYear()) return `${f(a, { day: 'numeric' })} al ${f(b, { day: 'numeric' })} de ${mesB}`;
  return `${f(a, { day: 'numeric' })} de ${mesA} al ${f(b, { day: 'numeric' })} de ${mesB}`;
}
/** Instante (ISO) -> "10:15" en hora de Lima. */
export function formatHora(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat('en-GB', { timeZone: ZONA_TALLER, hour: '2-digit', minute: '2-digit', hour12: false }).format(d);
}
/** Instante (ISO) -> hora decimal en Lima (10:30 = 10.5), para dibujar la línea de tiempo. */
export function horaDecimalLima(iso: string | Date): number {
  const d = typeof iso === 'string' ? new Date(iso) : iso;
  const [h, m] = new Intl.DateTimeFormat('en-GB', { timeZone: ZONA_TALLER, hour: '2-digit', minute: '2-digit', hour12: false }).format(d).split(':').map(Number);
  return h + m / 60;
}
/** Fecha (AAAA-MM-DD) en Lima de un instante (ISO). */
export function fechaLimaDe(iso: string): string {
  return hoyLima(new Date(iso));
}

// ---------- Duraciones ----------
/** 199 -> "3 h 19 min", 4 -> "4 min", 605 -> "10 h 05 min" */
export function formatDuracionMin(totalMin: number): string {
  const t = Math.max(0, Math.round(totalMin));
  const h = Math.floor(t / 60);
  const m = t % 60;
  return h === 0 ? `${m} min` : `${h} h ${String(m).padStart(2, '0')} min`;
}
export function formatDuracionHoras(horas: number | string | null | undefined): string {
  return formatDuracionMin(toNumber(horas) * 60);
}
/** Minutos entre un instante de inicio y "ahora". */
export function minutosDesde(inicioIso: string, ahora: number = Date.now()): number {
  return Math.max(0, Math.floor((ahora - new Date(inicioIso).getTime()) / 60_000));
}