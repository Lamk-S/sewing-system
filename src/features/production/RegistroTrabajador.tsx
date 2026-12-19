import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { WorkerLayout } from '../../shared/components/layout/WorkerLayout';
import { RegistroBultoForm, type Catalog, type DatosBulto } from './components/RegistroBultoForm';
import { CabeceraPantalla } from './components/CabeceraPantalla';
import { AvisoSinTurno, TurnoEnCurso } from './components/TurnoBanner';
import { ListaPorEnviar, ResumenHoy, UltimoTicket } from './components/PanelLateralRegistro';
import { useAuth } from '../../shared/auth/useAuth';
import { useEstadoRed } from '../../shared/hooks/useEstadoRed';
import { useTurno } from './hooks/useTurno';
import { useRegistrosLocales } from './hooks/useRegistrosLocales';
import { supabase } from '../../shared/lib/supabase';
import { db, type RegistroLocal, type CatalogItem } from '../../shared/lib/db';
import { formatDuracionMin, formatHora, hoyLima, minutosDesde, toNumber } from '../../shared/lib/format';
import { enviarRegistro, estaEnVuelo } from '../../shared/lib/registrosSync';
import { listaValida, reemplazarCatalogosLocales } from '../../shared/hooks/useSyncCatalogs';
import { aTicketVista } from './utils/tickets';

function generateLocalId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 11)}`;
}
async function safe<T>(fn: () => Promise<T>, fallback: T, cancelledRef: { current: boolean }): Promise<T> {
  try { if (cancelledRef.current) return fallback; return await fn(); } catch { return fallback; }
}

export function RegistroTrabajador() {
  const { user, profile } = useAuth();
  const trabajadorId = profile?.id ?? user?.id ?? null;
  const enLinea = useEstadoRed();
  const { turno, cargando: cargandoTurno, ahora, iniciar } = useTurno(trabajadorId);
  const { registros, recargar } = useRegistrosLocales(trabajadorId);
  const [catalog, setCatalog] = useState<Catalog>({ prendas: [], operaciones: [], colores: [] });
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const cancelledRef = { current: false };
    const load = async (): Promise<void> => {
      let prendasServer: CatalogItem[] | undefined; let operacionesServer: CatalogItem[] | undefined; let coloresServer: CatalogItem[] | undefined;
      try {
        const results = await Promise.allSettled([
          supabase.from('prendas').select('*').eq('activo', true),
          supabase.from('operaciones').select('*').eq('activo', true),
          supabase.from('colores').select('*').eq('activo', true),
        ]);
        if (results[0].status === 'fulfilled') prendasServer = listaValida(results[0].value);
        if (results[1].status === 'fulfilled') operacionesServer = listaValida(results[1].value);
        if (results[2].status === 'fulfilled') coloresServer = listaValida(results[2].value);
      } catch (err) { console.debug(err); }
      if (!cancelledRef.current) await safe(() => reemplazarCatalogosLocales({ prendas: prendasServer, operaciones: operacionesServer, colores: coloresServer }), undefined, cancelledRef);
      const prendasLocal = await safe(() => db.prendas.toArray(), [] as CatalogItem[], cancelledRef);
      const operacionesLocal = await safe(() => db.operaciones.toArray(), [] as CatalogItem[], cancelledRef);
      const coloresLocal = await safe(() => db.colores.toArray(), [] as CatalogItem[], cancelledRef);
      if (!cancelledRef.current) setCatalog({ prendas: prendasServer ?? prendasLocal, operaciones: operacionesServer ?? operacionesLocal, colores: coloresServer ?? coloresLocal });
    };
    void load();
    return () => { cancelledRef.current = true; };
  }, [trabajadorId]);

  const handleSubmit = async (data: DatosBulto): Promise<void> => {
    if (!Number.isFinite(data.cantidad) || data.cantidad <= 0) { toast.error('Ingresa una cantidad válida mayor a 0'); return; }
    if (!data.prendaId) { toast.error('Selecciona una prenda válida'); return; }
    if (!data.operacionId) { toast.error('Selecciona una operación válida'); return; }
    if (!data.colorId) { toast.error('Selecciona un color válido'); return; }
    if (!trabajadorId) { toast.error('Sesión no válida, inicia sesión nuevamente'); return; }
    setIsSubmitting(true);
    const operacion = catalog.operaciones.find((o) => o.id === data.operacionId);
    const prenda = catalog.prendas.find((p) => p.id === data.prendaId);
    const color = catalog.colores.find((c) => c.id === data.colorId);
    const nuevo: RegistroLocal = {
      local_id: generateLocalId(), trabajador_id: trabajadorId, operacion_id: data.operacionId, color_id: data.colorId,
      cantidad: data.cantidad, talla: data.talla, lote: data.lote, precio_aplicado: operacion?.precio_fijo ?? 0,
      fecha_trabajo: hoyLima(), created_at: new Date().toISOString(), sync_status: 'pending',
      prenda_nombre: prenda?.nombre, operacion_nombre: operacion?.nombre, color_nombre: color?.nombre, color_hex: color?.codigo_hex ?? null,
    };
    try {
      await db.registros_produccion.add(nuevo);
      await recargar();
      toast.success('Bulto guardado localmente, se sincronizará cuando haya señal');
      if (navigator.onLine) void enviarRegistro(nuevo).then(() => recargar());
    } catch { toast.error('Error al guardar el bulto'); }
    finally { setIsSubmitting(false); }
  };

  const tickets = useMemo(() => registros.map((r) => aTicketVista(r, estaEnVuelo)), [registros]);
  const porEnviar = useMemo(() => tickets.filter((t) => t.estado !== 'server'), [tickets]);
  const hoy = useMemo(() => {
    const dia = hoyLima(new Date(ahora));
    const delDia = tickets.filter((t) => t.fecha === dia);
    return { tickets: delDia.length, piezas: delDia.reduce((s, t) => s + t.cantidad, 0), importe: delDia.reduce((s, t) => s + toNumber(t.importe), 0) };
  }, [tickets, ahora]);

  const banner = cargandoTurno ? null : turno
    ? <TurnoEnCurso desde={formatHora(turno.hora_inicio)} duracion={formatDuracionMin(minutosDesde(turno.hora_inicio, ahora))} />
    : <AvisoSinTurno onIniciar={() => { void iniciar(); }} />;

  return (
    <WorkerLayout>
      <CabeceraPantalla titulo="Registrar bulto" enLinea={enLinea} />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] md:grid-rows-[auto_1fr] md:items-start md:gap-x-6 lg:grid-cols-[minmax(0,34rem)_minmax(0,1fr)] lg:gap-x-10">
        {banner ? <div className="md:col-start-2 md:row-start-1">{banner}</div> : null}
        <div className="md:col-start-1 md:row-span-2 md:row-start-1">
          <RegistroBultoForm catalog={catalog} turnoAbierto={Boolean(turno)} onSubmit={handleSubmit} isSubmitting={isSubmitting} />
        </div>
        <div className="space-y-7 md:col-start-2 md:row-start-2">
          <UltimoTicket ultimo={tickets[0] ?? null} porEnviar={porEnviar.length} />
          <ListaPorEnviar tickets={porEnviar} total={porEnviar.length} />
          <ResumenHoy className="hidden md:block" importe={hoy.importe} piezas={hoy.piezas} tickets={hoy.tickets} />
        </div>
      </div>
    </WorkerLayout>
  );
}
export default RegistroTrabajador;