import { describe, expect, it } from 'vitest';
import { codigoRepetido, sugerirCodigo } from '../codigos';
import { colorSobre, contraste, esColorClaro } from '../color';

describe('codigos', () => {
  it('sugiere el siguiente número con prefijo de 3 letras', () => {
    expect(sugerirCodigo('Camisa Polo', [])).toMatch(/^CAM-\d{3}$/);
  });
  it('nunca repite un código existente', () => {
    const primero = sugerirCodigo('Camisa', []);
    const segundo = sugerirCodigo('Camisa', [primero]);
    expect(segundo).not.toBe(primero);
  });
  it('detecta códigos repetidos sin importar mayúsculas', () => {
    expect(codigoRepetido('cam-001', ['CAM-001'])).toBe(true);
    expect(codigoRepetido('PAN-001', ['CAM-001'])).toBe(false);
  });
});

describe('color', () => {
  it('elige texto oscuro sobre fondos claros y claro sobre oscuros', () => {
    expect(colorSobre('#FFFFFF')).toBe('#0F172A');
    expect(colorSobre('#1E3A5F')).toBe('#FFFFFF');
  });
  it('el contraste blanco/negro es el máximo', () => {
    expect(contraste('#FFFFFF', '#000000')).toBeGreaterThan(20);
  });
  it('marca como claros los colores que necesitan borde', () => {
    expect(esColorClaro('#F8FAFC')).toBe(true);
    expect(esColorClaro('#B91C1C')).toBe(false);
  });
});