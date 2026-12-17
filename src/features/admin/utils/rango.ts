import { diasEnRango, validarRango } from '../../../shared/lib/format';

export const MAX_DIAS_RANGO = 366;

export function validarRangoElegido(desde: string, hasta: string, hoy: string): string | null {
  const base = validarRango(desde, hasta);
  if (base) return base;
  if (hasta > hoy) return 'La fecha "Hasta" no puede ser futura.';
  if (diasEnRango(desde, hasta) > MAX_DIAS_RANGO) return `Elige un período de ${MAX_DIAS_RANGO} días o menos.`;
  return null;
}