export const getLocalDateString = (d: Date): string =>
  d.toLocaleDateString('en-CA', { timeZone: 'America/Lima', year: 'numeric', month: '2-digit', day: '2-digit' })
