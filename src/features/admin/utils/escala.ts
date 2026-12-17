export interface EscalaPorHora {
  min: number;
  max: number;
  pasoEtiqueta: number;
  pasoMarca: number;
}

const PASOS = [1, 2, 5, 10, 25, 50, 100, 250, 500, 1000];

export function escalaPorHora(valores: number[]): EscalaPorHora {
  const v = valores.filter((n) => Number.isFinite(n));
  if (v.length === 0) return { min: 0, max: 10, pasoEtiqueta: 2, pasoMarca: 1 };
  let min = Math.max(0, Math.floor(Math.min(...v) - 0.5));
  let max = Math.ceil(Math.max(...v) + 0.5);
  if (max - min < 2) max = min + 2;
  const pasoEtiqueta = PASOS.find((p) => (max - min) / p <= 8) ?? PASOS[PASOS.length - 1];
  min = Math.floor(min / pasoEtiqueta) * pasoEtiqueta;
  max = Math.ceil(max / pasoEtiqueta) * pasoEtiqueta;
  return { min, max, pasoEtiqueta, pasoMarca: pasoEtiqueta / 2 };
}

export function posicionEnEscala(valor: number, e: EscalaPorHora): number {
  if (e.max <= e.min) return 0;
  return Math.min(100, Math.max(0, ((valor - e.min) / (e.max - e.min)) * 100));
}

export function etiquetasDeEscala(e: EscalaPorHora): number[] {
  const r: number[] = [];
  for (let x = e.min; x <= e.max + 1e-9; x += e.pasoEtiqueta) r.push(x);
  return r;
}

export function escalaCinta(maximo: number, marca: number): number {
  const conAire = Math.max(maximo, 0) * 1.4;
  return Math.max(marca, Math.ceil(conAire / marca) * marca);
}