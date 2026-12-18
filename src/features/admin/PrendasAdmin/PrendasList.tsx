import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, TriangleAlert } from 'lucide-react';
import { toast } from 'sonner';
import { useMutacionAdmin, usePrendas } from '../../../shared/hooks/useAdmin';
import { Switch } from '../../../shared/components/ui/Switch';
import { PageHeader, SectionTitle } from '../components/PageHeader';
import { PanelFormulario } from '../components/PanelFormulario';
import { StatusBadge } from '../components/StatusBadge';
import { ErrorPanel, Esqueleto, SinDatos } from '../components/EstadosVista';
import { actualizarPrenda, crearPrenda, type PrendaAdmin } from '../services/adminService';
import { PrendaForm } from './PrendaForm';

type Panel = { modo: 'crear' } | { modo: 'editar'; id: number };

export function PrendasList() {
  const consulta = usePrendas();
  const [panel, setPanel] = useState<Panel>({ modo: 'crear' });
  const [abiertoEnMovil, setAbiertoEnMovil] = useState(false);
  const [errorServidor, setErrorServidor] = useState<string | null>(null);
  const claves = [['admin', 'prendas']];
  const crear = useMutacionAdmin(crearPrenda, claves);
  const actualizar = useMutacionAdmin((a: { id: number; cambios: { nombre?: string; activo?: boolean } }) => actualizarPrenda(a.id, a.cambios), claves);

  const prendas = consulta.data;
  const activas = prendas?.filter((p) => p.activo) ?? [];
  const sinOperaciones = activas.filter((p) => p.operacionesActivas === 0);
  const enEdicion = panel.modo === 'editar' ? prendas?.find((p) => p.id === panel.id) : undefined;

  const abrir = (p: Panel) => { setPanel(p); setErrorServidor(null); setAbiertoEnMovil(true); };
  const cerrar = () => { setPanel({ modo: 'crear' }); setErrorServidor(null); setAbiertoEnMovil(false); };

  const guardar = async (datos: { codigo: string; nombre: string; activo: boolean }) => {
    setErrorServidor(null);
    try {
      if (enEdicion) await actualizar.mutateAsync({ id: enEdicion.id, cambios: { nombre: datos.nombre, activo: datos.activo } });
      else await crear.mutateAsync(datos);
      toast.success(enEdicion ? 'Prenda actualizada.' : 'Prenda creada. Ahora agrégale operaciones.');
      cerrar();
    } catch (e) {
      setErrorServidor(e instanceof Error ? e.message : 'No se pudo guardar.');
    }
  };

  const alternar = async (p: PrendaAdmin, valor: boolean) => {
    try {
      await actualizar.mutateAsync({ id: p.id, cambios: { activo: valor } });
      toast.success(valor ? `${p.codigo} activada.` : `${p.codigo} desactivada: ya no se ofrece a los operarios.`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'No se pudo cambiar el estado.');
    }
  };

  const subtitulo = prendas ? (
    <><span className="font-mono text-tabular text-foreground">{activas.length}</span> {activas.length === 1 ? 'prenda activa' : 'prendas activas'} · una prenda desactivada deja de ofrecerse a los operarios.</>
  ) : undefined;
  const nueva = (
    <button type="button" onClick={() => abrir({ modo: 'crear' })} className="inline-flex h-12 items-center gap-2 rounded-lg bg-primary px-5 text-[15px] font-semibold text-primary-foreground hover:bg-[#2B4F7E] lg:hidden">
      <Plus className="size-4" aria-hidden="true" /> Nueva prenda
    </button>
  );

  if (!prendas) {
    return (
      <>
        <PageHeader title="Prendas" />
        {consulta.isError ? <ErrorPanel titulo="No se pudieron cargar las prendas" mensaje={consulta.error.message} onReintentar={() => void consulta.refetch()} /> : <Esqueleto filas={6} />}
      </>
    );
  }

  const codigosUsados = prendas.filter((p) => p.id !== enEdicion?.id).map((p) => p.codigo);

  return (
    <>
      <PageHeader title="Prendas" subtitle={subtitulo} actions={nueva} />

      {sinOperaciones.length > 0 ? (
        <div role="status" className="mb-6 flex flex-wrap items-start gap-3 rounded-lg border-2 border-dashed border-warning bg-[#FFFBEB] px-4 py-3 text-[15px] text-[#78350F]">
          <TriangleAlert className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
          <p>
            <strong>{sinOperaciones.length === 1 ? '1 prenda activa no tiene operaciones' : `${sinOperaciones.length} prendas activas no tienen operaciones`}</strong>{' '}
            ({sinOperaciones.map((p) => p.codigo).join(', ').replace(/, ([^,]*)$/, ' y $1')}). Un operario no puede registrar bultos de una prenda sin operaciones.{' '}
            <Link to={`/admin/operaciones?prenda=${sinOperaciones[0].id}`} className="font-semibold underline underline-offset-2">Agregar operaciones →</Link>
          </p>
        </div>
      ) : null}

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <section>
          <SectionTitle title="Todas las prendas" aside="Código y nombre" />
          {prendas.length === 0 ? (
            <SinDatos>Todavía no hay prendas. Crea la primera con el formulario.</SinDatos>
          ) : (
            <ul className="mt-3 space-y-3">
              {prendas.map((p) => {
                const sin = p.activo && p.operacionesActivas === 0;
                return (
                  <li key={p.id} className={`flex overflow-hidden rounded-lg border bg-white shadow-sm ${p.activo ? 'border-border' : 'border-dashed border-[#94A3B8] bg-muted/40'} ${enEdicion?.id === p.id ? 'ring-2 ring-primary' : ''}`}>
                    <div className="flex w-28 shrink-0 items-center justify-center border-r-2 border-dashed border-[#94A3B8] bg-[#EEF1F6] px-2 sm:w-36">
                      <span className="font-mono text-[15px] font-semibold text-tabular">{p.codigo}</span>
                    </div>
                    <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3">
                      <div className="min-w-0">
                        <p className={`text-[16px] font-semibold ${p.activo ? '' : 'text-muted-foreground'}`}>{p.nombre}</p>
                        {sin ? (
                          <p className="mt-1"><StatusBadge estado="sin-operaciones" /></p>
                        ) : (
                          <p className="text-sm text-muted-foreground">{p.operacionesTotal} {p.operacionesTotal === 1 ? 'operación' : 'operaciones'}{p.operacionesTotal !== p.operacionesActivas ? ` · ${p.operacionesActivas} activas` : ''}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-3">
                        <Switch checked={p.activo} onCheckedChange={(v) => void alternar(p, v)} disabled={actualizar.isPending} aria-label={`${p.activo ? 'Desactivar' : 'Activar'} ${p.nombre}`} />
                        <span className="w-14 text-[15px] font-medium">{p.activo ? 'Activa' : 'Inactiva'}</span>
                        <button type="button" onClick={() => abrir({ modo: 'editar', id: p.id })} aria-label={`Editar ${p.nombre}`} className="h-11 rounded-lg border border-[#94A3B8] bg-white px-4 text-[15px] font-medium hover:bg-muted">Editar</button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <PanelFormulario titulo={enEdicion ? 'Editar prenda' : 'Nueva prenda'} abiertoEnMovil={abiertoEnMovil} onCerrarMovil={cerrar}>
          <PrendaForm
            key={enEdicion ? `editar-${enEdicion.id}-${enEdicion.nombre}` : `crear-${prendas.length}`}
            prenda={enEdicion}
            codigosUsados={codigosUsados}
            enviando={crear.isPending || actualizar.isPending}
            errorServidor={errorServidor}
            onGuardar={(d) => void guardar(d)}
            onCancelar={cerrar}
          />
        </PanelFormulario>
      </div>
    </>
  );
}
export default PrendasList;