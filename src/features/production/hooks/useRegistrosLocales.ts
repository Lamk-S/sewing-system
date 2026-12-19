import { useCallback, useEffect, useState } from 'react';
import { db, type RegistroLocal } from '../../../shared/lib/db';
import { EVENTO_SYNC } from '../../../shared/lib/registrosSync';

/**
 * Tickets del operario guardados en este equipo, el más reciente primero. Se vuelve a leer
 * cuando cambia el estado de envío de un ticket (enviando, enviado, con error).
 */
export function useRegistrosLocales(trabajadorId: string | null): { registros: RegistroLocal[]; cargando: boolean; recargar: () => Promise<void> } {
  const [registros, setRegistros] = useState<RegistroLocal[]>([]);
  const [cargando, setCargando] = useState(true);

  const leer = useCallback(async (): Promise<RegistroLocal[]> => {
    const todos = await db.registros_produccion.orderBy('created_at').reverse().toArray();
    return trabajadorId ? todos.filter((r) => !r.trabajador_id || r.trabajador_id === trabajadorId) : todos;
  }, [trabajadorId]);

  const recargar = useCallback(async (): Promise<void> => {
    try { setRegistros(await leer()); } catch (err) { console.debug(err); } finally { setCargando(false); }
  }, [leer]);

  useEffect(() => {
    let cancelado = false;
    const cargar = async (): Promise<void> => {
      try {
        const lista = await leer();
        if (!cancelado) setRegistros(lista);
      } catch (err) { console.debug(err); }
      if (!cancelado) setCargando(false);
    };
    void cargar();
    const alCambiar = (): void => { void cargar(); };
    window.addEventListener(EVENTO_SYNC, alCambiar);
    return () => { cancelado = true; window.removeEventListener(EVENTO_SYNC, alCambiar); };
  }, [leer]);

  return { registros, cargando, recargar };
}