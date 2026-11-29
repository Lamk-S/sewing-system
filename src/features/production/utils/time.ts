export const calcularDuracionTurno = (inicio: string, fin: string): number => {
  const start = new Date(inicio).getTime()
  const end = new Date(fin).getTime()
  const diffMs = end - start
  if (diffMs <= 0) return 0
  return diffMs / (1000 * 60 * 60)
}
