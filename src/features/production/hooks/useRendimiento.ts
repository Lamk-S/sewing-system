import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { db } from '../../../shared/lib/db';
import { hoyLima, sumarDias } from '../../../shared/lib/format';
import { EVENTO_SYNC } from '../../../shared/lib/registrosSync';
import { obtenerRegistrosServidor, obtenerTurnosServidor } from '../services/operarioService';
import { calcularRendimiento, unirPorLocalId, type Rendimiento, type RegistroRend, type TurnoRend } from '../utils/rendimiento';

/**
 * Rendimiento de los últimos 7 días: junta lo guardado en este equipo con lo que ya está en el servidor
 * (por ejemplo, días trabajados desde otro equipo). Sin conexión usa solo lo del equipo.
 */
export function useRendimiento(trabajadorId: string | null): { datos: Rendimiento | undefined; cargando: boolean; error: boolean } {
  const cliente = useQueryClient();

  useEffect(() => {
    const alCambiar = (): void => { void cliente.invalidateQueries({ queryKey: ['operario', 'rendimiento'] }); };
    window.addEventListener(EVENTO_SYNC, alCambiar);
    return () => window.removeEventListener(EVENTO_SYNC, alCambiar);
  }, [cliente]);

  const consulta = useQuery({
    queryKey: ['operario', 'rendimiento', trabajadorId],
    networkMode: 'always',
    refetchInterval: 60_000,
    queryFn: async (): Promise<Rendimiento> => {
      const hoy = hoyLima();
      const desde = sumarDias(hoy, -6);
      const registrosEquipo = (await db.registros_produccion.where('fecha_trabajo').aboveOrEqual(desde).toArray()).filter((r) => !trabajadorId || !r.trabajador_id || r.trabajador_id === trabajadorId);
      const turnosEquipo = (await db.turnos.where('fecha').aboveOrEqual(desde).toArray()).filter((t) => !trabajadorId || !t.trabajador_id || t.trabajador_id === trabajadorId);
      const [registrosServidor, turnosServidor] = trabajadorId
        ? await Promise.all([obtenerRegistrosServidor(trabajadorId, desde), obtenerTurnosServidor(trabajadorId, desde)])
        : [[] as RegistroRend[], [] as TurnoRend[]];
      return calcularRendimiento({
        registros: unirPorLocalId<RegistroRend>(registrosEquipo, registrosServidor),
        turnos: unirPorLocalId<TurnoRend>(turnosEquipo, turnosServidor),
        hoy,
        ahora: Date.now(),
      });
    },
  });

  return { datos: consulta.data, cargando: consulta.isPending, error: consulta.isError };
}