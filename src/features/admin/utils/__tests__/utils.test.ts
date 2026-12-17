import { describe, expect, it } from 'vitest';
import { escalaCinta, escalaPorHora, etiquetasDeEscala, posicionEnEscala } from '../escala';
import { validarRangoElegido } from '../rango';
import { construirLibroLiquidacion, nombreArchivoLiquidacion } from '../libroLiquidacion';

describe('escalaPorHora', () => {
  it('reproduce el eje del diseño ($5 a $9, marcas de $0.50)', () => {
    const e = escalaPorHora([5.68, 6, 6.35, 7.01, 7.6, 7.94]);
    expect(e).toEqual({ min: 5, max: 9, pasoEtiqueta: 1, pasoMarca: 0.5 });
    expect(etiquetasDeEscala(e)).toEqual([5, 6, 7, 8, 9]);
  });
  it('sin datos devuelve una escala válida', () => {
    const e = escalaPorHora([]);
    expect(e.max).toBeGreaterThan(e.min);
  });
  it('con un solo valor mantiene al menos 2 dólares de ancho', () => {
    const e = escalaPorHora([7]);
    expect(e.max - e.min).toBeGreaterThanOrEqual(2);
    expect(posicionEnEscala(7, e)).toBeGreaterThan(0);
  });
  it('con valores muy dispersos sube el paso para no saturar el eje', () => {
    const e = escalaPorHora([1, 60]);
    expect(etiquetasDeEscala(e).length).toBeLessThanOrEqual(9);
  });
  it('posicionEnEscala recorta a 0..100', () => {
    const e = { min: 5, max: 9, pasoEtiqueta: 1, pasoMarca: 0.5 };
    expect(posicionEnEscala(4, e)).toBe(0);
    expect(posicionEnEscala(10, e)).toBe(100);
    expect(posicionEnEscala(7, e)).toBe(50);
  });
});

describe('escalaCinta', () => {
  it('redondea a la marca y deja aire para la etiqueta', () => {
    expect(escalaCinta(412.6, 50)).toBe(600);
    expect(escalaCinta(0, 50)).toBe(50);
  });
});

describe('validarRangoElegido', () => {
  const hoy = '2026-12-07';
  it('acepta un rango válido', () => expect(validarRangoElegido('2026-12-01', '2026-12-07', hoy)).toBeNull());
  it('rechaza Desde posterior a Hasta', () => expect(validarRangoElegido('2026-12-07', '2026-12-01', hoy)).toMatch(/Desde/));
  it('rechaza fechas futuras', () => expect(validarRangoElegido('2026-12-01', '2026-12-08', hoy)).toMatch(/futura/));
  it('rechaza fechas vacías o inválidas', () => expect(validarRangoElegido('', '2026-12-07', hoy)).toMatch(/válidas/));
  it('rechaza rangos de más de un año', () => expect(validarRangoElegido('2025-01-01', '2026-12-07', hoy)).toMatch(/366/));
});

describe('exportación de liquidación', () => {
  it('nombra el archivo según el período', () => {
    expect(nombreArchivoLiquidacion({ desde: '2026-12-01', hasta: '2026-12-07' })).toBe('liquidacion-2026-12-01_a_2026-12-07.xlsx');
    expect(nombreArchivoLiquidacion({ desde: '2026-12-07', hasta: '2026-12-07' })).toBe('liquidacion-2026-12-07.xlsx');
  });
  it('arma las hojas Resumen y Detalle con todas las filas', async () => {
    const ExcelJS = (await import('exceljs')).default;
    const bytes = await construirLibroLiquidacion({
      rango: { desde: '2026-12-01', hasta: '2026-12-07' },
      resumen: [{ trabajadorId: 'a', nombre: 'Rosa Quispe', piezas: 100, importe: 150, horasCerradas: 10, importeCerrado: 120, diasCerrados: 2, porHora: 12 }],
      registros: Array.from({ length: 1500 }, (_, i) => ({
        id: i, creadoEn: '2026-12-02T15:00:00Z', fechaTrabajo: '2026-12-02', trabajadorId: 'a', operario: 'Rosa Quispe', prendaCodigo: 'P1', prendaNombre: 'Polo',
        operacion: 'Costura', color: 'Rojo', colorHex: '#FF0000', talla: 'M', lote: null, cantidad: 2, tarifa: 1.5, importe: 3,
      })),
    });
    const libro = new ExcelJS.Workbook();
    await libro.xlsx.load(bytes);
    expect(libro.worksheets.map((h) => h.name)).toEqual(['Resumen', 'Detalle']);
    expect(libro.getWorksheet('Detalle')?.rowCount).toBe(1501);
    expect(libro.getWorksheet('Detalle')?.getCell('B2').value).toBe('10:00');
    const resumen = libro.getWorksheet('Resumen');
    const ultima = resumen?.getRow(resumen.rowCount);
    expect(ultima?.getCell(1).value).toBe('Taller');
    expect(ultima?.getCell(3).value).toBe(150);
  }, 60_000);
});