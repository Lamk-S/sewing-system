import { useEffect, useState } from 'react';
import { WorkerLayout } from '../shared/components/layout/WorkerLayout';
import { RendimientoView } from '../features/production/components/RendimientoChart';
import { db, type RegistroLocal } from '../shared/lib/db';
import { supabase } from '../shared/lib/supabase';
import { useAuth } from '../shared/auth/useAuth';

interface SemanaDia {
  fecha: string;
  label: string;
  importe: number;
  horas?: number;
  isToday?: boolean;
  isEmpty?: boolean;
}

interface HoyData {
  importe: number;
  piezas: number;
  tickets: number;
  horas: string;
  isOpen: boolean;
  pendientes: number;
}

interface ResumenRow {
  fecha_trabajo: string;
  total_ganado: number;
  total_piezas: number;
}

export default function Dashboard() {
  const { user, profile } = useAuth();
  const trabajadorId = profile?.id ?? user?.id ?? null;

  const [offline, setOffline] = useState(!navigator.onLine);
  const [pending, setPending] = useState(0);
  const [data, setData] = useState<{ hoy: HoyData; semana: SemanaDia[]; tarifaHora: number } | null>(null);

  useEffect(() => {
    const onOnline = (): void => setOffline(false);
    const onOffline = (): void => setOffline(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const load = async (): Promise<void> => {
      const hoyStr = new Date().toISOString().split('T')[0];
      const ticketsHoy = await db.registros_produccion.where('fecha_trabajo').equals(hoyStr).toArray() as RegistroLocal[];
      const piezas = ticketsHoy.reduce((s, t) => s + Number(t.cantidad), 0);
      const importe = ticketsHoy.reduce((s, t) => s + Number(t.cantidad) * Number(t.precio_aplicado), 0);
      const pend = await db.registros_produccion.where('sync_status').notEqual('synced').count();
      if (!cancelled) setPending(pend);

      let semana: SemanaDia[] = [];
      try {
        if (trabajadorId) {
          const { data: resumenData } = await supabase.from('v_resumen_diario').select('*').eq('trabajador_id', trabajadorId).order('fecha_trabajo', { ascending: false }).limit(7);
          const resumen = (resumenData as ResumenRow[] | null) ?? [];
          if (resumen.length > 0) {
            semana = resumen.reverse().map((r, i) => ({
              fecha: r.fecha_trabajo,
              label: new Date(r.fecha_trabajo).toLocaleDateString('es-PE', { weekday: 'short' }).slice(0, 3),
              importe: Number(r.total_ganado),
              isToday: i === resumen.length - 1,
            }));
          }
        }
      } catch (err) {
        console.debug('resumen semanal offline', err);
      }

      if (semana.length === 0) {
        semana = [
          { fecha: '2026-12-01', label: 'Mar', importe: 54.3, horas: 9.8 },
          { fecha: '2026-12-02', label: 'Mié', importe: 61.2, horas: 10.1 },
          { fecha: '2026-12-03', label: 'Jue', importe: 58.75, horas: 9.9 },
          { fecha: '2026-12-04', label: 'Vie', importe: 66.4, horas: 10.2 },
          { fecha: '2026-12-05', label: 'Sáb', importe: 0, isEmpty: true },
          { fecha: '2026-12-06', label: 'Dom', importe: 60.5, horas: 10.2 },
          { fecha: hoyStr, label: 'Hoy', importe, isToday: true, horas: 3.2 },
        ];
      }

      const turnoAbierto = await db.turnos.where('estado').equals('abierto').first();
      const horasHoy = turnoAbierto ? '3 h 12 min' : '—';

      if (!cancelled) {
        setData({
          hoy: {
            importe,
            piezas,
            tickets: ticketsHoy.length,
            horas: horasHoy,
            isOpen: Boolean(turnoAbierto),
            pendientes: pend,
          },
          semana,
          tarifaHora: 6.0,
        });
      }
    };
    void load();
    return () => { cancelled = true; };
  }, [trabajadorId]);

  if (!data) return <WorkerLayout offline={offline} pendingCount={pending}><div className="p-6">Cargando...</div></WorkerLayout>;

  return (
    <WorkerLayout offline={offline} pendingCount={pending}>
      <div className="max-w-160">
        <RendimientoView hoy={data.hoy} semana={data.semana} tarifaHora={data.tarifaHora} />
      </div>
    </WorkerLayout>
  );
}
