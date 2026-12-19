// Utilidades de color para el catálogo: contraste del texto/marca sobre un color de fondo (WCAG).

function canal(v: number): number {
  const s = v / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

function luminancia(hex: string): number {
  const h = /^#[0-9A-Fa-f]{6}$/.test(hex) ? hex : '#CCCCCC';
  const r = parseInt(h.slice(1, 3), 16);
  const g = parseInt(h.slice(3, 5), 16);
  const b = parseInt(h.slice(5, 7), 16);
  return 0.2126 * canal(r) + 0.7152 * canal(g) + 0.0722 * canal(b);
}

/** Relación de contraste WCAG entre dos colores (1 a 21). */
export function contraste(a: string, b: string): number {
  const la = luminancia(a);
  const lb = luminancia(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/** Color de texto (blanco o tinta) que más contrasta con el fondo dado. */
export function colorSobre(fondo: string): '#FFFFFF' | '#0F172A' {
  return contraste(fondo, '#FFFFFF') >= contraste(fondo, '#0F172A') ? '#FFFFFF' : '#0F172A';
}

/** Colores muy claros necesitan borde para que se vean sobre el fondo del panel. */
export function esColorClaro(hex: string): boolean {
  return luminancia(hex) > 0.8;
}