import { useMemo } from 'react';
import { fechaLimaDe, formatDuracionMin, formatHora, horaDecimalLima, minutosDesde } from '../../../shared/lib/format';
import type { OperarioOpcion, TurnoAdmin } from '../services/adminService';

interface GanttTurnosProps {
  /** Día que se dibuja (AAAA-MM-DD, hora de Lima). */
  fecha: string;
  /** true si el día dibujado es hoy: el turno abierto crece hasta "ahora" y se ve la línea roja. */
  esHoy: boolean;
  /** Instante actual en ms (lo entrega el padre para que el dibujo se actualice solo). */
  ahora: number;
  operarios: OperarioOpcion[];
  turnos: TurnoAdmin[];
}

const INICIO_BASE = 6;
const FIN_BASE = 20;

interface Barra { id: number; desde: number; hasta: number; abierto: boolean; anomalo: boolean; titulo: string }
interface Fila { operario: OperarioOpcion; barras: Barra[]; primerInicio: string | null; minutos: number }

/** Hora decimal de fin de un turno: un turno abierto llega hasta "ahora" (hoy) o hasta el borde del eje (otro día). */
function finDelTurno(t: TurnoAdmin, fecha: string, esHoy: boolean, ahora: number, finEje: number): number {
  if (t.horaFin) return fechaLimaDe(t.horaFin) > fecha ? 24 : horaDecimalLima(t.horaFin);
  return esHoy ? horaDecimalLima(new Date(ahora)) : finEje;
}

