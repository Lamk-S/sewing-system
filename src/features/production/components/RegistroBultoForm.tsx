import { useId, useMemo, useState } from 'react';
import { ChevronDown, Minus, Plus } from 'lucide-react';
import { TicketPerforationWithContent } from '../../../shared/components/ui/TicketPerforation';
import { TallaSelector } from '../../../shared/components/ui/TallaSelector';
import { formatDinero } from '../../../shared/lib/format';
import type { CatalogItem } from '../../../shared/lib/db';
import { SelectorColor } from './SelectorColor';

export interface Catalog {
  prendas: CatalogItem[];
  operaciones: CatalogItem[];
  colores: CatalogItem[];
}

export interface DatosBulto {
  prendaId: number;
  operacionId: number;
  colorId: number;
  talla: string;
  lote: string;
  cantidad: number;
}

interface Props {
  catalog: Catalog;
  turnoAbierto: boolean;
  onSubmit: (data: DatosBulto) => Promise<void>;
  isSubmitting?: boolean;
}

const CAMPO = 'h-12 rounded-lg border border-[#7B8798] bg-white px-3.5 text-[16px] text-[#0F172A] outline-none placeholder:text-[#5A6478] focus-visible:border-[#2B4F7E] focus-visible:ring-[3px] focus-visible:ring-[#2B4F7E]/40 disabled:cursor-not-allowed disabled:border-[#D6D1C2] disabled:bg-[#EFEBE0] disabled:text-[#5A6478]';
const ETIQUETA = 'block text-[14px] font-medium';
const PASO = 'flex size-12 shrink-0 items-center justify-center rounded-lg border border-[#7B8798] bg-white text-[#0F172A] hover:bg-[#F0F4F9] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[#2B4F7E] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:border-[#D6D1C2] disabled:bg-[#EFEBE0] disabled:text-[#5A6478]';

