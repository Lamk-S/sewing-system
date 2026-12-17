import { useState, type FormEvent } from 'react';
import { Popover } from 'radix-ui';
import { cn } from '../../../shared/lib/utils';
import { formatDiaCorto, hoyLima, type PresetRango, type RangoFechas } from '../../../shared/lib/format';
import { validarRangoElegido } from '../utils/rango';

interface RangeSelectorProps {
  preset: PresetRango;
  rango: RangoFechas;
  onPreset: (preset: Exclude<PresetRango, 'custom'>) => void;
  onRango: (rango: RangoFechas) => void;
  className?: string;
}

const OPCIONES: { id: Exclude<PresetRango, 'custom'>; texto: string }[] = [
  { id: 'hoy', texto: 'Hoy' },
  { id: '7dias', texto: '7 días' },
  { id: '30dias', texto: '30 días' },
];

const BOTON = 'h-10 rounded-md px-3.5 text-sm font-medium transition-colors motion-reduce:transition-none border-2 whitespace-nowrap';
const ACTIVO = 'border-primary bg-white text-foreground';
const INACTIVO = 'border-transparent text-muted-foreground hover:text-foreground';

export function RangeSelector({ preset, rango, onPreset, onRango, className }: RangeSelectorProps) {
  const [abierto, setAbierto] = useState(false);
  const [desde, setDesde] = useState(rango.desde);
  const [hasta, setHasta] = useState(rango.hasta);
  const [error, setError] = useState<string | null>(null);
  const hoy = hoyLima();

  const alCambiarApertura = (valor: boolean) => {
    if (valor) {
      setDesde(rango.desde);
      setHasta(rango.hasta);
      setError(null);
    }
    setAbierto(valor);
  };

  const aplicar = (e: FormEvent) => {
    e.preventDefault();
    const mensaje = validarRangoElegido(desde, hasta, hoy);
    if (mensaje) {
      setError(mensaje);
      return;
    }
    onRango({ desde, hasta });
    setAbierto(false);
  };

  const textoCustom = preset === 'custom' ? `${formatDiaCorto(rango.desde)} – ${formatDiaCorto(rango.hasta)}` : 'Elegir fechas…';

  return (
    <div role="group" aria-label="Período" className={cn('inline-flex items-center gap-0.5 rounded-lg bg-[#EAEEF3] p-1', className)}>
      {OPCIONES.map((o) => (
        <button key={o.id} type="button" aria-pressed={preset === o.id} onClick={() => onPreset(o.id)} className={cn(BOTON, preset === o.id ? ACTIVO : INACTIVO)}>
          {o.texto}
        </button>
      ))}
      <Popover.Root open={abierto} onOpenChange={alCambiarApertura}>
        <Popover.Trigger asChild>
          <button type="button" aria-pressed={preset === 'custom'} aria-haspopup="dialog" className={cn(BOTON, preset === 'custom' ? ACTIVO : INACTIVO)}>
            {textoCustom}
          </button>
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content align="end" sideOffset={8} collisionPadding={12} className="z-50 w-[min(20rem,calc(100vw-1.5rem))] rounded-lg border border-border bg-white p-4 shadow-lg">
            <form onSubmit={aplicar} noValidate className="space-y-3">
              <p className="text-sm font-semibold text-foreground">Elegir fechas</p>
              <div className="grid grid-cols-2 gap-3">
                <label className="block text-xs font-medium text-muted-foreground">
                  Desde
                  <input type="date" value={desde} max={hoy} onChange={(e) => { setDesde(e.target.value); setError(null); }} className="mt-1 h-10 w-full rounded-md border border-[#94A3B8] bg-white px-2 text-sm text-foreground" />
                </label>
                <label className="block text-xs font-medium text-muted-foreground">
                  Hasta
                  <input type="date" value={hasta} max={hoy} onChange={(e) => { setHasta(e.target.value); setError(null); }} className="mt-1 h-10 w-full rounded-md border border-[#94A3B8] bg-white px-2 text-sm text-foreground" />
                </label>
              </div>
              {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
              <div className="flex justify-end gap-2">
                <Popover.Close asChild>
                  <button type="button" className="h-10 rounded-md border border-[#94A3B8] bg-white px-4 text-sm font-medium text-foreground hover:bg-muted">Cancelar</button>
                </Popover.Close>
                <button type="submit" className="h-10 rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-[#2B4F7E]">Aplicar</button>
              </div>
            </form>
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
    </div>
  );
}