import { useState, useMemo } from 'react';
import { TicketPerforationWithContent } from '../../../shared/components/ui/TicketPerforation';
import { TallaSelector } from '../../../shared/components/ui/TallaSelector';
import type { CatalogItem } from '../../../shared/lib/db';

export interface Catalog {
  prendas: CatalogItem[];
  operaciones: CatalogItem[];
  colores: CatalogItem[];
}

interface Props {
  catalog: Catalog;
  turnoAbierto: boolean;
  offline: boolean;
  onSubmit: (data: { prendaId: number; operacionId: number; colorId: number; talla: string; lote: string; cantidad: number }) => Promise<void>;
  isSubmitting?: boolean;
  pendingCount?: number;
}

export function RegistroBultoForm({ catalog, turnoAbierto, offline, onSubmit, isSubmitting, pendingCount }: Props) {
  const [prendaId, setPrendaId] = useState<number | ''>('');
  const [operacionId, setOperacionId] = useState<number | ''>('');
  const [colorId, setColorId] = useState<number | ''>('');
  const [talla, setTalla] = useState('M');
  const [lote, setLote] = useState('');
  const [cantidad, setCantidad] = useState<number | ''>('');

  const operacionesFiltradas = useMemo(() => {
    if (!prendaId) return [];
    return catalog.operaciones.filter((o) => o.prenda_id === Number(prendaId));
  }, [prendaId, catalog.operaciones]);

  const operacionSeleccionada = useMemo(() => {
    return catalog.operaciones.find((o) => o.id === Number(operacionId));
  }, [operacionId, catalog.operaciones]);

  const importeEstimado = operacionSeleccionada && cantidad ? Number(operacionSeleccionada.precio_fijo ?? 0) * Number(cantidad) : 0;

  const canSubmit = turnoAbierto && !isSubmitting;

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

  const colorSeleccionado = catalog.colores.find((c) => c.id === Number(colorId));

  return (
    <div className="bg-white rounded-xl border border-[#D6D1C2] overflow-hidden max-w-160">
      <div className="px-6 md:px-7 py-3 bg-[#F6F4EE]/60 border-b border-[#D6D1C2] flex items-center justify-between">
        <span className="text-[12px] font-mono text-[#5A6478]">TICKET DE BULTO • JORNADA</span>
        <span className="text-[12px] font-mono font-semibold text-[#0F172A]">AMERICA / LIMA</span>
      </div>

      <form onSubmit={handleSubmit} noValidate data-testid="registroForm">
        <div className="p-6 md:p-7 space-y-6">
          <div className="grid gap-5">
            <div>
              <label className="block text-[15px] font-bold mb-2 text-[#0F172A]">Prenda</label>
              <select
                data-testid="prendaSelect"
                value={prendaId}
                onChange={(e) => { setPrendaId(e.target.value ? Number(e.target.value) : ''); setOperacionId(''); }}
                disabled={!turnoAbierto}
                className="w-full h-12 px-3.5 rounded-lg border border-[#1E3A5F] bg-white text-[15px] text-[#0F172A] outline-none focus:border-[#2B4F7E] focus:ring-[3px] focus:ring-[#2B4F7E]/25 disabled:opacity-50"
              >
                <option value="">Elige la prenda</option>
                {catalog.prendas.map((p) => (
                  <option key={p.id} value={p.id}>{p.codigo ? `${p.codigo} · ` : ''}{p.nombre}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[15px] font-bold mb-2 text-[#0F172A]">Operación</label>
              <select
                data-testid="operacionSelect"
                value={operacionId}
                onChange={(e) => setOperacionId(e.target.value ? Number(e.target.value) : '')}
                disabled={!turnoAbierto}
                className="w-full h-12 px-3.5 rounded-lg border border-[#1E3A5F] bg-white text-[15px] text-[#0F172A] outline-none focus:border-[#2B4F7E] focus:ring-[3px] focus:ring-[#2B4F7E]/25 disabled:opacity-50"
              >
                <option value="">Elige la operación</option>
                {operacionesFiltradas.map((op) => (
                  <option key={op.id} value={op.id}>{op.nombre} · ${Number(op.precio_fijo ?? 0).toFixed(2)}/pz</option>
                ))}
              </select>
              {operacionSeleccionada && (
                <p className="mt-2 text-[13px] text-[#475569]">Tarifa <span className="font-mono font-semibold text-[#0F172A]">${Number(operacionSeleccionada.precio_fijo ?? 0).toFixed(2)} por pieza</span></p>
              )}
            </div>

            <div>
              <label className="block text-[15px] font-bold mb-2 text-[#0F172A]">Color {colorSeleccionado ? `· ${colorSeleccionado.nombre}` : ''}</label>
              <select
                data-testid="colorSelect"
                value={colorId}
                onChange={(e) => setColorId(e.target.value ? Number(e.target.value) : '')}
                disabled={!turnoAbierto}
                className="w-full h-12 px-3.5 rounded-lg border border-[#1E3A5F] bg-white text-[15px] text-[#0F172A] outline-none focus:border-[#2B4F7E] focus:ring-[3px] focus:ring-[#2B4F7E]/25 disabled:opacity-50"
              >
                <option value="">Elige el color</option>
                {catalog.colores.map((c) => (
                  <option key={c.id} value={c.id}>{c.nombre}</option>
                ))}
              </select>
            </div>

            <TallaSelector value={talla} onChange={setTalla} disabled={!turnoAbierto} />

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-[15px] font-bold mb-2 text-[#0F172A]">Lote u orden</label>
                <input
                  value={lote}
                  onChange={(e) => setLote(e.target.value)}
                  placeholder="OP-101"
                  disabled={!turnoAbierto}
                  className="w-full h-12 px-3.5 rounded-lg border border-[#1E3A5F] bg-white text-[15px] uppercase placeholder:normal-case outline-none focus:border-[#2B4F7E] focus:ring-[3px] focus:ring-[#2B4F7E]/25 disabled:opacity-50"
                />
              </div>
              <div>
                <label className="block text-[15px] font-bold mb-2 text-[#0F172A]">Piezas</label>
                <input
                  data-testid="cantidadInput"
                  type="number"
                  inputMode="numeric"
                  value={cantidad}
                  onChange={(e) => {
                    const v = e.target.value;
                    setCantidad(v === '' ? '' : Number(v));
                  }}
                  placeholder="120"
                  disabled={!turnoAbierto}
                  className="w-full h-12 px-3.5 rounded-lg border border-[#1E3A5F] bg-white text-[15px] tabular-nums outline-none focus:border-[#2B4F7E] focus:ring-[3px] focus:ring-[#2B4F7E]/25 disabled:opacity-50"
                />
              </div>
            </div>
          </div>
        </div>

        <TicketPerforationWithContent />

        <div className="p-6 pt-4 md:px-7 md:pb-7 space-y-3">
          <button
            type="submit"
            disabled={!canSubmit}
            className="w-full h-12 rounded-lg bg-[#1E3A5F] hover:bg-[#2B4F7E] active:bg-[#0F2238] text-white text-[16px] font-semibold flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[#2B4F7E]/30 focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? 'Guardando...' : `Registrar Bulto${importeEstimado > 0 ? ` ≈ $${importeEstimado.toFixed(2)}` : ''}`}
          </button>
          <p className="text-[13px] text-center text-[#5A6478]">
            {offline ? 'Se guarda en este equipo. Se envía cuando haya señal.' : 'Se guarda y se envía al servidor.'}
            {pendingCount ? ` · ${pendingCount} por enviar` : ''}
          </p>
        </div>
      </form>
    </div>
  );
}
