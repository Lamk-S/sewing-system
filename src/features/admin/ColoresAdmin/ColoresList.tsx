import { useState } from 'react';
import { Check, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { useColores, useMutacionAdmin } from '../../../shared/hooks/useAdmin';
import { PageHeader, SectionTitle } from '../components/PageHeader';
import { PanelFormulario } from '../components/PanelFormulario';
import { ErrorPanel, Esqueleto, SinDatos } from '../components/EstadosVista';
import { actualizarColor, crearColor } from '../services/adminService';
import { colorSobre, esColorClaro } from '../utils/color';
import { ColorForm } from './ColorForm';

type Seleccion = number | 'nuevo' | null;

export function ColoresList() {
  const consulta = useColores();
  const [seleccion, setSeleccion] = useState<Seleccion>(null);
  const [abiertoEnMovil, setAbiertoEnMovil] = useState(false);
  const [errorServidor, setErrorServidor] = useState<string | null>(null);
  const claves = [['admin', 'colores']];
  const crear = useMutacionAdmin(crearColor, claves);
  const actualizar = useMutacionAdmin((a: { id: number; cambios: { nombre: string; hex: string; activo: boolean } }) => actualizarColor(a.id, a.cambios), claves);

  const colores = consulta.data;
  const efectiva = seleccion ?? colores?.[0]?.id ?? 'nuevo';
  const enEdicion = efectiva === 'nuevo' ? undefined : colores?.find((c) => c.id === efectiva);
  const activos = colores?.filter((c) => c.activo).length ?? 0;

  const elegir = (s: Seleccion) => { setSeleccion(s); setErrorServidor(null); setAbiertoEnMovil(true); };
  const cerrar = () => { setSeleccion(null); setErrorServidor(null); setAbiertoEnMovil(false); };

  const guardar = async (datos: { nombre: string; hex: string; activo: boolean }) => {
    setErrorServidor(null);
    try {
      if (enEdicion) await actualizar.mutateAsync({ id: enEdicion.id, cambios: datos });
      else await crear.mutateAsync(datos);
      toast.success(enEdicion ? 'Color actualizado.' : 'Color creado.');
      cerrar();
    } catch (e) {
      setErrorServidor(e instanceof Error ? e.message : 'No se pudo guardar.');
    }
  };

  const nuevo = (
    <button type="button" onClick={() => elegir('nuevo')} className="inline-flex h-12 items-center gap-2 rounded-lg bg-primary px-5 text-[15px] font-semibold text-primary-foreground hover:bg-[#2B4F7E]">
      <Plus className="size-4" aria-hidden="true" /> Nuevo color
    </button>
  );

  if (!colores) {
    return (
      <>
        <PageHeader title="Colores" />
        {consulta.isError ? <ErrorPanel titulo="No se pudieron cargar los colores" mensaje={consulta.error.message} onReintentar={() => void consulta.refetch()} /> : <Esqueleto filas={6} />}
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="Colores"
        subtitle={<><span className="font-mono text-tabular text-foreground">{activos}</span> {activos === 1 ? 'color activo' : 'colores activos'} · así los ve el operario al registrar un bulto.</>}
        actions={nuevo}
      />

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <section>
          <SectionTitle title="Carta de colores" />
          {colores.length === 0 ? (
            <SinDatos>Todavía no hay colores. Crea el primero con “Nuevo color”.</SinDatos>
          ) : (
            <ul className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">
              {colores.map((c) => {
                const elegido = enEdicion?.id === c.id;
                const hex = c.hex ?? '#CCCCCC';
                return (
                  <li key={c.id}>
                    <button
                      type="button" onClick={() => elegir(c.id)} aria-pressed={elegido}
                      className={`relative w-full rounded-lg border bg-white p-3 pt-5 text-left shadow-sm transition-colors motion-reduce:transition-none ${elegido ? 'border-2 border-primary bg-[#F0F4F9]' : 'border-border hover:border-[#94A3B8]'} ${c.activo ? '' : 'border-dashed'}`}
                    >
                      <span aria-hidden="true" className="absolute left-1/2 top-1.5 size-2.5 -translate-x-1/2 rounded-full border border-[#94A3B8] bg-white" />
                      <span className="flex h-20 items-center justify-center rounded-md border" style={{ background: hex, borderColor: esColorClaro(hex) ? '#7B8798' : hex, color: colorSobre(hex) }}>
                        {elegido ? <Check className="size-7" aria-hidden="true" /> : null}
                      </span>
                      <span className="mt-2 block text-[15px] font-semibold leading-tight">{c.nombre}{elegido ? <span className="sr-only"> (seleccionado)</span> : null}</span>
                      <span className="mt-0.5 block font-mono text-sm text-tabular text-muted-foreground">{c.hex ?? 'sin código'}</span>
                      {!c.activo ? <span className="mt-1 inline-block rounded border border-dashed border-[#94A3B8] px-1.5 text-xs text-muted-foreground">Inactivo</span> : null}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <PanelFormulario titulo={enEdicion ? 'Editar color' : 'Nuevo color'} abiertoEnMovil={abiertoEnMovil} onCerrarMovil={cerrar}>
          <ColorForm
            key={enEdicion ? `editar-${enEdicion.id}-${enEdicion.nombre}-${enEdicion.hex}-${enEdicion.activo}` : `crear-${colores.length}`}
            color={enEdicion}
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
export default ColoresList;