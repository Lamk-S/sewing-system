import { etiquetasDeEscala, posicionEnEscala, type EscalaPorHora } from '../utils/escala';
import { formatDinero } from '../../../shared/lib/format';

export interface PuntoPorHora { id: string; nombre: string; porHora: number | null }

interface GraficoPorHoraProps {
  puntos: PuntoPorHora[];
  mediana: number | null;
  escala: EscalaPorHora;
}

export function GraficoPorHora({ puntos, mediana, escala }: GraficoPorHoraProps) {
  const paso = ((escala.pasoMarca) / (escala.max - escala.min)) * 100;
  const rejilla = { backgroundImage: 'linear-gradient(to right, #9AA5B5 1px, transparent 1px)', backgroundSize: `${paso}% 100%`, backgroundPosition: 'left bottom', backgroundRepeat: 'repeat-x' as const };
  const posMediana = mediana === null ? null : posicionEnEscala(mediana, escala);
  const etiquetas = etiquetasDeEscala(escala);

  return (
    <figure>
      <ul>
        {puntos.map((p) => (
          <li key={p.id} className="grid grid-cols-[7.5rem_1fr_4.5rem] items-center gap-x-3 py-1 md:grid-cols-[11rem_1fr_5rem] md:gap-x-5">
            <span className="truncate text-[15px] font-medium text-foreground">{p.nombre}</span>
            <div className="relative h-8 bg-[#EEF1F6]" style={rejilla} aria-hidden="true">
              {posMediana !== null ? <span className="absolute -inset-y-1 border-l-2 border-dashed border-foreground" style={{ left: `${posMediana}%` }} /> : null}
              {p.porHora !== null ? (
                <span className="absolute top-1/2 flex size-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-primary bg-white" style={{ left: `${posicionEnEscala(p.porHora, escala)}%` }}>
                  <span className="size-3 rounded-full bg-primary" />
                </span>
              ) : null}
            </div>
            <span className="text-right font-mono text-[15px] font-semibold text-tabular text-foreground">{p.porHora === null ? '—' : formatDinero(p.porHora)}</span>
          </li>
        ))}
      </ul>
      <div className="grid grid-cols-[7.5rem_1fr_4.5rem] gap-x-3 md:grid-cols-[11rem_1fr_5rem] md:gap-x-5" aria-hidden="true">
        <span />
        <div className="relative mt-1 h-5 font-mono text-xs text-tabular text-muted-foreground">
          {etiquetas.map((v, i) => (
            <span key={v} className={`absolute ${i === 0 ? '' : i === etiquetas.length - 1 ? '-translate-x-full' : '-translate-x-1/2'}`} style={{ left: `${posicionEnEscala(v, escala)}%` }}>
              ${v}
            </span>
          ))}
        </div>
        <span />
      </div>
    </figure>
  );
}