import { useId, useRef } from 'react';
import { Check } from 'lucide-react';
import type { CatalogItem } from '../../../shared/lib/db';
import { colorSobre, esColorClaro } from '../../../shared/lib/color';

interface Props {
  colores: CatalogItem[];
  value: number | '';
  onChange: (id: number | '') => void;
  disabled?: boolean;
}

export function SelectorColor({ colores, value, onChange, disabled }: Props) {
  const id = useId();
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  const elegido = colores.find((c) => c.id === value);
  const entrada = elegido ? colores.indexOf(elegido) : 0;

  const mover = (desde: number, paso: number): void => {
    const destino = (desde + paso + colores.length) % colores.length;
    onChange(colores[destino].id);
    refs.current[destino]?.focus();
  };

  return (
    <div>
      <span id={`${id}-etiqueta`} className="block text-[14px] font-medium">
        Color{elegido ? <span className="font-normal text-[#475569]"> · {elegido.nombre}</span> : null}
      </span>
      {colores.length === 0 ? (
        <p className="mt-1.5 text-[14px] text-[#475569]">{disabled ? 'Los colores aparecen cuando inicies tu turno.' : 'Todavía no hay colores disponibles.'}</p>
      ) : (
        <div role="radiogroup" aria-labelledby={`${id}-etiqueta`} className="-mx-1 mt-1.5 flex gap-3 overflow-x-auto px-1 py-1.5 md:flex-wrap md:overflow-visible">
          {colores.map((c, i) => {
            const hex = c.codigo_hex || '#E2E8F0';
            const marcado = c.id === value;
            return (
              <button
                key={c.id}
                ref={(el) => { refs.current[i] = el; }}
                type="button"
                role="radio"
                aria-checked={marcado}
                aria-label={c.nombre}
                title={c.nombre}
                tabIndex={i === entrada ? 0 : -1}
                disabled={disabled}
                onClick={() => onChange(c.id)}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); mover(i, 1); }
                  else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); mover(i, -1); }
                }}
                className={`relative flex size-12 shrink-0 items-center justify-center rounded-full border outline-none transition-shadow motion-reduce:transition-none focus-visible:ring-[3px] focus-visible:ring-[#2B4F7E] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${marcado ? 'ring-[3px] ring-[#1E3A5F] ring-offset-2' : ''} ${esColorClaro(hex) ? 'border-[#7B8798]' : 'border-black/20'}`}
                style={{ backgroundColor: hex }}
              >
                {marcado ? <Check size={22} strokeWidth={3} aria-hidden="true" style={{ color: colorSobre(hex) }} /> : null}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}