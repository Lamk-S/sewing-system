import { useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Info, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { useMutacionAdmin, useOperaciones, usePrendas } from '../../../shared/hooks/useAdmin';
import { formatDinero } from '../../../shared/lib/format';
import { AdminTable, AdminTableCell, AdminTableRow } from '../../../shared/components/ui/AdminTable';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '../../../shared/components/ui/dialog';
import { PageHeader } from '../components/PageHeader';
import { StatusBadge } from '../components/StatusBadge';
import { ErrorPanel, Esqueleto, SinDatos } from '../components/EstadosVista';
import { actualizarOperacion, crearOperacion, type OperacionAdmin } from '../services/adminService';

interface Edicion { id: number; precio: string; minutos: string }

const CAMPO_TABLA = 'h-11 w-24 rounded-lg border-2 border-primary bg-white px-2 text-right font-mono text-[16px]';
const BOTON = 'h-11 rounded-lg border border-[#94A3B8] bg-white px-4 text-[15px] font-medium hover:bg-muted disabled:opacity-50';
const BOTON_PRIMARIO = 'h-11 rounded-lg bg-primary px-4 text-[15px] font-semibold text-primary-foreground hover:bg-[#2B4F7E] disabled:opacity-50';

export function OperacionesList() {
  const [params, setParams] = useSearchParams();
  const prendasQ = usePrendas();
  const prendas = prendasQ.data;
  const pedida = Number(params.get('prenda'));
  const prenda = prendas?.find((p) => p.id === pedida) ?? prendas?.[0];
  const prendaId = prenda?.id ?? null;
  const operacionesQ = useOperaciones(prendaId);

  const [edicion, setEdicion] = useState<Edicion | null>(null);
  const [errorFila, setErrorFila] = useState<string | null>(null);
  const [nueva, setNueva] = useState(false);
  const [errorNueva, setErrorNueva] = useState<string | null>(null);
  const [datosNueva, setDatosNueva] = useState({ nombre: '', precio: '', minutos: '' });

  const claves = [['admin', 'operaciones'], ['admin', 'prendas']];
  const actualizar = useMutacionAdmin((a: { id: number; cambios: { precio?: string; minutos?: string; activo?: boolean } }) => actualizarOperacion(a.id, a.cambios), claves);
  const crear = useMutacionAdmin(crearOperacion, claves);

  const elegirPrenda = (id: number) => { setParams({ prenda: String(id) }, { replace: true }); setEdicion(null); setErrorFila(null); };

  const guardarEdicion = async () => {
    if (!edicion) return;
    setErrorFila(null);
    try {
      await actualizar.mutateAsync({ id: edicion.id, cambios: { precio: edicion.precio, minutos: edicion.minutos } });
      setEdicion(null);
      toast.success('Operación actualizada. El precio nuevo aplica a los bultos que se registren desde ahora.');
    } catch (e) {
      setErrorFila(e instanceof Error ? e.message : 'No se pudo guardar.');
    }
  };

  const alternar = async (o: OperacionAdmin) => {
    setErrorFila(null);
    try {
      await actualizar.mutateAsync({ id: o.id, cambios: { activo: !o.activo } });
      toast.success(o.activo ? 'Operación desactivada: ya no se ofrece a los operarios.' : 'Operación activada.');
    } catch (e) {
      setErrorFila(e instanceof Error ? e.message : 'No se pudo cambiar el estado.');
    }
  };

  const crearOp = async (e: FormEvent) => {
    e.preventDefault();
    if (prendaId === null) return;
    setErrorNueva(null);
    try {
      await crear.mutateAsync({ prendaId, ...datosNueva });
      setNueva(false);
      setDatosNueva({ nombre: '', precio: '', minutos: '' });
      toast.success('Operación creada.');
    } catch (err) {
      setErrorNueva(err instanceof Error ? err.message : 'No se pudo crear.');
    }
  };

  const boton = (
    <button type="button" disabled={prendaId === null} onClick={() => { setErrorNueva(null); setNueva(true); }} className="inline-flex h-12 items-center gap-2 rounded-lg bg-primary px-5 text-[15px] font-semibold text-primary-foreground hover:bg-[#2B4F7E] disabled:opacity-50">
      <Plus className="size-4" aria-hidden="true" /> Nueva operación
    </button>
  );
  const cabecera = <PageHeader title="Operaciones" subtitle="Cada operación pertenece a una prenda y tiene un precio fijo por pieza." actions={boton} />;

  if (!prendas) {
    return (
      <>
        {cabecera}
        {prendasQ.isError ? <ErrorPanel titulo="No se pudieron cargar las prendas" mensaje={prendasQ.error.message} onReintentar={() => void prendasQ.refetch()} /> : <Esqueleto filas={6} />}
      </>
    );
  }

  const operaciones = operacionesQ.data ?? [];
  const activas = operaciones.filter((o) => o.activo).length;

  return (
    <>
      {cabecera}
      <div className="grid gap-8 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
        <section aria-label="Prendas">
          <div className="border-b-2 border-foreground pb-2"><h2 className="text-base font-semibold">Prenda</h2></div>
          {prendas.length === 0 ? (
            <SinDatos>Primero crea una prenda en Prendas.</SinDatos>
          ) : (
            <ul className="max-h-80 divide-y divide-border overflow-y-auto lg:max-h-none">
              {prendas.map((p) => {
                const elegida = p.id === prendaId;
                const sin = p.operacionesActivas === 0;
                return (
                  <li key={p.id}>
                    <button type="button" onClick={() => elegirPrenda(p.id)} aria-pressed={elegida} className={`flex min-h-14 w-full items-center gap-3 px-3 py-3 text-left ${elegida ? 'bg-[#E1E9F3]' : 'hover:bg-muted'}`}>
                      <span className="w-16 shrink-0 font-mono text-sm text-tabular text-muted-foreground">{p.codigo}</span>
                      <span className={`min-w-0 flex-1 text-[15px] font-medium ${p.activo ? '' : 'text-muted-foreground'}`}>{p.nombre}</span>
                      {sin ? <StatusBadge estado="sin-operaciones" texto={p.operacionesTotal > 0 ? 'Todas inactivas' : 'Sin operaciones'} className="shrink-0" /> : <span className="font-mono text-[15px] font-semibold text-tabular">{p.operacionesTotal}</span>}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section aria-label="Operaciones de la prenda">
          {prenda ? (
            <>
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 border-b-2 border-foreground pb-2">
                <h2 className="text-base font-semibold">{prenda.nombre} <span className="ml-1 font-mono text-sm font-normal text-muted-foreground">{prenda.codigo}</span></h2>
                <p className="text-sm text-muted-foreground"><span className="font-mono text-tabular">{operaciones.length}</span> {operaciones.length === 1 ? 'operación' : 'operaciones'} · <span className="font-mono text-tabular">{activas}</span> {activas === 1 ? 'activa' : 'activas'}</p>
              </div>

              {operacionesQ.isError ? (
                <div className="mt-4"><ErrorPanel titulo="No se pudieron cargar las operaciones" mensaje={operacionesQ.error.message} onReintentar={() => void operacionesQ.refetch()} /></div>
              ) : operacionesQ.isPending ? (
                <div className="mt-4"><Esqueleto filas={5} /></div>
              ) : operaciones.length === 0 ? (
                <SinDatos>Esta prenda todavía no tiene operaciones. Agrega la primera con “Nueva operación”.</SinDatos>
              ) : (
                <AdminTable
                  caption={`Operaciones de ${prenda.nombre}`}
                  columns={[
                    { key: 'o', label: 'Operación' },
                    { key: 'p', label: 'Precio por pieza', align: 'right' },
                    { key: 'm', label: 'Minutos', align: 'right' },
                    { key: 'pm', label: '$ por minuto', align: 'right' },
                    { key: 'e', label: 'Estado' },
                    { key: 'a', label: 'Acciones', align: 'right' },
                  ]}
                >
                  {operaciones.map((o) => {
                    const editando = edicion?.id === o.id;
                    const precioMin = o.minutos > 0 ? o.precio / o.minutos : null;
                    return (
                      <AdminTableRow key={o.id} className={editando ? 'bg-[#EEF1F6]' : ''}>
                        <AdminTableCell titulo className={`font-semibold ${o.activo ? '' : 'font-medium text-muted-foreground'}`}>{o.nombre}</AdminTableCell>
                        <AdminTableCell label="Precio por pieza" mono align="right" className={o.activo ? 'font-semibold' : 'text-muted-foreground'}>
                          {editando ? <input aria-label={`Precio por pieza de ${o.nombre}`} inputMode="decimal" value={edicion.precio} onChange={(e) => setEdicion({ ...edicion, precio: e.target.value })} className={CAMPO_TABLA} /> : formatDinero(o.precio)}
                        </AdminTableCell>
                        <AdminTableCell label="Minutos" mono align="right" className={o.activo ? '' : 'text-muted-foreground'}>
                          {editando ? <input aria-label={`Minutos de ${o.nombre}`} inputMode="decimal" value={edicion.minutos} onChange={(e) => setEdicion({ ...edicion, minutos: e.target.value })} className={`${CAMPO_TABLA} w-20`} /> : o.minutos.toFixed(1)}
                        </AdminTableCell>
                        <AdminTableCell label="$ por minuto" mono align="right" className="text-muted-foreground">{precioMin === null ? '—' : formatDinero(precioMin)}</AdminTableCell>
                        <AdminTableCell label="Estado"><StatusBadge estado={o.activo ? 'activa' : 'inactiva'} /></AdminTableCell>
                        <AdminTableCell label="Acciones" align="right">
                          <span className="inline-flex flex-wrap justify-end gap-2">
                            {editando ? (
                              <>
                                <button type="button" onClick={() => void guardarEdicion()} disabled={actualizar.isPending} className={BOTON_PRIMARIO}>{actualizar.isPending ? 'Guardando…' : 'Guardar'}</button>
                                <button type="button" onClick={() => { setEdicion(null); setErrorFila(null); }} className={BOTON}>Cancelar</button>
                              </>
                            ) : (
                              <>
                                <button type="button" onClick={() => { setErrorFila(null); setEdicion({ id: o.id, precio: String(o.precio), minutos: String(o.minutos) }); }} aria-label={`Editar ${o.nombre}`} className={BOTON}>Editar</button>
                                <button type="button" onClick={() => void alternar(o)} disabled={actualizar.isPending} aria-label={`${o.activo ? 'Desactivar' : 'Activar'} ${o.nombre}`} className={BOTON}>{o.activo ? 'Desactivar' : 'Activar'}</button>
                              </>
                            )}
                          </span>
                        </AdminTableCell>
                      </AdminTableRow>
                    );
                  })}
                </AdminTable>
              )}

              {errorFila ? <p role="alert" className="mt-3 rounded-md border border-[#F5B5B5] bg-[#FEF2F2] px-3 py-2 text-sm font-medium text-destructive">{errorFila}</p> : null}

              <p className="mt-4 flex items-start gap-3 rounded-lg bg-[#E1E9F3] px-4 py-3 text-[15px]">
                <Info className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
                Al guardar un precio nuevo, se aplica a los bultos que se registren desde ese momento. Una operación inactiva deja de ofrecerse a los operarios; sus registros anteriores se conservan.
              </p>
            </>
          ) : (
            <SinDatos>Elige una prenda para ver sus operaciones.</SinDatos>
          )}
        </section>
      </div>

      <Dialog open={nueva} onOpenChange={setNueva}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nueva operación</DialogTitle>
            <DialogDescription>{prenda ? `Para ${prenda.nombre} (${prenda.codigo}).` : ''} El precio debe ser mayor que 0.</DialogDescription>
          </DialogHeader>
          <form onSubmit={(e) => void crearOp(e)} noValidate className="space-y-4">
            <label className="block text-[15px] font-semibold">Nombre
              <input value={datosNueva.nombre} maxLength={80} autoComplete="off" onChange={(e) => setDatosNueva({ ...datosNueva, nombre: e.target.value })} className="mt-1 h-12 w-full rounded-lg border border-[#94A3B8] px-3 text-[16px] font-normal" />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-[15px] font-semibold">Precio por pieza
                <input inputMode="decimal" value={datosNueva.precio} placeholder="0.10" onChange={(e) => setDatosNueva({ ...datosNueva, precio: e.target.value })} className="mt-1 h-12 w-full rounded-lg border border-[#94A3B8] px-3 font-mono text-[16px] font-normal" />
              </label>
              <label className="block text-[15px] font-semibold">Minutos
                <input inputMode="decimal" value={datosNueva.minutos} placeholder="1.5" onChange={(e) => setDatosNueva({ ...datosNueva, minutos: e.target.value })} className="mt-1 h-12 w-full rounded-lg border border-[#94A3B8] px-3 font-mono text-[16px] font-normal" />
              </label>
            </div>
            {errorNueva ? <p role="alert" className="rounded-md border border-[#F5B5B5] bg-[#FEF2F2] px-3 py-2 text-sm text-destructive">{errorNueva}</p> : null}
            <div className="flex justify-end gap-3">
              <button type="button" onClick={() => setNueva(false)} className={BOTON}>Cancelar</button>
              <button type="submit" disabled={crear.isPending} className={BOTON_PRIMARIO}>{crear.isPending ? 'Creando…' : 'Crear operación'}</button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
export default OperacionesList;