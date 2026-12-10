import { useEffect, useState } from 'react';
import { WorkerLayout } from '../../shared/components/layout/WorkerLayout';
import { HistorialTicketList, type TicketHistorial, type FiltroHistorial } from './components/HistorialTicket';
import { db, type RegistroLocal } from '../../shared/lib/db';
import type { SyncState } from '../../shared/components/ui/SyncBadge';

export default function ProduccionHistory() {
  const [tickets, setTickets] = useState<RegistroLocal[]>([]);
  const [filter, setFilter] = useState<FiltroHistorial>('todo');
  const [offline, setOffline] = useState(!navigator.onLine);
  const [pending, setPending] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const load = async (): Promise<void> => {
      const all = await db.registros_produccion.orderBy('created_at').reverse().toArray();
      if (!cancelled) {
        setTickets(all);
        setPending(all.filter((t) => t.sync_status !== 'synced').length);
      }
    };
    void load();
    const onOnline = (): void => setOffline(false);
    const onOffline = (): void => setOffline(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      cancelled = true;
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const mapped: TicketHistorial[] = tickets
    .filter((t) => filter === 'todo' || (filter === 'por_enviar' && t.sync_status !== 'synced'))
    .map((t) => ({
      id: t.local_id,
      operacion: t.operacion_nombre ?? 'Operación',
      prenda: t.prenda_nombre,
      color: t.color_nombre ?? 'Color',
      colorHex: t.color_hex ?? undefined,
      talla: t.talla,
      lote: t.lote,
      cantidad: Number(t.cantidad),
      precio: Number(t.precio_aplicado),
      importe: Number(t.cantidad) * Number(t.precio_aplicado),
      estado: (t.sync_status === 'synced' ? 'server' : t.sync_status === 'pending' ? 'local' : t.sync_status === 'sending' ? 'sending' : 'error') as SyncState,
      hora: new Date(t.created_at).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' }),
      fechaLabel: new Date(t.created_at).toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric' }) === new Date().toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric' }) ? 'Hoy' : 'Ayer',
    }));

  const handleRetry = (id: string | number): void => {
    void db.registros_produccion.update(String(id), { sync_status: 'pending' });
  };

  const handleFilterChange = (f: FiltroHistorial): void => {
    setFilter(f);
  };

  return (
    <WorkerLayout offline={offline} pendingCount={pending}>
      <div className="max-w-160">
        <HistorialTicketList tickets={mapped} filter={filter} onFilterChange={handleFilterChange} counts={{ por_enviar: pending, total: tickets.length }} onRetry={handleRetry} />
      </div>
    </WorkerLayout>
  );
}