function Selector({ id, children, ...props }: React.SelectHTMLAttributes<HTMLSelectElement> & { id: string }) {
  return (
    <div className="relative mt-1.5">
      <select id={id} {...props} className={`${CAMPO} w-full appearance-none pr-10`}>{children}</select>
      <ChevronDown size={18} aria-hidden="true" className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[#475569]" />
    </div>
  );
}

export function RegistroBultoForm({ catalog, turnoAbierto, onSubmit, isSubmitting }: Props) {
  const id = useId();
  const [prendaId, setPrendaId] = useState<number | ''>('');
  const [operacionId, setOperacionId] = useState<number | ''>('');
  const [colorId, setColorId] = useState<number | ''>('');
  const [talla, setTalla] = useState('M');
  const [lote, setLote] = useState('');
  const [cantidad, setCantidad] = useState<number | ''>('');

  const operacionesFiltradas = useMemo(() => (prendaId ? catalog.operaciones.filter((o) => o.prenda_id === Number(prendaId)) : []), [prendaId, catalog.operaciones]);
  const operacion = useMemo(() => catalog.operaciones.find((o) => o.id === Number(operacionId)), [operacionId, catalog.operaciones]);
  const tarifa = Number(operacion?.precio_fijo ?? 0);
  const importeEstimado = operacion && cantidad ? Math.round(tarifa * Number(cantidad) * 100) / 100 : 0;
  const bloqueado = !turnoAbierto;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    try {
      await onSubmit({
        prendaId: prendaId === '' ? 0 : Number(prendaId),
        operacionId: operacionId === '' ? 0 : Number(operacionId),
        colorId: colorId === '' ? 0 : Number(colorId),
        talla,
        lote: lote.trim().toUpperCase(),
        cantidad: cantidad === '' ? 0 : Number(cantidad),
      });
      setCantidad('');
    } catch (err: unknown) {
      console.debug('onSubmit failed', err);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate data-testid="registroForm" className="overflow-hidden rounded-xl border border-[#D6D1C2] bg-white">
      <div className="space-y-5 p-5 md:p-6">
        <div>
          <label htmlFor={`${id}-prenda`} className={ETIQUETA}>Prenda</label>
          <Selector id={`${id}-prenda`} data-testid="prendaSelect" value={prendaId} disabled={bloqueado}
            onChange={(e) => { setPrendaId(e.target.value ? Number(e.target.value) : ''); setOperacionId(''); }}>
            <option value="">Elige una prenda</option>
            {catalog.prendas.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
          </Selector>
        </div>

        <div>
          <label htmlFor={`${id}-operacion`} className={ETIQUETA}>Operación</label>
          <Selector id={`${id}-operacion`} data-testid="operacionSelect" value={operacionId} disabled={bloqueado || !prendaId}
            onChange={(e) => setOperacionId(e.target.value ? Number(e.target.value) : '')}>
            <option value="">{prendaId ? 'Elige una operación' : 'Primero elige la prenda'}</option>
            {operacionesFiltradas.map((op) => <option key={op.id} value={op.id}>{op.nombre}</option>)}
          </Selector>
          <p className="mt-1.5 text-[14px] text-[#475569]">
            {operacion ? <>Tarifa <span className="font-mono font-semibold text-[#0F172A]">{formatDinero(tarifa)}</span> por pieza</> : 'La tarifa aparece al elegir la operación.'}
          </p>
        </div>

        <SelectorColor colores={catalog.colores} value={colorId} onChange={setColorId} disabled={bloqueado} />

        <TallaSelector value={talla} onChange={setTalla} disabled={bloqueado} />

        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-4">
          <div>
            <label htmlFor={`${id}-lote`} className={ETIQUETA}>Lote u orden</label>
            <input id={`${id}-lote`} value={lote} onChange={(e) => setLote(e.target.value)} placeholder="Opcional" maxLength={30} disabled={bloqueado}
              className={`${CAMPO} mt-1.5 w-full font-mono uppercase placeholder:font-sans placeholder:normal-case`} />
          </div>
          <div>
            <label htmlFor={`${id}-piezas`} className={ETIQUETA}>Piezas</label>
            <div className="mt-1.5 flex gap-2">
              <button type="button" aria-label="Quitar una pieza" disabled={bloqueado || !cantidad} className={PASO}
                onClick={() => setCantidad(Math.max(0, Number(cantidad || 0) - 1))}>
                <Minus size={20} strokeWidth={2.25} aria-hidden="true" />
              </button>
              <input id={`${id}-piezas`} data-testid="cantidadInput" type="number" inputMode="numeric" min={0} step={1} value={cantidad} placeholder="0" disabled={bloqueado}
                onChange={(e) => setCantidad(e.target.value === '' ? '' : Number(e.target.value))}
                className={`${CAMPO} w-19 px-1 text-center font-mono font-semibold tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none`} />
              <button type="button" aria-label="Agregar una pieza" disabled={bloqueado} className={PASO}
                onClick={() => setCantidad(Number(cantidad || 0) + 1)}>
                <Plus size={20} strokeWidth={2.25} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <TicketPerforationWithContent />

      <div className="p-5 pt-3 md:p-6 md:pt-3">
        <button
          type="submit"
          disabled={bloqueado || isSubmitting}
          className="flex h-14 w-full items-center justify-between rounded-lg bg-[#1E3A5F] px-5 text-[17px] font-semibold text-white hover:bg-[#2B4F7E] active:bg-[#0F2238] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[#2B4F7E] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-[#E4E8EE] disabled:text-[#475569]"
        >
          <span>{isSubmitting ? 'Guardando…' : 'Guardar bulto'}</span>
          {importeEstimado > 0 && !isSubmitting ? <span className="font-mono tabular-nums">≈ {formatDinero(importeEstimado)}</span> : null}
        </button>
        <p className="mt-3 text-center text-[14px] text-[#475569]">
          {bloqueado ? 'Se activa cuando inicies tu turno.' : 'Se guarda en este equipo. Se envía cuando haya señal.'}
        </p>
      </div>
    </form>
  );
}