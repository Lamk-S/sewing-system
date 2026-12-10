interface ProduccionHoyItem {
  operario: string;
  prenda: string;
  operacion: string;
  color: string;
  lote: string;
  piezas: number;
  importe: number;
  colorHex?: string;
}

interface Props {
  stats: {
    operariosActivos: number;
    operariosTotal: number;
    piezasHoy: number;
    importeHoy: number;
    turnosAbiertos: number;
  };
  ranking: { nombre: string; piezas: number; importe: number; eficiencia?: number }[];
  produccionHoy: ProduccionHoyItem[];
}

export default function AdminDashboard({ stats, ranking, produccionHoy }: Props) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[28px] md:text-[34px] font-semibold tracking-tight">Taller hoy</h1>
        <p className="text-[14px] text-[#475569] mt-1">{stats.operariosActivos} de {stats.operariosTotal} operarios en turno · actualizado hace 1 min</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-5">
          <p className="text-[12px] font-mono font-semibold text-[#5A6478]">PIEZAS HOY</p>
          <p className="text-[32px] font-mono font-semibold mt-1">{stats.piezasHoy}</p>
          <p className="text-[12px] text-[#5A6478] mt-1">{stats.turnosAbiertos} turnos abiertos</p>
        </div>
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-5">
          <p className="text-[12px] font-mono font-semibold text-[#5A6478]">IMPORTE HOY</p>
          <p className="text-[32px] font-mono font-semibold mt-1">${stats.importeHoy.toFixed(2)}</p>
          <p className="text-[12px] text-[#5A6478] mt-1">Estimado del día</p>
        </div>
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-5">
          <p className="text-[12px] font-mono font-semibold text-[#5A6478]">OPERARIOS</p>
          <p className="text-[32px] font-mono font-semibold mt-1">{stats.operariosActivos}/{stats.operariosTotal}</p>
          <p className="text-[12px] text-[#5A6478] mt-1">En turno</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-6">
        <div className="rounded-xl border border-[#E2E8F0] bg-white">
          <div className="px-6 py-4 border-b border-[#E2E8F0]"><h3 className="font-bold text-[14px]">Producción de hoy</h3></div>
          <div className="divide-y divide-[#E2E8F0]">
            {produccionHoy.map((p, i) => (
              <div key={`${p.lote}-${i}`} className="px-6 py-3 flex items-center justify-between text-[13px]">
                <div>
                  <p className="font-semibold">{p.operario} · {p.prenda} · {p.operacion}</p>
                  <p className="text-[12px] text-[#5A6478]">{p.color} · {p.lote}</p>
                </div>
                <div className="text-right">
                  <p className="font-mono font-semibold">{p.piezas} pzs</p>
                  <p className="font-mono text-[12px] text-[#5A6478]">${p.importe.toFixed(2)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] bg-white">
          <div className="px-6 py-4 border-b border-[#E2E8F0]"><h3 className="font-bold text-[14px]">Ranking hoy</h3></div>
          <div className="divide-y divide-[#E2E8F0]">
            {ranking.map((r, i) => (
              <div key={r.nombre} className="px-6 py-3 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="w-6 h-6 rounded-full bg-[#F1F5F9] flex items-center justify-center text-[11px] font-mono font-semibold">{i+1}</span>
                  <div>
                    <p className="text-[13px] font-semibold">{r.nombre}</p>
                    <p className="text-[11px] text-[#5A6478]">{r.piezas} pzs</p>
                  </div>
                </div>
                <span className="text-[13px] font-mono">${r.importe.toFixed(2)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
