import { useState } from 'react';
import { AdminTable, AdminTableRow, AdminTableCell } from '../../shared/components/ui/AdminTable';
import { ColorDot } from '../../shared/components/ui/ColorDot';

interface Registro {
  fecha: string;
  operario: string;
  prenda: string;
  operacion: string;
  color: string;
  colorHex?: string;
  talla: string;
  lote: string;
  piezas: number;
  tarifa: number;
  importe: number;
}

interface Props {
  registros: Registro[];
  total: { count: number; piezas: number; importe: number };
  page: number;
  totalPages: number;
  onPageChange: (p: number) => void;
}

export default function HistorialGlobal({ registros, total, page, totalPages, onPageChange }: Props) {
  const [buscar, setBuscar] = useState('');
  const [exportOpen, setExportOpen] = useState(false);

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-4">
        <h1 className="text-[28px] font-semibold tracking-tight">Registros</h1>
        <div className="relative">
          <button
            onClick={() => setExportOpen(!exportOpen)}
            className="h-9 px-4 rounded-lg bg-[#1E3A5F] text-white text-[13px] font-semibold inline-flex items-center gap-1.5 hover:bg-[#2B4F7E]"
          >
            Exportar <span>▼</span>
          </button>
          {exportOpen && (
            <div className="absolute right-0 mt-2 w-70 rounded-xl border border-[#E2E8F0] bg-white shadow-lg z-10 overflow-hidden">
              <button className="w-full text-left px-4 py-3 hover:bg-[#F8FAFC] border-b border-[#E2E8F0]">
                <p className="text-[13px] font-semibold">Liquidación en Excel</p>
                <p className="text-[11px] text-[#5A6478]">Resumen por operario y detalle de tickets</p>
              </button>
              <button className="w-full text-left px-4 py-3 hover:bg-[#F8FAFC]">
                <p className="text-[13px] font-semibold">Reporte en PDF</p>
                <p className="text-[11px] text-[#5A6478]">Los {total.count} registros del filtro actual</p>
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[1.5fr_0.7fr_0.7fr_0.6fr_0.6fr] gap-2">
        <div>
          <label className="block text-[11px] font-mono font-semibold text-[#5A6478] mb-1">Buscar</label>
          <div className="relative">
            <input value={buscar} onChange={(e) => setBuscar(e.target.value)} placeholder="Lote, operación u operario" className="w-full h-9 pl-8 pr-3 rounded-lg border border-[#E2E8F0] bg-white text-[13px] outline-none focus:border-[#1E3A5F] focus:ring-2 focus:ring-[#1E3A5F]/20" />
            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#94A3B8]">⌕</span>
          </div>
        </div>
        {[
          { label: 'Desde', value: '01/12/2026' },
          { label: 'Hasta', value: '07/12/2026' },
          { label: 'Operario', value: 'Todos' },
          { label: 'Prenda', value: 'Todas' },
        ].map((f) => (
          <div key={f.label}>
            <label className="block text-[11px] font-mono font-semibold text-[#5A6478] mb-1">{f.label}</label>
            <input defaultValue={f.value} className="w-full h-9 px-3 rounded-lg border border-[#E2E8F0] bg-white text-[13px]" />
          </div>
        ))}
      </div>

      <p className="text-[12px] font-mono text-[#475569]">
        {total.count} registros · {total.piezas.toLocaleString()} piezas · <span className="font-semibold text-[#0F172A]">${total.importe.toFixed(2)}</span> · lo que ves ya está en el servidor; los tickets guardados en el equipo de un operario aparecen cuando se envían.
      </p>

      <AdminTable columns={[
        { key: 'fecha', label: 'Fecha ↓' },
        { key: 'operario', label: 'Operario' },
        { key: 'prenda', label: 'Prenda' },
        { key: 'operacion', label: 'Operación' },
        { key: 'color', label: 'Color' },
        { key: 'talla', label: 'Talla' },
        { key: 'lote', label: 'Lote' },
        { key: 'piezas', label: 'Piezas' },
        { key: 'tarifa', label: 'Tarifa' },
        { key: 'importe', label: 'Importe' },
      ]}>
        {registros.map((r, i) => (
          <AdminTableRow key={`${r.lote}-${r.fecha}-${i}`}>
            <AdminTableCell mono className="text-[12px]">{r.fecha}</AdminTableCell>
            <AdminTableCell className="font-medium">{r.operario}</AdminTableCell>
            <AdminTableCell>{r.prenda}</AdminTableCell>
            <AdminTableCell>{r.operacion}</AdminTableCell>
            <AdminTableCell><ColorDot nombre={r.color} hex={r.colorHex} size="sm" /></AdminTableCell>
            <AdminTableCell mono>{r.talla}</AdminTableCell>
            <AdminTableCell mono>{r.lote}</AdminTableCell>
            <AdminTableCell mono>{r.piezas}</AdminTableCell>
            <AdminTableCell mono>${r.tarifa.toFixed(2)}</AdminTableCell>
            <AdminTableCell mono className="font-semibold">${r.importe.toFixed(2)}</AdminTableCell>
          </AdminTableRow>
        ))}
      </AdminTable>

      <div className="flex items-center justify-between text-[13px]">
        <span className="text-[#5A6478]">Mostrando <strong className="text-[#0F172A]">1–10 de {total.count}</strong></span>
        <div className="flex items-center gap-2">
          <button onClick={() => onPageChange(Math.max(1, page - 1))} className="h-8 px-3 rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC]">Anterior</button>
          <span className="font-mono text-[12px]">{page} / {totalPages}</span>
          <button onClick={() => onPageChange(Math.min(totalPages, page + 1))} className="h-8 px-3 rounded-lg border border-[#1E3A5F] bg-white text-[#1E3A5F] hover:bg-[#F0F4F9]">Siguiente</button>
        </div>
      </div>
    </div>
  );
}
