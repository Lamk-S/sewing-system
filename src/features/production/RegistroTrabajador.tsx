import { useEffect, useState } from 'react';
import { WorkerLayout } from '../../shared/components/layout/WorkerLayout';
import { RegistroBultoForm, type Catalog } from './components/RegistroBultoForm';
import { useAuth } from '../../shared/auth/AuthProvider';
import { supabase } from '../../shared/lib/supabase';
import { db, type RegistroLocal, type CatalogItem } from '../../shared/lib/db';
import { toast } from 'sonner';

interface PrendaRow { id: number; nombre: string; codigo: string; activo: boolean | null; }
interface OperacionRow { id: number; prenda_id: number | null; nombre: string; precio_fijo: number | null; activo: boolean | null; }
interface ColorRow { id: number; nombre: string; codigo_hex?: string | null; activo: boolean | null; }

function generateLocalId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 11)}`;
}

async function safe<T>(fn: () => Promise<T>, fallback: T, cancelledRef: { current: boolean }): Promise<T> {
  try {
    if (cancelledRef.current) return fallback;
    return await fn();
  } catch (err: unknown) {
    if (!cancelledRef.current) {
      console.debug('safe db op failed', err);
    }
    return fallback;
  }
}

export default function RegistroTrabajador() {
  const { user, profile } = useAuth();
  const trabajadorId = profile?.id ?? user?.id ?? null;

  const [catalog, setCatalog] = useState<Catalog>({ prendas: [], operaciones: [], colores: [] });
  const [turnoAbierto, setTurnoAbierto] = useState(false);
  const [turnoDesde, setTurnoDesde] = useState<string | null>(null);
  const [offline, setOffline] = useState(!navigator.onLine);
  const [pendingCount, setPendingCount] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [ultimoTicket, setUltimoTicket] = useState<RegistroLocal | null>(null);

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
    const cancelledRef = { current: false };
    const load = async (): Promise<void> => {
      let prendasServer: PrendaRow[] = [];
      let operacionesServer: OperacionRow[] = [];
      let coloresServer: ColorRow[] = [];

      try {
        const results = await Promise.allSettled([
          supabase.from('prendas').select('*').eq('activo', true),
          supabase.from('operaciones').select('*').eq('activo', true),
          supabase.from('colores').select('*').eq('activo', true),
        ]);
        if (results[0].status === 'fulfilled') {
          prendasServer = (results[0].value.data as PrendaRow[] | null) ?? [];
        }
        if (results[1].status === 'fulfilled') {
          operacionesServer = (results[1].value.data as OperacionRow[] | null) ?? [];
        }
        if (results[2].status === 'fulfilled') {
          coloresServer = (results[2].value.data as ColorRow[] | null) ?? [];
        }
      } catch (err: unknown) {
        console.debug('supabase catalog fetch failed', err);
      }

      const prendasLocal = await safe(() => db.prendas.toArray(), [] as CatalogItem[], cancelledRef);
      const operacionesLocal = await safe(() => db.operaciones.toArray(), [] as CatalogItem[], cancelledRef);
      const coloresLocal = await safe(() => db.colores.toArray(), [] as CatalogItem[], cancelledRef);

      if (!cancelledRef.current) {
        setCatalog({
          prendas: prendasServer.length ? (prendasServer as CatalogItem[]) : prendasLocal,
          operaciones: operacionesServer.length ? (operacionesServer as CatalogItem[]) : operacionesLocal,
          colores: coloresServer.length ? (coloresServer as CatalogItem[]) : coloresLocal,
        });
      }

      await safe(() => db.prendas.bulkPut(prendasServer as CatalogItem[]), undefined, cancelledRef);
      await safe(() => db.operaciones.bulkPut(operacionesServer as CatalogItem[]), undefined, cancelledRef);
      await safe(() => db.colores.bulkPut(coloresServer as CatalogItem[]), undefined, cancelledRef);

      const turnoLocal = await safe(() => db.turnos.where('estado').equals('abierto').first(), undefined, cancelledRef);
      if (turnoLocal) {
        if (!cancelledRef.current) {
          setTurnoAbierto(true);
          setTurnoDesde(turnoLocal.hora_inicio);
        }
      } else if (trabajadorId) {
        try {
          const { data } = await supabase.from('turnos').select('*').eq('trabajador_id', trabajadorId).eq('estado', 'abierto').order('hora_inicio', { ascending: false }).limit(1).maybeSingle();
          const turnoServer = data as { hora_inicio: string } | null;
          if (turnoServer && !cancelledRef.current) {
            setTurnoAbierto(true);
            setTurnoDesde(turnoServer.hora_inicio);
          }
        } catch (err: unknown) {
          console.debug('turno server fetch failed - offline mode, using local only', err);
        }
      }

      const pend = await safe(() => db.registros_produccion.where('sync_status').notEqual('synced').count(), 0, cancelledRef);
      if (!cancelledRef.current) setPendingCount(pend);

      const ultimo = await safe(() => db.registros_produccion.orderBy('created_at').reverse().first(), null, cancelledRef);
      if (!cancelledRef.current && ultimo) setUltimoTicket(ultimo as RegistroLocal);
    };

    void load();
    return () => { cancelledRef.current = true; };
  }, [trabajadorId]);

  const handleSubmit = async (data: { prendaId: number; operacionId: number; colorId: number; talla: string; lote: string; cantidad: number }): Promise<void> => {
    if (!Number.isFinite(data.cantidad) || data.cantidad <= 0) {
      toast.error('Ingresa una cantidad válida mayor a 0');
      return;
    }
    if (!data.prendaId) {
      toast.error('Selecciona una prenda válida');
      return;
    }
    if (!data.operacionId) {
      toast.error('Selecciona una operación válida');
      return;
    }
    if (!data.colorId) {
      toast.error('Selecciona un color válido');
      return;
    }
    if (!trabajadorId) {
      toast.error('Sesión no válida, inicia sesión nuevamente');
      return;
    }

    setIsSubmitting(true);
    const localId = generateLocalId();
    const operacion = catalog.operaciones.find((o) => o.id === data.operacionId);
    const prenda = catalog.prendas.find((p) => p.id === data.prendaId);
    const color = catalog.colores.find((c) => c.id === data.colorId);

    const nuevo: RegistroLocal = {
      local_id: localId,
      trabajador_id: trabajadorId,
      operacion_id: data.operacionId,
      color_id: data.colorId,
      cantidad: data.cantidad,
      talla: data.talla,
      lote: data.lote,
      precio_aplicado: operacion?.precio_fijo ?? 0,
      fecha_trabajo: new Date().toISOString().split('T')[0],
      created_at: new Date().toISOString(),
      sync_status: 'pending',
      prenda_nombre: prenda?.nombre,
      operacion_nombre: operacion?.nombre,
      color_nombre: color?.nombre,
      color_hex: color?.codigo_hex ?? null,
    };

    try {
      await db.registros_produccion.add(nuevo);
      setPendingCount((c) => c + 1);
      setUltimoTicket(nuevo);
      toast.success('Bulto guardado localmente, se sincronizará cuando haya señal');

      if (navigator.onLine) {
        try {
          void supabase.from('registros_produccion').insert({
            local_id: localId,
            trabajador_id: trabajadorId,
            operacion_id: data.operacionId,
            color_id: data.colorId,
            cantidad: data.cantidad,
            talla: data.talla,
            lote: data.lote,
            fecha_trabajo: nuevo.fecha_trabajo,
          }).then(() => {});
        } catch (err: unknown) {
          console.debug('supabase insert fire-and-forget failed', err);
        }
      }
    } catch (err: unknown) {
      console.debug('Error guardando bulto local', err);
      toast.error('Error al guardar el bulto');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <WorkerLayout offline={offline} turnoAbierto={turnoAbierto} pendingCount={pendingCount}>
      <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_0.8fr] gap-6 items-start">
        <div>
          <div className="flex items-center gap-3 mb-4">
            <h1 className="text-[26px] md:text-[34px] font-semibold tracking-tight leading-none">Registrar bulto</h1>
            {offline && <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-dashed border-[#D6D1C2] text-[12px] font-medium">Sin conexión</span>}
          </div>

          {!turnoAbierto && (
            <div className="mb-4 rounded-lg bg-[#FEF2F2] border border-[#FECACA] px-3 py-2">
              <p className="text-[13px] font-semibold text-[#7F1D1D]">Turno no iniciado</p>
              <p className="text-[12px] text-[#991B1B] mt-0.5">Debes iniciar turno antes de registrar.</p>
            </div>
          )}

          {turnoAbierto && turnoDesde && (
            <div className="mb-4 flex items-center gap-3 text-[13px] text-[#475569]">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#0F2238] text-white font-mono text-[12px]">
                <span className="w-2 h-2 rounded-full bg-[#E3B23C] animate-pulse" />
                Turno abierto · desde {new Date(turnoDesde).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' })}
              </span>
              <a href="/produccion/turno" className="underline font-medium text-[#1E3A5F]">Terminar turno</a>
            </div>
          )}

          <RegistroBultoForm catalog={catalog} turnoAbierto={turnoAbierto} offline={offline} onSubmit={handleSubmit} isSubmitting={isSubmitting} pendingCount={pendingCount} />
        </div>

        <div className="space-y-4">
          <div className="rounded-xl border border-[#D6D1C2] bg-white p-4">
            <h3 className="text-[14px] font-bold mb-2">Último ticket {pendingCount > 0 ? `· ${pendingCount} por enviar` : '· todo enviado'}</h3>
            {ultimoTicket ? (
              <div className="text-[13px] leading-snug">
                <p className="font-semibold">{ultimoTicket.operacion_nombre} · {ultimoTicket.prenda_nombre}</p>
                <p className="text-[#5A6478]">{ultimoTicket.color_nombre} · {ultimoTicket.talla} · {ultimoTicket.lote} · {ultimoTicket.cantidad} pzs</p>
                <p className="mt-2 font-mono text-[12px]">≈ ${(Number(ultimoTicket.cantidad) * Number(ultimoTicket.precio_aplicado)).toFixed(2)}</p>
              </div>
            ) : (
              <p className="text-[13px] text-[#5A6478]">Aún no registras bultos hoy.</p>
            )}
          </div>
        </div>
      </div>
    </WorkerLayout>
  );
}
