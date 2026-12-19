import { formatDinero, formatHoras, formatPiezas, formatDuracionMin } from '../../../shared/lib/format';
import type { DiaRendimiento, Rendimiento } from '../utils/rendimiento';

const ALTO_BARRAS = 150;

function textoDia(d: DiaRendimiento): string {
  if (d.vacio) return `${d.etiqueta}: sin turno ni tickets`;
  return `${d.etiqueta}: ${d.esHoy ? 'estimado ' : ''}${formatDinero(d.importe)}${d.horas === null ? '' : `, ${formatHoras(d.horas)} horas`}`;
}

function Barras({ dias }: { dias: DiaRendimiento[] }) {
  const max = Math.max(...dias.map((d) => d.importe), 1);
  return (
    <ol className="mt-5 grid grid-cols-7 gap-1.5 sm:gap-3">
      {dias.map((d) => {
        const alto = d.importe > 0 ? Math.max(8, (d.importe / max) * ALTO_BARRAS) : 2;
        return (
          <li key={d.fecha} className="flex min-w-0 flex-col items-center">
            <span className="sr-only">{textoDia(d)}</span>
            <span aria-hidden="true" className="mb-1.5 h-5 font-mono text-[12px] font-semibold tabular-nums">{d.vacio ? '' : `${d.esHoy ? '≈' : ''}${d.importe.toFixed(2)}`}</span>
            <div aria-hidden="true" className="flex w-full items-end justify-center" style={{ height: ALTO_BARRAS }}>
              <div
                className={`w-full max-w-11 rounded-t-md ${d.esHoy ? 'border border-dashed border-[#1E3A5F]' : 'bg-[#1E3A5F]'} ${d.importe === 0 ? 'bg-[#7B8798]' : ''}`}
                style={{ height: alto, ...(d.esHoy && d.importe > 0 ? { backgroundImage: 'repeating-linear-gradient(135deg, #1E3A5F 0 2px, #E1E9F3 2px 7px)' } : {}) }}
              />
            </div>
            <span aria-hidden="true" className="h-2 w-full border-t-2 border-[#0F172A] bg-[repeating-linear-gradient(90deg,#0F172A_0_1px,transparent_1px_8px)]" />
            <span aria-hidden="true" className={`mt-1 text-[14px] ${d.esHoy ? 'font-bold' : 'font-medium'}`}>{d.etiqueta}</span>
            <span aria-hidden="true" className="font-mono text-[11px] tabular-nums text-[#475569] sm:text-[12px]">{d.horas === null ? '—' : `${formatHoras(d.horas)} h`}</span>
          </li>
        );
      })}
    </ol>
  );
}

/** Rendimiento del operario: lo de hoy, los últimos 7 días y lo que gana por hora. Solo muestra datos ya calculados. */
export function RendimientoView({ datos }: { datos: Rendimiento }) {
  const { hoy } = datos;
  const sinDiaVacio = datos.dias.every((d) => !d.vacio);
  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-x-12">
      <section aria-labelledby="hoy-llevas" className="lg:col-start-1 lg:row-start-1">
        <h2 id="hoy-llevas" className="text-[16px] font-semibold">Hoy llevas</h2>
        <p className="mt-2 font-mono text-[44px] font-semibold leading-none tracking-tight tabular-nums md:text-[56px]">≈ {formatDinero(hoy.importe)}</p>
        <p className="mt-3 text-[15px] text-[#475569]">
          Es un estimado: se confirma cuando {hoy.tickets === 1 ? 'tu ticket llegue' : `tus ${hoy.tickets} tickets lleguen`} al servidor.
        </p>
        <dl className="mt-5 grid grid-cols-3 divide-x divide-[#D6D1C2] border-y border-[#D6D1C2]">
          <div className="py-3 pr-3"><dd className="font-mono text-[24px] font-semibold tabular-nums">{formatPiezas(hoy.piezas)}</dd><dt className="text-[14px] text-[#475569]">piezas</dt></div>
          <div className="px-3 py-3"><dd className="font-mono text-[24px] font-semibold tabular-nums">{hoy.tickets}</dd><dt className="text-[14px] text-[#475569]">tickets</dt></div>
          <div className="py-3 pl-3"><dd className="font-mono text-[24px] font-semibold leading-tight tabular-nums">{hoy.minutosTurno === null ? '—' : formatDuracionMin(hoy.minutosTurno)}</dd><dt className="text-[14px] text-[#475569]">{hoy.turnoAbierto ? 'turno abierto' : 'turno de hoy'}</dt></div>
        </dl>
      </section>

      <section aria-labelledby="ultimos-7" className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
        <div className="flex items-baseline justify-between gap-3">
          <h2 id="ultimos-7" className="text-[18px] font-semibold">Últimos 7 días</h2>
          <p className="font-mono text-[16px] font-semibold tabular-nums">≈ {formatDinero(datos.total7Dias)}</p>
        </div>
        <p className="mt-1 text-[14px] text-[#475569]">Esta semana, desde el lunes: <span className="font-mono font-semibold text-[#0F172A]">≈ {formatDinero(datos.desdeElLunes)}</span></p>
        <Barras dias={datos.dias} />
        <p className="mt-4 text-[14px] text-[#475569]">Barra rayada: día en curso, importe estimado.{sinDiaVacio ? '' : ' Los días sin turno ni tickets aparecen vacíos.'}</p>
      </section>

      <section aria-labelledby="por-hora" className="border-t border-[#D6D1C2] pt-6 lg:col-start-1 lg:row-start-2 lg:self-start">
        <h2 id="por-hora" className="text-[18px] font-semibold">Lo que ganas por hora</h2>
        {datos.porHora === null ? (
          <p className="mt-2 text-[15px] text-[#475569]">Se calcula cuando termines tu primer turno.</p>
        ) : (
          <p className="mt-2"><span className="font-mono text-[36px] font-semibold leading-none tabular-nums">{formatDinero(datos.porHora)}</span> <span className="text-[15px] text-[#475569]">por hora, en tus días cerrados</span></p>
        )}
        <p className="mt-2 text-[15px] text-[#475569]">Es lo ganado en el día dividido entre las horas de tus turnos. El de hoy se calcula cuando termines el turno.</p>
      </section>
    </div>
  );
}