export function GanttTurnos({ fecha, esHoy, ahora, operarios, turnos }: GanttTurnosProps) {
  const ahoraH = horaDecimalLima(new Date(ahora));

  const { inicio, fin } = useMemo(() => {
    let ini = INICIO_BASE;
    let fi = FIN_BASE;
    for (const t of turnos) {
      ini = Math.min(ini, Math.floor(horaDecimalLima(t.horaInicio)));
      if (t.horaFin) fi = Math.max(fi, Math.ceil(finDelTurno(t, fecha, esHoy, ahora, FIN_BASE)));
    }
    if (esHoy) fi = Math.max(fi, Math.ceil(ahoraH));
    return { inicio: Math.max(0, ini), fin: Math.min(24, fi) };
  }, [turnos, fecha, esHoy, ahora, ahoraH]);

  const span = fin - inicio;
  const pct = (h: number) => Math.min(100, Math.max(0, ((h - inicio) / span) * 100));

  const filas = useMemo<Fila[]>(() => {
    const porOperario = new Map<string, TurnoAdmin[]>();
    for (const t of turnos) porOperario.set(t.trabajadorId, [...(porOperario.get(t.trabajadorId) ?? []), t]);
    const lista = operarios.map<Fila>((op) => {
      const suyos = [...(porOperario.get(op.id) ?? [])].sort((a, b) => a.horaInicio.localeCompare(b.horaInicio));
      const barras = suyos.map<Barra>((t) => {
        const desde = horaDecimalLima(t.horaInicio);
        const hasta = Math.max(desde, finDelTurno(t, fecha, esHoy, ahora, fin));
        return {
          id: t.id,
          desde,
          hasta,
          abierto: t.estado === 'abierto',
          anomalo: t.esAnomalo,
          titulo: `${formatHora(t.horaInicio)}${t.horaFin ? ` a ${formatHora(t.horaFin)}` : ' · abierto'}`,
        };
      });
      const minutos = suyos.reduce((s, t) => s + (t.estado === 'abierto' ? minutosDesde(t.horaInicio, ahora) : Math.round((t.horas ?? 0) * 60)), 0);
      return { operario: op, barras, primerInicio: suyos[0]?.horaInicio ?? null, minutos };
    });
    // Primero quienes tienen turno (por hora de entrada); después el resto, en el orden recibido.
    const con = lista.filter((f) => f.primerInicio).sort((a, b) => (a.primerInicio ?? '').localeCompare(b.primerInicio ?? ''));
    return [...con, ...lista.filter((f) => !f.primerInicio)];
  }, [operarios, turnos, fecha, esHoy, ahora, fin]);

  const horas = Array.from({ length: span + 1 }, (_, i) => inicio + i);
  const rejilla = { backgroundImage: 'linear-gradient(to right, #C5CCD8 1px, transparent 1px)', backgroundSize: `${100 / span}% 100%` };
  const lineaAhora = esHoy && ahoraH >= inicio && ahoraH <= fin ? pct(ahoraH) : null;

  return (
    <figure aria-label={esHoy ? 'Turnos de hoy, hora por hora' : 'Turnos del día, hora por hora'}>
      <div className="mb-3 flex flex-wrap items-center justify-end gap-x-5 gap-y-1 text-sm text-muted-foreground">
        <span className="inline-flex items-center gap-2">
          <span className="relative inline-block h-2.5 w-6 bg-primary" aria-hidden="true"><span className="absolute inset-y-0 right-0 w-1 bg-[#E3B23C]" /></span>
          Turno abierto
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="inline-block h-2.5 w-6 bg-primary" aria-hidden="true" />
          Turno cerrado
        </span>
      </div>

      <div className="overflow-x-auto pb-1">
        <div className="min-w-160">
          <div className="grid grid-cols-[9rem_1fr] gap-x-4 md:grid-cols-[11rem_1fr]" aria-hidden="true">
            <div />
            <div className="relative h-6 text-xs text-muted-foreground">
              {horas.filter((h) => h % 2 === 0).map((h, i, a) => (
                <span key={h} className={`absolute font-mono text-tabular ${i === 0 ? '' : i === a.length - 1 && h === fin ? '-translate-x-full' : '-translate-x-1/2'}`} style={{ left: `${pct(h)}%` }}>
                  {String(h).padStart(2, '0')}
                </span>
              ))}
            </div>
          </div>

          <ul className="space-y-0">
            {filas.map((f) => (
              <li key={f.operario.id} className="grid grid-cols-[9rem_1fr] items-center gap-x-4 py-1 md:grid-cols-[11rem_1fr]">
                <div className="min-w-0">
                  <p className="truncate text-[15px] font-medium text-foreground">{f.operario.nombre}</p>
                  {f.primerInicio ? (
                    <p className="font-mono text-xs text-tabular text-muted-foreground">
                      {formatHora(f.primerInicio)} · {formatDuracionMin(f.minutos)}
                      {f.barras.length > 1 ? ` · ${f.barras.length} turnos` : ''}
                    </p>
                  ) : null}
                </div>
                <div className="relative h-10 bg-[#EEF1F6]" style={rejilla}>
                  {f.barras.length === 0 ? (
                    <span className="absolute inset-y-0 left-2 flex items-center bg-[#EEF1F6] px-1 text-sm text-muted-foreground">{esHoy ? 'Sin turno todavía' : 'Sin turno ese día'}</span>
                  ) : null}
                  {f.barras.map((b) => (
                    <span
                      key={b.id}
                      title={b.titulo}
                      className={`absolute top-1.5 bottom-1.5 bg-primary ${b.anomalo ? 'outline-2 outline-offset-1 outline-destructive' : ''}`}
                      style={{ left: `${pct(b.desde)}%`, width: `${Math.max(0.5, pct(b.hasta) - pct(b.desde))}%` }}
                    >
                      {b.abierto ? <span className="absolute inset-y-0 right-0 w-1 bg-[#E3B23C]" /> : null}
                    </span>
                  ))}
                  {lineaAhora !== null ? <span aria-hidden="true" className="absolute -inset-y-1 w-0.5 bg-destructive" style={{ left: `${lineaAhora}%` }} /> : null}
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <figcaption className="mt-3 text-sm text-muted-foreground">
        {esHoy ? (
          <>
            <span aria-hidden="true" className="mr-2 inline-block h-3.5 w-0.5 translate-y-0.5 bg-destructive" />
            Ahora, <span className="font-mono text-tabular text-foreground">{formatHora(new Date(ahora).toISOString())}</span>.{' '}
          </>
        ) : null}
        Cada marca de la cinta = 1 hora.
      </figcaption>
    </figure>
  );
}