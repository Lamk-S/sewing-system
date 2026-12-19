import { useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { db, type CatalogItem } from '../lib/db';
import { enviarRegistro } from '../lib/registrosSync';
import { enviarTurno } from '../lib/turnosSync';

export interface CatalogosServidor {
  prendas?: CatalogItem[];
  operaciones?: CatalogItem[];
  colores?: CatalogItem[];
}

export async function reemplazarCatalogosLocales(c: CatalogosServidor): Promise<void> {
  await db.transaction('rw', db.prendas, db.operaciones, db.colores, async () => {
    if (c.prendas) { await db.prendas.clear(); await db.prendas.bulkPut(c.prendas); }
    if (c.operaciones) { await db.operaciones.clear(); await db.operaciones.bulkPut(c.operaciones); }
    if (c.colores) { await db.colores.clear(); await db.colores.bulkPut(c.colores); }
  });
}

export function listaValida(r: unknown): CatalogItem[] | undefined {
  if (typeof r !== 'object' || r === null) return undefined;
  const { data, error } = r as { data?: unknown; error?: unknown };
  return !error && Array.isArray(data) ? (data as CatalogItem[]) : undefined;
}

export function useSyncCatalogs(): void {
  useEffect(() => {
    const sync = async (): Promise<void> => {
      if (!navigator.onLine) return;
      try {
        const [prendas, operaciones, colores] = await Promise.all([
          supabase.from('prendas').select('*').eq('activo', true),
          supabase.from('operaciones').select('*').eq('activo', true),
          supabase.from('colores').select('*').eq('activo', true),
        ]);
        await reemplazarCatalogosLocales({ prendas: listaValida(prendas), operaciones: listaValida(operaciones), colores: listaValida(colores) });

        const turnosPendientes = await db.turnos.where('sync_status').equals('pending').toArray();
        for (const turno of turnosPendientes) await enviarTurno(turno);

        const pendientes = await db.registros_produccion.where('sync_status').equals('pending').toArray();
        for (const reg of pendientes) await enviarRegistro(reg);
      } catch (err) {
        console.debug('sync catalogs failed', err);
      }
    };

    void sync();
    const id = window.setInterval(() => { void sync(); }, 30000);
    const onOnline = (): void => { void sync(); };
    window.addEventListener('online', onOnline);
    return () => {
      clearInterval(id);
      window.removeEventListener('online', onOnline);
    };
  }, []);
}