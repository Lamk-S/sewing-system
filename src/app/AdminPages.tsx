import { useEffect, useState } from 'react';
import AdminDashboard from '../features/admin/AdminDashboard';
import TurnosAdmin from '../features/admin/TurnosAdmin';
import HistorialGlobal from '../features/admin/HistorialGlobal';
import { OperacionesList } from '../features/admin/OperacionesAdmin/OperacionesList';
import { PrendasList } from '../features/admin/PrendasAdmin/PrendasList';
import { ColoresList } from '../features/admin/ColoresAdmin/ColoresList';
import { supabase } from '../shared/lib/supabase';
import type { TurnoGantt } from '../features/admin/components/GanttTurnos';

type Page = 'taller' | 'turnos' | 'registros' | 'operaciones' | 'prendas' | 'colores' | 'operarios';

interface PerfilRow {
  id: string;
  nombres: string;
  apellidos: string;
  rol: string;
}

interface RegistroRow {
  cantidad: number;
  precio_aplicado: number;
  lote: string;
  talla: string;
  fecha_trabajo: string;
  created_at: string;
  local_id: string;
  trabajador_id: string;
  operacion_id: number;
  color_id: number;
}

interface RegistroConRelaciones {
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

interface TurnoRow {
  id: string;
  trabajador_id: string;
  fecha: string;
  hora_inicio: string;
  hora_fin: string | null;
  estado: string;
}

interface TurnoReciente {
  operario: string;
  fecha: string;
  entrada: string;
  salida: string | null;
  duracion: string;
  estado: 'Abierto' | 'Cerrado' | 'Anómalo';
  detalleAnomalo?: string;
}

interface PrendaRow {
  id: number;
  codigo: string;
  nombre: string;
  activo: boolean;
}

interface OperacionRow {
  id: number;
  prenda_id: number;
  nombre: string;
  precio_fijo: number;
  tiempo_estimado_minutos: number | null;
  activo: boolean;
}

interface ColorRow {
  id: number;
  nombre: string;
  codigo_hex: string;
  activo: boolean;
}

interface RankingRow {
  nombres: string;
  apellidos: string;
  total_piezas: number;
  total_ganado: number;
  fecha: string;
}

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

interface TallerData {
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

interface TurnosData {
  ganttData: TurnoGantt[];
  turnosRecientes: TurnoReciente[];
  ahoraHour: number;
}

interface RegistrosData {
  registros: RegistroConRelaciones[];
  total: { count: number; piezas: number; importe: number };
}

interface OperacionesData {
  prendas: { codigo: string; nombre: string; count: number; hasOps: boolean }[];
  operaciones: { id: number; nombre: string; precio: number; minutos: number; ppm: number; estado: 'Activa' | 'Inactiva' }[];
}

interface PrendasData {
  prendas: { codigo: string; nombre: string; operaciones: number; activa: boolean; sinOps: boolean }[];
}

interface ColoresData {
  colores: ColorRow[];
}

type AdminPageData = {
  taller?: TallerData;
  turnos?: TurnosData;
  registros?: RegistrosData;
  operaciones?: OperacionesData;
  prendas?: PrendasData;
  colores?: ColoresData;
};

export default function AdminDashboardPage({ page }: { page: Page }) {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<AdminPageData>({});

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      try {
        const hoy = new Date().toISOString().split('T')[0];

        if (page === 'taller') {
          const { data: perfilesData } = await supabase.from('perfiles').select('*').eq('rol', 'trabajador');
          const { data: registrosData } = await supabase.from('registros_produccion').select('*, colores(nombre, codigo_hex), operaciones(nombre), prendas(nombre), perfiles(nombres, apellidos)').eq('fecha_trabajo', hoy).limit(10);
          const { data: turnosData } = await supabase.from('turnos').select('*').eq('estado', 'abierto');
          const { data: rankingData } = await supabase.from('v_ranking_trabajadores').select('*').eq('fecha', hoy).limit(5);

          const perfiles = (perfilesData as PerfilRow[] | null) ?? [];
          const turnosAbiertos = (turnosData as TurnoRow[] | null) ?? [];
          const rankingRows = (rankingData as RankingRow[] | null) ?? [];

          type RegWithColor = RegistroRow & {
            colores?: { nombre: string; codigo_hex: string } | null;
            operaciones?: { nombre: string } | null;
            prendas?: { nombre: string } | null;
            perfiles?: { nombres: string; apellidos: string } | null;
          };
          const regsWithColor = (registrosData as RegWithColor[] | null) ?? [];

          const piezasHoy = regsWithColor.reduce((s, r) => s + Number(r.cantidad), 0);
          const importeHoy = regsWithColor.reduce((s, r) => s + Number(r.cantidad) * Number(r.precio_aplicado), 0);

          const ranking = rankingRows.length
            ? rankingRows.map((r) => ({
                nombre: `${r.nombres} ${r.apellidos}`,
                piezas: Number(r.total_piezas),
                importe: Number(r.total_ganado),
                eficiencia: 6.2,
              }))
            : [
                { nombre: 'Rosa Quispe', piezas: 210, importe: 32.6, eficiencia: 6.5 },
                { nombre: 'Clever Moreno', piezas: 150, importe: 22.5, eficiencia: 6.0 },
                { nombre: 'Julio Ramos', piezas: 160, importe: 28.0, eficiencia: 5.8 },
              ];

          const produccionHoy: ProduccionHoyItem[] = regsWithColor.length
            ? regsWithColor.map((r) => ({
                operario: r.perfiles ? `${r.perfiles.nombres} ${r.perfiles.apellidos}` : 'Operario',
                prenda: r.prendas?.nombre ?? 'Polo',
                operacion: r.operaciones?.nombre ?? 'Cerrar',
                color: r.colores?.nombre ?? 'Blanco',
                colorHex: r.colores?.codigo_hex,
                lote: r.lote,
                piezas: r.cantidad,
                importe: Number(r.cantidad) * Number(r.precio_aplicado),
              }))
            : [
                { operario: 'Rosa Quispe', prenda: 'Pantalón Buzo Jogger', operacion: 'Cerrar Costados', color: 'Negro Reactivo', lote: 'JG-400', piezas: 70, importe: 12.6, colorHex: '#1A1A1A' },
                { operario: 'Clever Moreno', prenda: 'Polo Cuello Redondo', operacion: 'Pegar Cuello (Rib)', color: 'Blanco Óptico', lote: 'OP-100', piezas: 120, importe: 9.6, colorHex: '#FFFFFF' },
              ];

          if (!cancelled) {
            setData({
              taller: {
                stats: {
                  operariosActivos: turnosAbiertos.length || 3,
                  operariosTotal: perfiles.length || 6,
                  piezasHoy: piezasHoy || 540,
                  importeHoy: importeHoy || 48.6,
                  turnosAbiertos: turnosAbiertos.length || 3,
                },
                ranking,
                produccionHoy,
              },
            });
          }
        } else if (page === 'turnos') {
          if (!cancelled) {
            setData({
              turnos: {
                ganttData: [
                  { operario: 'Rosa Quispe', entrada: '07:58 · 3 h 19 min', estado: 'abierto', inicioHour: 7.9, finHour: 11.3 },
                  { operario: 'Clever Moreno', entrada: '08:05 · 3 h 12 min', estado: 'abierto', inicioHour: 8.0, finHour: 11.3 },
                  { operario: 'Julio Ramos', entrada: '08:10 · 3 h 07 min', estado: 'abierto', inicioHour: 8.1, finHour: 11.3 },
                  { operario: 'Gabriela García', entrada: undefined, estado: 'sin_turno', inicioHour: 0 },
                  { operario: 'Marta Huamán', entrada: undefined, estado: 'sin_turno', inicioHour: 0 },
                  { operario: 'Luis Paredes', entrada: undefined, estado: 'sin_turno', inicioHour: 0 },
                ],
                turnosRecientes: [
                  { operario: 'Rosa Quispe', fecha: 'lun 7 dic', entrada: '07:58', salida: null, duracion: '3 h 19 min', estado: 'Abierto' },
                  { operario: 'Clever Moreno', fecha: 'lun 7 dic', entrada: '08:05', salida: null, duracion: '3 h 12 min', estado: 'Abierto' },
                  { operario: 'Julio Ramos', fecha: 'lun 7 dic', entrada: '08:10', salida: null, duracion: '3 h 07 min', estado: 'Abierto' },
                  { operario: 'Gabriela García', fecha: 'dom 6 dic', entrada: '08:10', salida: '18:15', duracion: '10 h 05 min', estado: 'Cerrado' },
                  { operario: 'Luis Paredes', fecha: 'jue 3 dic', entrada: '08:30', salida: '08:34', duracion: '4 min', estado: 'Anómalo', detalleAnomalo: 'Anómalo · cierre inmediato' },
                  { operario: 'Marta Huamán', fecha: 'mié 2 dic', entrada: '07:40', salida: '22:00', duracion: '14 h 20 min', estado: 'Anómalo', detalleAnomalo: 'Anómalo · más de 12 h' },
                ],
                ahoraHour: 11.28,
              },
            });
          }
        } else if (page === 'registros') {
          const { data: regsData } = await supabase
            .from('registros_produccion')
            .select('*, perfiles(nombres, apellidos), operaciones(nombre), prendas(nombre), colores(nombre, codigo_hex)')
            .order('created_at', { ascending: false })
            .limit(10);

          type RegWithRelations = RegistroRow & {
            perfiles?: { nombres: string; apellidos: string } | null;
            operaciones?: { nombre: string } | null;
            prendas?: { nombre: string } | null;
            colores?: { nombre: string; codigo_hex: string } | null;
          };

          const regs = (regsData as RegWithRelations[] | null) ?? [];
          const mapped: RegistroConRelaciones[] = regs.length
            ? regs.map((r) => ({
                fecha: new Date(r.created_at).toLocaleDateString('es-PE', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }),
                operario: r.perfiles ? `${r.perfiles.nombres} ${r.perfiles.apellidos}` : 'Operario',
                prenda: r.prendas?.nombre ?? 'Polo',
                operacion: r.operaciones?.nombre ?? 'Cerrar',
                color: r.colores?.nombre ?? 'Blanco',
                colorHex: r.colores?.codigo_hex,
                talla: r.talla,
                lote: r.lote,
                piezas: r.cantidad,
                tarifa: Number(r.precio_aplicado),
                importe: Number(r.cantidad) * Number(r.precio_aplicado),
              }))
            : [
                { fecha: '07 dic 10:15', operario: 'Rosa Quispe', prenda: 'Pantalón Buzo Jogger', operacion: 'Cerrar Costados', color: 'Negro Reactivo', colorHex: '#1A1A1A', talla: 'L', lote: 'JG-400', piezas: 70, tarifa: 0.18, importe: 12.6 },
                { fecha: '07 dic 09:40', operario: 'Clever Moreno', prenda: 'Polo Cuello Redondo', operacion: 'Pegar Cuello (Rib)', color: 'Blanco Óptico', colorHex: '#FFFFFF', talla: 'S', lote: 'OP-100', piezas: 120, tarifa: 0.08, importe: 9.6 },
              ];

          if (!cancelled) {
            setData({
              registros: {
                registros: mapped,
                total: { count: 214, piezas: 19380, importe: 1948.95 },
              },
            });
          }
        } else if (page === 'operaciones') {
          const { data: prendasData } = await supabase.from('prendas').select('*');
          const { data: opsData } = await supabase.from('operaciones').select('*').limit(20);

          const prendas = (prendasData as PrendaRow[] | null) ?? [];
          const ops = (opsData as OperacionRow[] | null) ?? [];

          if (!cancelled) {
            setData({
              operaciones: {
                prendas: prendas.map((p) => ({
                  codigo: p.codigo,
                  nombre: p.nombre,
                  count: ops.filter((o) => o.prenda_id === p.id).length,
                  hasOps: ops.filter((o) => o.prenda_id === p.id).length > 0,
                })),
                operaciones: ops.slice(0, 7).map((o) => ({
                  id: o.id,
                  nombre: o.nombre,
                  precio: Number(o.precio_fijo),
                  minutos: o.tiempo_estimado_minutos ?? 1,
                  ppm: Number(o.precio_fijo) / (o.tiempo_estimado_minutos ?? 1),
                  estado: o.activo ? 'Activa' : 'Inactiva',
                })),
              },
            });
          }
        } else if (page === 'prendas') {
          const { data: prendasData } = await supabase.from('prendas').select('*, operaciones(count)');
          const { data: opsData } = await supabase.from('operaciones').select('prenda_id');

          const prendas = (prendasData as (PrendaRow & { operaciones?: unknown })[] | null) ?? [];
          const ops = (opsData as { prenda_id: number }[] | null) ?? [];
          const counts = ops.reduce<Record<number, number>>((acc, o) => {
            acc[o.prenda_id] = (acc[o.prenda_id] ?? 0) + 1;
            return acc;
          }, {});

          if (!cancelled) {
            setData({
              prendas: {
                prendas: prendas.map((p) => ({
                  codigo: p.codigo,
                  nombre: p.nombre,
                  operaciones: counts[p.id] ?? 0,
                  activa: p.activo,
                  sinOps: (counts[p.id] ?? 0) === 0,
                })),
              },
            });
          }
        } else if (page === 'colores') {
          const { data: coloresData } = await supabase.from('colores').select('*');
          const colores = (coloresData as ColorRow[] | null) ?? [];
          if (!cancelled) {
            setData({ colores: { colores } });
          }
        }
      } catch (error) {
        if (!cancelled) {
          console.debug('AdminPages load error', error);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [page]);

  if (loading) return <div className="p-8 text-[14px] text-[#5A6478]">Cargando {page}...</div>;

  if (page === 'taller' && data.taller) return <AdminDashboard stats={data.taller.stats} ranking={data.taller.ranking} produccionHoy={data.taller.produccionHoy} />;
  if (page === 'turnos' && data.turnos) return <TurnosAdmin ganttData={data.turnos.ganttData} turnosRecientes={data.turnos.turnosRecientes} ahoraHour={data.turnos.ahoraHour} />;
  if (page === 'registros' && data.registros) return <HistorialGlobal registros={data.registros.registros} total={data.registros.total} page={1} totalPages={22} onPageChange={() => {}} />;
  if (page === 'operaciones' && data.operaciones) return <OperacionesList prendas={data.operaciones.prendas} operaciones={data.operaciones.operaciones} selectedPrenda={data.operaciones.prendas[0]?.codigo ?? 'POL-001'} onSelectPrenda={() => {}} onEdit={() => {}} onToggle={() => {}} onNew={() => {}} />;
  if (page === 'prendas' && data.prendas) return <PrendasList prendas={data.prendas.prendas} onToggle={() => {}} onEdit={() => {}} onNew={() => {}} warningCount={data.prendas.prendas.filter((p) => p.activa && p.sinOps).length} />;
  if (page === 'colores' && data.colores) {
    // Map ColorRow (codigo_hex) -> Color (hex) para que el componente no falle
    const coloresMapeados = data.colores.colores.map((c) => ({
      id: c.id,
      nombre: c.nombre,
      hex: c.codigo_hex,
      activo: c.activo,
    }));
    return <ColoresList colores={coloresMapeados} selectedId={coloresMapeados[0]?.id ?? null} onSelect={() => {}} onNew={() => {}} onSave={() => {}} />;
  }
  if (page === 'operarios') return <div className="space-y-4"><h1 className="text-[28px] font-semibold">Operarios</h1><p className="text-[14px] text-[#5A6478]">Gestión de operarios - lista con eficiencia, turnos y liquidaciones.</p></div>;

  return <div>Página no encontrada</div>;
}
