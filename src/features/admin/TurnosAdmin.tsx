import { GanttTurnos, type TurnoGantt } from './components/GanttTurnos';
import { AdminTable, AdminTableRow, AdminTableCell } from '../../shared/components/ui/AdminTable';

interface TurnoReciente {
  operario: string;
  fecha: string;
  entrada: string;
  salida: string | null;
  duracion: string;
  estado: 'Abierto' | 'Cerrado' | 'Anómalo';
  detalleAnomalo?: string;
}

interface Props {
  ganttData: TurnoGantt[];
  turnosRecientes: TurnoReciente[];
  ahoraHour: number;
}

export default function TurnosAdmin({ ganttData, turnosRecientes, ahoraHour }: Props) {
  const porRevisar = turnosRecientes.filter((t) => t.estado === 'Anómalo').length;

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-[28px] md:text-[34px] font-semibold tracking-tight">Turnos</h1>
          <p className="mt-1 text-[14px] text-[#475569]">3 de 6 operarios en turno · actualizado hace 1 min</p>
        </div>
        <div className="flex items-center gap-2">
          <button className="h-8 px-3 rounded-lg bg-white border border-[#E2E8F0] text-[13px] font-medium">‹</button>
          <span className="h-8 px-3 inline-flex items-center rounded-lg bg-white border border-[#E2E8F0] text-[13px] font-medium">Lunes 7 de diciembre</span>
          <button className="h-8 px-3 rounded-lg bg-white border border-[#E2E8F0] text-[13px] font-medium">›</button>
        </div>
      </div>

      <GanttTurnos turnos={ganttData} ahoraHour={ahoraHour} />

      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-[15px] font-bold">Turnos recientes</h2>
          <button className="h-7 px-3 rounded-lg bg-white border border-[#E2E8F0] text-[12px] font-medium">
            Solo los que hay que revisar · {porRevisar}
          </button>
        </div>

        <AdminTable columns={[
          { key: 'operario', label: 'Operario' },
          { key: 'fecha', label: 'Fecha' },
          { key: 'entrada', label: 'Entrada' },
          { key: 'salida', label: 'Salida' },
          { key: 'duracion', label: 'Duración' },
          { key: 'estado', label: 'Estado' },
        ]}>
          {turnosRecientes.map((t, i) => (
            <AdminTableRow key={`${t.operario}-${i}`}>
              <AdminTableCell className="font-semibold">{t.operario}</AdminTableCell>
              <AdminTableCell className="font-mono text-[12px]">{t.fecha}</AdminTableCell>
              <AdminTableCell mono>{t.entrada}</AdminTableCell>
              <AdminTableCell mono>{t.salida ?? '–'}</AdminTableCell>
              <AdminTableCell mono>{t.duracion}</AdminTableCell>
              <AdminTableCell>
                {t.estado === 'Abierto' && <span className="inline-flex px-2.5 py-1 rounded-full border border-[#1E3A5F] bg-[#F0F4F9] text-[12px] font-medium text-[#1E3A5F]">Abierto</span>}
                {t.estado === 'Cerrado' && <span className="inline-flex px-2.5 py-1 rounded-full bg-[#F1F5F9] text-[12px]">Cerrado</span>}
                {t.estado === 'Anómalo' && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-dashed border-[#B91C1C] bg-[#FEE2E2] text-[12px] text-[#7F1D1D]">
                    ⚠ {t.detalleAnomalo}
                  </span>
                )}
              </AdminTableCell>
            </AdminTableRow>
          ))}
        </AdminTable>
      </div>
    </div>
  );
}
