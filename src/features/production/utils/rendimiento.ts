// Cálculo del rendimiento del operario (hoy, últimos 7 días, ganancia por hora). Funciones puras.
import { sumarDias, toNumber } from '../../../shared/lib/format';
import { calcularEficiencia } from './metrics';
import { calcularDuracionTurno } from './time';

export interface RegistroRend {
  local_id: string;
  cantidad: number | string;
  precio_aplicado: number | string;
  fecha_trabajo: string;
}
export interface TurnoRend {
  local_id: string;
  fecha: string;
  hora_inicio: string;
  hora_fin?: string | null;
  total_horas?: number | string | null;
  estado: string;
}

export interface DiaRendimiento {
  fecha: string;
  etiqueta: string;
  importe: number;
  piezas: number;
  tickets: number;
  horas: number | null;
  esHoy: boolean;
  vacio: boolean;
}

export interface Rendimiento {
  hoy: { importe: number; piezas: number; tickets: number; minutosTurno: number | null; turnoAbierto: boolean };
  dias: DiaRendimiento[];
  total7Dias: number;
  desdeElLunes: number;
  porHora: number | null;
}

const redondear = (n: number): number => Math.round(n * 100) / 100;

/** Une datos del equipo y del servidor sin repetir: manda lo guardado en el equipo (es lo más reciente). */
export function unirPorLocalId<T extends { local_id: string }>(delEquipo: T[], delServidor: T[]): T[] {
  const mapa = new Map<string, T>();
  for (const x of delServidor) mapa.set(x.local_id, x);
  for (const x of delEquipo) mapa.set(x.local_id, x);
  return [...mapa.values()];
}

/** "Mar", "Mié"… de una fecha AAAA-MM-DD. */
export function etiquetaSemana(fecha: string): string {
  const t = new Intl.DateTimeFormat('es-PE', { timeZone: 'UTC', weekday: 'short' }).format(new Date(`${fecha}T12:00:00Z`)).replace(/\./g, '');
  return t.charAt(0).toUpperCase() + t.slice(1);
}

/** Lunes de la semana de una fecha (la semana empieza el lunes). */
export function lunesDe(fecha: string): string {
  const dia = new Date(`${fecha}T12:00:00Z`).getUTCDay(); // 0 = domingo
  return sumarDias(fecha, -((dia + 6) % 7));
}

export function calcularRendimiento(entrada: { registros: RegistroRend[]; turnos: TurnoRend[]; hoy: string; ahora: number }): Rendimiento {
  const { registros, turnos, hoy, ahora } = entrada;
  const fechas = Array.from({ length: 7 }, (_, i) => sumarDias(hoy, i - 6));

  const importeDe = (r: RegistroRend): number => toNumber(r.cantidad) * toNumber(r.precio_aplicado);
  const horasDe = (t: TurnoRend): number => {
    if (t.estado === 'abierto' || !t.hora_fin) return Math.max(0, (ahora - new Date(t.hora_inicio).getTime()) / 3_600_000);
    const guardadas = toNumber(t.total_horas);
    return guardadas > 0 ? guardadas : calcularDuracionTurno(t.hora_inicio, t.hora_fin);
  };

  const dias: DiaRendimiento[] = fechas.map((fecha) => {
    const delDia = registros.filter((r) => r.fecha_trabajo === fecha);
    const turnosDia = turnos.filter((t) => t.fecha === fecha);
    const horas = turnosDia.length ? turnosDia.reduce((s, t) => s + horasDe(t), 0) : null;
    return {
      fecha,
      etiqueta: fecha === hoy ? 'Hoy' : etiquetaSemana(fecha),
      importe: redondear(delDia.reduce((s, r) => s + importeDe(r), 0)),
      piezas: delDia.reduce((s, r) => s + toNumber(r.cantidad), 0),
      tickets: delDia.length,
      horas,
      esHoy: fecha === hoy,
      vacio: delDia.length === 0 && turnosDia.length === 0,
    };
  });

  const dHoy = dias[dias.length - 1];
  const turnoAbierto = turnos.some((t) => t.estado === 'abierto');
  const lunes = lunesDe(hoy);

  // Ganancia por hora: solo días cuyo turno ya terminó (el de hoy se calcula al cerrarlo).
  const cerrados = dias.filter((d) => d.horas !== null && d.horas > 0 && d.importe > 0 && !turnos.some((t) => t.fecha === d.fecha && t.estado === 'abierto'));
  const horasCerradas = cerrados.reduce((s, d) => s + (d.horas ?? 0), 0);
  const importeCerrado = cerrados.reduce((s, d) => s + d.importe, 0);

  return {
    hoy: { importe: dHoy.importe, piezas: dHoy.piezas, tickets: dHoy.tickets, minutosTurno: dHoy.horas === null ? null : Math.round(dHoy.horas * 60), turnoAbierto },
    dias,
    total7Dias: redondear(dias.reduce((s, d) => s + d.importe, 0)),
    desdeElLunes: redondear(dias.filter((d) => d.fecha >= lunes).reduce((s, d) => s + d.importe, 0)),
    porHora: horasCerradas > 0 ? calcularEficiencia(importeCerrado, horasCerradas) : null,
  };
}