interface Prenda {
  codigo: string;
  nombre: string;
  operaciones: number;
  activa: boolean;
  sinOps?: boolean;
}

interface Props {
  prendas: Prenda[];
  onToggle: (codigo: string) => void;
  onEdit: (codigo: string) => void;
  onNew: () => void;
  warningCount: number;
}

export function PrendasList({ prendas, onToggle, onEdit, onNew, warningCount }: Props) {
  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-[28px] font-semibold tracking-tight">Prendas</h1>
          <p className="text-[13px] text-[#475569] mt-1">{prendas.filter((p)=>p.activa).length} prendas activas · una prenda desactivada deja de ofrecerse a los operarios.</p>
        </div>
      </div>

      {warningCount > 0 && (
        <div className="p-3 rounded-lg border border-dashed border-[#B45309] bg-[#FFFBEB] flex gap-2">
          <span className="text-[14px]">⚠</span>
          <p className="text-[12px] text-[#78350F]">{warningCount} prendas activas no tienen operaciones (CAS-001 y CAM-001). Un operario no puede registrar bultos de una prenda sin operaciones. <button className="underline font-semibold">Agregar operaciones →</button></p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-6">
        <div>
          <div className="flex items-center justify-between border-b-2 border-[#0F172A] pb-2 mb-3">
            <h2 className="text-[13px] font-bold">Todas las prendas</h2>
            <span className="text-[11px] font-mono text-[#5A6478]">Código y nombre</span>
          </div>

          <div className="space-y-2">
            {prendas.map((p) => (
              <div key={p.codigo} className="rounded-lg border border-[#E2E8F0] bg-white p-3 flex items-center gap-3">
                <div className="shrink-0 px-2 py-1 rounded bg-[#F8FAFC] border border-[#E2E8F0] text-[11px] font-mono font-semibold">{p.codigo}</div>
                <div className="flex-1 min-w-0">
                  <p className="text-[13px] font-semibold truncate">{p.nombre}</p>
                  <p className="text-[11px] text-[#5A6478]">{p.sinOps ? <span className="inline-flex px-1.5 py-0.5 rounded border border-dashed border-[#B45309] bg-[#FFFBEB] text-[#78350F] text-[10px]">Sin operaciones</span> : `${p.operaciones} operaciones`}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => onToggle(p.codigo)}
                    className={`relative w-11 h-6 rounded-full transition-colors ${p.activa ? 'bg-[#1E3A5F]' : 'bg-[#E2E8F0]'}`}
                    aria-label={p.activa ? 'Desactivar' : 'Activar'}
                  >
                    <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all ${p.activa ? 'left-5' : 'left-0.5'}`} />
                  </button>
                  <span className="text-[11px] w-12">{p.activa ? 'Activa' : 'Inactiva'}</span>
                  <button onClick={() => onEdit(p.codigo)} className="h-7 px-3 rounded-lg border border-[#E2E8F0] bg-white text-[12px] hover:bg-[#F8FAFC]">Editar</button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 h-fit">
          <h3 className="text-[14px] font-bold mb-4">Nueva prenda</h3>
          <div className="space-y-4">
            <div>
              <label className="block text-[13px] font-semibold mb-1">Código</label>
              <div className="flex gap-2">
                <input defaultValue="POL-003" className="flex-1 h-10 px-3 rounded-lg border border-[#E2E8F0] text-[13px] font-mono" />
                <button className="h-10 px-3 rounded-lg border border-[#E2E8F0] bg-white text-[12px]">Generar</button>
              </div>
              <p className="mt-1 text-[11px] text-[#5A6478]">Identifica la prenda en el taller. No se puede repetir.</p>
            </div>
            <div>
              <label className="block text-[13px] font-semibold mb-1">Nombre</label>
              <input placeholder="Ej: Polo Cuello Redondo M/C" className="w-full h-10 px-3 rounded-lg border border-[#B91C1C] text-[13px] focus:border-[#B91C1C] outline-none" autoFocus />
              <p className="mt-1 text-[11px] text-[#B91C1C] flex items-center gap-1">⊘ Escribe el nombre de la prenda.</p>
            </div>
            <label className="flex items-center gap-2 text-[12px]">
              <span className="relative w-9 h-5 rounded-full bg-[#1E3A5F] inline-block"><span className="absolute top-0.5 left-4 w-4 h-4 rounded-full bg-white" /></span>
              Activa desde el inicio
            </label>
            <div className="flex gap-2 pt-2">
              <button onClick={onNew} className="flex-1 h-10 rounded-lg bg-[#1E3A5F] text-white text-[13px] font-semibold hover:bg-[#2B4F7E]">Crear prenda</button>
              <button className="h-10 px-4 rounded-lg border border-[#E2E8F0] bg-white text-[13px]">Cancelar</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
