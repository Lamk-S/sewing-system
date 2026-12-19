import { useCallback, useEffect, useState } from 'react';
import { db, type TurnoLocal } from '../../../shared/lib/db';
import { hoyLima } from '../../../shared/lib/format';
import { enviarTurno } from '../../../shared/lib/turnosSync';
import { useReloj } from '../../../shared/hooks/useReloj';
import { obtenerTurnoAbiertoServidor } from '../services/operarioService';
import { calcularDuracionTurno } from '../utils/time';

function nuevoId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 11)}`;
}

export interface UsoTurno {
  turno: TurnoLocal | null;
  cargando: boolean;
  ahora: number;
  terminando: boolean;
  iniciar: () => Promise<void>;
  terminar: () => Promise<void>;
}

/** Turno abierto del operario: lo guardado en el equipo manda; si no hay, se consulta el servidor. */
export function useTurno(trabajadorId: string | null): UsoTurno {
  const [turno, setTurno] = useState<TurnoLocal | null>(null);
  const [cargando, setCargando] = useState(true);
  const [terminando, setTerminando] = useState(false);
  const ahora = useReloj();

  useEffect(() => {
    let cancelado = false;
    const cargar = async (): Promise<void> => {
      const local = await db.turnos.where('estado').equals('abierto').filter((t) => !trabajadorId || t.trabajador_id === trabajadorId).first();
      if (cancelado) return;
      if (local) { setTurno(local); setCargando(false); return; }
      const servidor = trabajadorId ? await obtenerTurnoAbiertoServidor(trabajadorId) : null;
      if (cancelado) return;
      if (servidor) { await db.turnos.put(servidor); if (!cancelado) setTurno(servidor); }
      setCargando(false);
    };
    void cargar().catch((err) => { console.debug(err); if (!cancelado) setCargando(false); });
    return () => { cancelado = true; };
  }, [trabajadorId]);

  const iniciar = useCallback(async (): Promise<void> => {
    if (!trabajadorId || turno) return;
    const nuevo: TurnoLocal = { local_id: nuevoId(), trabajador_id: trabajadorId, fecha: hoyLima(), hora_inicio: new Date().toISOString(), estado: 'abierto', sync_status: 'pending' };
    await db.turnos.add(nuevo);
    setTurno(nuevo);
    if (navigator.onLine) void enviarTurno(nuevo);
  }, [trabajadorId, turno]);

  const terminar = useCallback(async (): Promise<void> => {
    if (!turno) return;
    setTerminando(true);
    const fin = new Date().toISOString();
    try {
      const cerrado: TurnoLocal = { ...turno, hora_fin: fin, estado: 'cerrado', total_horas: calcularDuracionTurno(turno.hora_inicio, fin), sync_status: 'pending' };
      await db.turnos.put(cerrado);
      setTurno(null);
      if (navigator.onLine) void enviarTurno(cerrado);
    } finally {
      setTerminando(false);
    }
  }, [turno]);

  return { turno, cargando, ahora, terminando, iniciar, terminar };
}