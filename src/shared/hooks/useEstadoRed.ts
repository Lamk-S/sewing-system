import { useSyncExternalStore } from 'react';

function suscribir(avisar: () => void): () => void {
  window.addEventListener('online', avisar);
  window.addEventListener('offline', avisar);
  return () => {
    window.removeEventListener('online', avisar);
    window.removeEventListener('offline', avisar);
  };
}

/** true si el equipo dice tener conexión. Se actualiza solo cuando cambia. */
export function useEstadoRed(): boolean {
  return useSyncExternalStore(suscribir, () => navigator.onLine, () => true);
}