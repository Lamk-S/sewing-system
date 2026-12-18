function prefijoDe(nombre: string): string {
  const letras = nombre
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Za-z]/g, '')
    .toUpperCase();
  return letras.length >= 3 ? letras.slice(0, 3) : 'PRE';
}

/** Primer código libre con el prefijo del nombre: POL-001, POL-002, … (nunca repite uno existente). */
export function sugerirCodigo(nombre: string, existentes: string[]): string {
  const prefijo = prefijoDe(nombre);
  const usados = new Set(existentes.map((c) => c.trim().toUpperCase()));
  const patron = new RegExp(`^${prefijo}-(\\d+)$`);
  let mayor = 0;
  for (const c of usados) {
    const m = patron.exec(c);
    if (m) mayor = Math.max(mayor, Number(m[1]));
  }
  let n = mayor + 1;
  let codigo = `${prefijo}-${String(n).padStart(3, '0')}`;
  while (usados.has(codigo)) {
    n += 1;
    codigo = `${prefijo}-${String(n).padStart(3, '0')}`;
  }
  return codigo;
}

export function codigoRepetido(codigo: string, existentes: string[]): boolean {
  const c = codigo.trim().toUpperCase();
  return c !== '' && existentes.some((e) => e.trim().toUpperCase() === c);
}