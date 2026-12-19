import { useEffect, useState } from 'react';

/** Instante actual (ms) que se renueva cada cierto tiempo: para duraciones de turnos abiertos. */
export function useReloj(intervaloMs = 30_000): number {
  const [ahora, setAhora] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setAhora(Date.now()), intervaloMs);
    return () => window.clearInterval(id);
  }, [intervaloMs]);
  return ahora;
}