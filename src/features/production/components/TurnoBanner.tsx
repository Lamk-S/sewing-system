import { Link } from 'react-router-dom';

const BOTON = 'inline-flex h-12 items-center justify-center rounded-lg px-5 text-[16px] font-semibold focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-offset-2';

/** Turno abierto: recordatorio oscuro con el tiempo transcurrido. "Terminar turno" lleva a la pantalla Turno. */
export function TurnoEnCurso({ desde, duracion }: { desde: string; duracion: string }) {
  return (
    <section aria-label="Turno abierto" className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 rounded-xl bg-[#0F2238] p-4 text-white md:flex-col md:items-stretch md:p-5">
      <div>
        <p className="text-[14px] text-white/85">Turno abierto · desde {desde}</p>
        <p className="mt-0.5 font-mono text-[28px] font-semibold leading-tight tabular-nums">{duracion}</p>
      </div>
      <Link to="/produccion/turno" className={`${BOTON} border border-white/80 text-white hover:bg-white/10 focus-visible:ring-white focus-visible:ring-offset-[#0F2238]`}>
        Terminar turno
      </Link>
    </section>
  );
}

/** Sin turno no se puede registrar: se avisa y se ofrece iniciarlo ahí mismo. */
export function AvisoSinTurno({ onIniciar }: { onIniciar: () => void }) {
  return (
    <section aria-label="Turno no iniciado" className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 rounded-xl bg-[#E3B23C] p-4 text-[#0F172A] md:flex-col md:items-stretch md:p-5">
      <div className="min-w-0">
        <p className="text-[18px] font-bold leading-tight">Primero inicia tu turno</p>
        <p className="mt-0.5 text-[14px]">Sin turno abierto no se puede registrar.</p>
      </div>
      <button type="button" onClick={onIniciar} className={`${BOTON} bg-[#0F172A] text-white hover:bg-[#1E293B] focus-visible:ring-[#0F172A]`}>
        Iniciar turno
      </button>
    </section>
  );
}