import { useEffect, useState, useMemo } from 'react';
import { WorkerLayout } from '../../shared/components/layout/WorkerLayout';
import { TurnoCard } from './components/TurnoCard';
import { ConfirmDialog } from '../../shared/components/ui/ConfirmDialog';
import { useAuth } from '../../shared/auth/AuthProvider';
import { supabase } from '../../shared/lib/supabase';
import { db, type TurnoLocal } from '../../shared/lib/db';

function generateLocalId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 11)}`;
}

interface Stats {
  tickets: number;
  piezas: number;
  importe: number;
}

export default function TurnoManager() {
  const { user, profile } = useAuth();
  const trabajadorId = profile?.id ?? user?.id ?? null;

  const [turno, setTurno] = useState<TurnoLocal | null>(null);
  const [stats, setStats] = useState<Stats>({ tickets: 0, piezas: 0, importe: 0 });
  const [offline, setOffline] = useState(!navigator.onLine);
  const [pending, setPending] = useState(0);
  const [isTerminating, setIsTerminating] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [showConfirm, setShowConfirm] = useState(false);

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
    const id = window.setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const load = async (): Promise<void> => {
      const local = await db.turnos.where('estado').equals('abierto').first();
      if (local && !cancelled) {
        setTurno(local);
      } else if (trabajadorId) {
        try {
          const { data } = await supabase.from('turnos').select('*').eq('trabajador_id', trabajadorId).eq('estado', 'abierto').order('hora_inicio', { ascending: false }).limit(1).maybeSingle();
          const serverTurno = data as TurnoLocal | null;
          if (serverTurno && !cancelled) setTurno(serverTurno);
        } catch {
          // offline
        }
      }
      const hoy = new Date().toISOString().split('T')[0];
      const tickets = await db.registros_produccion.where('fecha_trabajo').equals(hoy).toArray();
      const piezas = tickets.reduce((s, t) => s + Number(t.cantidad), 0);
      const importe = tickets.reduce((s, t) => s + Number(t.cantidad) * Number(t.precio_aplicado), 0);
      if (!cancelled) {
        setStats({ tickets: tickets.length, piezas, importe });
        setPending(await db.registros_produccion.where('sync_status').notEqual('synced').count());
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [trabajadorId]);

  const iniciarTurno = async (): Promise<void> => {
    if (!trabajadorId) {
      console.debug('iniciarTurno: sin trabajadorId');
      return;
    }
    const localId = generateLocalId();
    const nuevo: TurnoLocal = {
      local_id: localId,
      trabajador_id: trabajadorId,
      fecha: new Date().toISOString().split('T')[0],
      hora_inicio: new Date().toISOString(),
      estado: 'abierto',
      sync_status: 'pending',
    };
    await db.turnos.add(nuevo);
    setTurno(nuevo);
    if (navigator.onLine) {
      try {
        const { error } = await supabase.from('turnos').insert({ local_id: localId, trabajador_id: trabajadorId, fecha: nuevo.fecha, hora_inicio: nuevo.hora_inicio, estado: 'abierto' });
        if (!error) await db.turnos.update(localId, { sync_status: 'synced' });
      } catch (err) {
        console.debug('iniciar turno offline', err);
      }
    }
  };

  const terminarTurno = async (): Promise<void> => {
    if (!turno) return;
    setIsTerminating(true);
    const fin = new Date().toISOString();
    try {
      await db.turnos.update(turno.local_id, { hora_fin: fin, estado: 'cerrado', total_horas: 3.2 });
      if (navigator.onLine) {
        await supabase.from('turnos').update({ hora_fin: fin, estado: 'cerrado' }).eq('local_id', turno.local_id);
      }
    } finally {
      setTurno(null);
      setShowConfirm(false);
      setIsTerminating(false);
    }
  };

  const entrada = useMemo(() => {
    if (!turno) return '--:--';
    return new Date(turno.hora_inicio).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' });
  }, [turno]);

  const duracion = useMemo(() => {
    if (!turno) return '0 h';
    const diff = now - new Date(turno.hora_inicio).getTime();
    const h = Math.floor(diff / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    if (h <= 0) return `${m} min`;
    return `${h} h ${m} min`;
  }, [turno, now]);

  return (
    <WorkerLayout offline={offline} turnoAbierto={!!turno} pendingCount={pending}>
      <div className="max-w-160">
        <h1 className="text-[26px] md:text-[34px] font-semibold tracking-tight mb-4">Turno</h1>

        {turno ? (
          <>
            <TurnoCard
              entrada={entrada}
              ahora={new Date(now).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' })}
              duracion={duracion}
              estado="abierto"
              piezas={stats.piezas}
              tickets={stats.tickets}
              importe={stats.importe}
              offline={offline}
              pendingTickets={pending}
              onTerminar={() => setShowConfirm(true)}
              isTerminating={isTerminating}
            />

            <ConfirmDialog
              open={showConfirm}
              title="Finalizar Turno"
              description="¿Estás seguro de finalizar tu turno actual? Se guardará el cierre y se sincronizará cuando haya señal."
              confirmText="Finalizar Turno"
              cancelText="Seguir trabajando"
              onConfirm={() => { void terminarTurno(); }}
              onCancel={() => setShowConfirm(false)}
              isLoading={isTerminating}
              variant="destructive"
            />
          </>
        ) : (
          <div className="bg-white rounded-xl border border-[#D6D1C2] p-6 md:p-7 text-center">
            <p className="text-[12px] font-mono font-semibold text-[#5A6478] uppercase tracking-wide">Fuera de Turno</p>
            <p className="mt-2 text-[16px] font-bold text-[#0F172A]">Sin turno abierto</p>
            <p className="mt-1 text-[13px] text-[#5A6478]">Fuera de Turno - inicia tu jornada para empezar a registrar bultos.</p>
            <button
              type="button"
              onClick={() => { void iniciarTurno(); }}
              className="mt-6 w-full h-12 rounded-lg bg-[#1E3A5F] text-white font-semibold hover:bg-[#2B4F7E] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[#2B4F7E]/30"
            >
              Iniciar turno
            </button>
            <p className="mt-3 text-[12px] text-[#5A6478]">Se guarda en este equipo y se envía cuando haya señal.</p>
          </div>
        )}
      </div>
    </WorkerLayout>
  );
}
