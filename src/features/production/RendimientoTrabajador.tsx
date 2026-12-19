import { WorkerLayout } from '../../shared/components/layout/WorkerLayout';
import { CabeceraPantalla } from './components/CabeceraPantalla';
import { RendimientoView } from './components/RendimientoChart';
import { useAuth } from '../../shared/auth/useAuth';
import { useEstadoRed } from '../../shared/hooks/useEstadoRed';
import { useRendimiento } from './hooks/useRendimiento';
import { formatDiaLargo, hoyLima } from '../../shared/lib/format';

export function RendimientoTrabajador() {
  const { user, profile } = useAuth();
  const trabajadorId = profile?.id ?? user?.id ?? null;
  const enLinea = useEstadoRed();
  const { datos, cargando, error } = useRendimiento(trabajadorId);

  return (
    <WorkerLayout>
      <CabeceraPantalla titulo="Rendimiento" enLinea={enLinea} derecha={<span className="text-right text-[14px] text-[#475569]">{formatDiaLargo(hoyLima())}</span>} />
      {datos ? (
        <RendimientoView datos={datos} />
      ) : error ? (
        <p role="alert" className="text-[15px] text-[#7F1D1D]">No pudimos calcular tu rendimiento. Cierra y vuelve a abrir la pantalla.</p>
      ) : cargando ? (
        <p role="status" className="text-[15px] text-[#475569]">Calculando tu rendimiento…</p>
      ) : null}
    </WorkerLayout>
  );
}
export default RendimientoTrabajador;