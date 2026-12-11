import { useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { db, type CatalogItem } from '../lib/db';

export function useSyncCatalogs(): void {
  useEffect(() => {
    const sync = async (): Promise<void> => {
      if (!navigator.onLine) return;
      try {
        const [{ data: prendasData }, { data: operacionesData }, { data: coloresData }] = await Promise.all([
          supabase.from('prendas').select('*').eq('activo', true),
          supabase.from('operaciones').select('*').eq('activo', true),
          supabase.from('colores').select('*').eq('activo', true),
        ]);

        const prendas = (prendasData as CatalogItem[] | null) ?? [];
        const operaciones = (operacionesData as CatalogItem[] | null) ?? [];
        const colores = (coloresData as CatalogItem[] | null) ?? [];

        if (prendas.length > 0) await db.prendas.bulkPut(prendas);
        if (operaciones.length > 0) await db.operaciones.bulkPut(operaciones);
        if (colores.length > 0) await db.colores.bulkPut(colores);

        const pendientes = await db.registros_produccion.where('sync_status').equals('pending').toArray();
        for (const reg of pendientes) {
          const tid = reg.trabajador_id;
          if (!tid) {
            console.warn('Registro sin trabajador_id, omitido', reg.local_id);
            continue;
          }
          await db.registros_produccion.update(reg.local_id, { sync_status: 'sending' });
          try {
            const { error } = await supabase.from('registros_produccion').insert({
              local_id: reg.local_id,
              trabajador_id: tid,
              operacion_id: reg.operacion_id,
              color_id: reg.color_id,
              cantidad: reg.cantidad,
              talla: reg.talla,
              lote: reg.lote,
              fecha_trabajo: reg.fecha_trabajo,
            });
            if (!error) {
              await db.registros_produccion.update(reg.local_id, { sync_status: 'synced' });
            } else {
              await db.registros_produccion.update(reg.local_id, { sync_status: 'error' });
            }
          } catch (err) {
            console.debug('sync registro failed', err);
            await db.registros_produccion.update(reg.local_id, { sync_status: 'error' });
          }
        }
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
