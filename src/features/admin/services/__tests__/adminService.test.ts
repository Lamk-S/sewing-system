import { describe, it, expect, vi, beforeEach, type Mock } from 'vitest'
import { supabase } from '../../../../shared/lib/supabase'
import {
  AdminServiceError, traducirError, validarPrecio, validarMinutos, validarColorHex, validarCodigoPrenda, validarNombre,
  medianaPorHora, calcularTotalesResumen, motivoAnomalia, etiquetaMotivo,
  obtenerRegistros, obtenerTodosLosRegistros, obtenerResumenOperarios, MAX_FILAS_EXPORTACION,
  type ResumenOperario,
} from '../adminService'

const rpc = vi.fn()
;(supabase as unknown as { rpc: Mock }).rpc = rpc

const rango = { desde: '2026-12-01', hasta: '2026-12-07' }
const op = (n: string, porHora: number | null, piezas = 10, horas = 8, imp = 0): ResumenOperario =>
  ({ trabajadorId: n, nombre: n, piezas, importe: imp, horasCerradas: horas, importeCerrado: imp, diasCerrados: 1, porHora })

const fila = (id: number) => ({
  id, created_at: null, fecha_trabajo: '2026-12-07', trabajador_id: 'u', operario: 'Ana Pérez', prenda_codigo: 'POL-001', prenda_nombre: 'Polo',
  operacion: 'Cerrar Hombros', color: 'Blanco', color_hex: '#FFFFFF', talla: 'M', lote: 'OP-1', cantidad: 10, precio_aplicado: 0.05, importe: 0.5,
  total_filas: 0, total_piezas: 0, total_importe: 0,
})
// Simula el servidor: devuelve la porción pedida de `total` filas con los totales repetidos.
function servidor(total: number) {
  rpc.mockImplementation(async (_n: string, a: { p_limit: number; p_offset: number }) => {
    const filas = Array.from({ length: Math.max(0, Math.min(a.p_limit, total - a.p_offset)) }, (_, i) =>
      ({ ...fila(a.p_offset + i + 1), total_filas: total, total_piezas: total * 10, total_importe: total * 0.5 }))
    return { data: filas, error: null }
  })
}

beforeEach(() => { rpc.mockReset() })

describe('traducirError', () => {
  const msg = (e: unknown) => traducirError(e).message
  it('red', () => expect(msg({ message: 'TypeError: Failed to fetch' })).toMatch(/No se pudo conectar/))
  it('códigos LK', () => {
    expect(msg({ code: 'LK001', message: 'x' })).toMatch(/cantidad/)
    expect(msg({ code: 'LK004', message: 'x' })).toMatch(/no se puede modificar/)
  })
  it('duplicados según la restricción', () => {
    expect(msg({ code: '23505', message: 'duplicate key value violates unique constraint "prendas_codigo_key"' })).toBe('Ya existe una prenda con ese código.')
    expect(msg({ code: '23505', message: 'duplicate key value violates unique constraint "colores_nombre_key"' })).toBe('Ya existe un color con ese nombre.')
    expect(msg({ code: '23505', message: 'otra' })).toBe('Ya existe un registro con esos datos.')
  })
  it('permisos, sesión vencida y desconocido', () => {
    expect(msg({ code: '42501', message: 'x' })).toMatch(/permiso/)
    expect(msg({ message: 'new row violates row-level security policy' })).toMatch(/permiso/)
    expect(msg({ message: 'JWT expired' })).toMatch(/sesión venció/)
    expect(msg({ message: 'algo raro' })).toMatch(/error inesperado/)
    expect(msg('texto')).toMatch(/error inesperado/)
  })
  it('un AdminServiceError pasa tal cual', () => { const e = new AdminServiceError('hola'); expect(traducirError(e)).toBe(e) })
})

describe('validaciones de catálogos', () => {
  it('precio', () => {
    expect(validarPrecio('0,085')).toBe(0.09)
    expect(validarPrecio(0.1)).toBe(0.1)
    for (const malo of [0, -1, '', 'abc', 10000, '0.004', Number.NaN]) expect(() => validarPrecio(malo as number)).toThrow(AdminServiceError)
  })
  it('minutos', () => {
    expect(validarMinutos('1,5')).toBe(1.5)
    expect(validarMinutos(0)).toBe(0)
    for (const malo of [-0.1, 1000, '', 'x']) expect(() => validarMinutos(malo as number)).toThrow(AdminServiceError)
  })
  it('color', () => {
    expect(validarColorHex(' #1e3a5f ')).toBe('#1E3A5F')
    for (const malo of ['1E3A5F', '#FFF', '#GGGGGG', '']) expect(() => validarColorHex(malo)).toThrow(AdminServiceError)
  })
  it('código de prenda', () => {
    expect(validarCodigoPrenda(' pol-001 ')).toBe('POL-001')
    for (const malo of ['', 'A', '-AB', 'AB CD', 'A'.repeat(21), "X'; DROP"]) expect(() => validarCodigoPrenda(malo)).toThrow(AdminServiceError)
  })
  it('nombre: limpia espacios y caracteres de control, exige contenido y largo', () => {
    expect(validarNombre('  Polo \n\t  Cuello  ')).toBe('Polo Cuello')
    expect(() => validarNombre('   ')).toThrow(/Escribe/)
    expect(() => validarNombre('x'.repeat(81))).toThrow(/80/)
  })
})

describe('cálculos del taller', () => {
  it('mediana: impar, par (promedio de los centrales, como $6.68 del diseño) y vacía', () => {
    expect(medianaPorHora([op('a', 5.68), op('b', 6), op('c', 6.35), op('d', 7.01), op('e', 7.6), op('f', 7.94)])).toBeCloseTo(6.68, 10)
    expect(medianaPorHora([op('a', 3), op('b', 9), op('c', 5)])).toBe(5)
    expect(medianaPorHora([op('a', null)])).toBeNull()
    expect(medianaPorHora([])).toBeNull()
  })
  it('totales: ponderado por horas y "con producción" aparte del total', () => {
    const r = [op('a', 10, 100, 10, 100), op('b', 5, 50, 10, 50), op('c', null, 0, 0, 0)]
    const t = calcularTotalesResumen(r)
    expect(t).toMatchObject({ piezas: 150, importe: 150, horas: 20, conProduccion: 2 })
    expect(t.porHora).toBeCloseTo(7.5, 10)
    expect(calcularTotalesResumen([]).porHora).toBeNull()
  })
  it('motivos de revisión', () => {
    expect(motivoAnomalia(false, 20)).toBeNull()
    expect(motivoAnomalia(true, 14.33)).toBe('mas_12h')
    expect(motivoAnomalia(true, 0.07)).toBe('cierre_inmediato')
    expect(motivoAnomalia(true, 5)).toBe('revisar')
    expect(etiquetaMotivo('mas_12h')).toBe('Anómalo · más de 12 h')
    expect(etiquetaMotivo('cierre_inmediato')).toBe('Anómalo · cierre inmediato')
  })
})

describe('resumen y registros', () => {
  it('resumen: calcula $/hora y rechaza rangos inválidos sin llamar al servidor', async () => {
    rpc.mockResolvedValue({ data: [
      { trabajador_id: 'a', nombres: 'Ana', apellidos: 'Pérez', piezas: 3980, importe: 412.6, horas_cerradas: 52, importe_cerrado: 412.6, dias_cerrados: 5 },
      { trabajador_id: 'b', nombres: 'Luis', apellidos: 'Paredes', piezas: 0, importe: 0, horas_cerradas: 0, importe_cerrado: 0, dias_cerrados: 0 },
    ], error: null })
    const r = await obtenerResumenOperarios(rango)
    expect(r[0]).toMatchObject({ nombre: 'Ana Pérez', piezas: 3980, diasCerrados: 5 })
    expect(r[0].porHora).toBeCloseTo(7.9346, 3)
    expect(r[1].porHora).toBeNull()
    await expect(obtenerResumenOperarios({ desde: '2026-12-08', hasta: '2026-12-07' })).rejects.toThrow(/posterior/)
    expect(rpc).toHaveBeenCalledTimes(1)
  })
  it('registros: manda solo los filtros con valor y recorta la búsqueda', async () => {
    servidor(3)
    await obtenerRegistros({ rango, operarioId: 'u1', buscar: `  ${'x'.repeat(300)}  `, prendaId: 4 }, 2, 10)
    const args = rpc.mock.calls[0][1]
    expect(args).toMatchObject({ p_desde: rango.desde, p_hasta: rango.hasta, p_operario: 'u1', p_prenda: 4, p_limit: 10, p_offset: 10 })
    expect(args.p_buscar).toHaveLength(100)
    expect('p_color' in args).toBe(false)
  })
  it('registros: página fuera de rango vuelve a la primera', async () => {
    servidor(3)
    const p = await obtenerRegistros({ rango }, 9, 10)
    expect(p.pagina).toBe(1)
    expect(p.filas).toHaveLength(3)
    expect(p.totalFilas).toBe(3)
  })
  it('exportación: pide de a 1000, une todo, no duplica y reporta progreso', async () => {
    servidor(2500)
    const avance: number[] = []
    const todo = await obtenerTodosLosRegistros({ rango }, { alProgresar: (c) => avance.push(c) })
    expect(todo).toHaveLength(2500)
    expect(new Set(todo.map((f) => f.id)).size).toBe(2500)
    expect(rpc).toHaveBeenCalledTimes(3)
    expect(avance).toEqual([1000, 2000, 2500])
  })
  it('exportación: sin resultados, un solo pedido', async () => {
    servidor(0)
    expect(await obtenerTodosLosRegistros({ rango })).toEqual([])
    expect(rpc).toHaveBeenCalledTimes(1)
  })
  it('exportación: rechaza filtros enormes y se puede cancelar', async () => {
    servidor(MAX_FILAS_EXPORTACION + 1)
    await expect(obtenerTodosLosRegistros({ rango })).rejects.toThrow(/Acota/)
    servidor(5000)
    const c = new AbortController(); c.abort()
    await expect(obtenerTodosLosRegistros({ rango }, { senal: c.signal })).rejects.toThrow(/cancelada/)
  })
  it('un error del servidor llega traducido', async () => {
    rpc.mockResolvedValue({ data: null, error: { message: 'TypeError: Failed to fetch' } })
    await expect(obtenerRegistros({ rango })).rejects.toThrow(/No se pudo conectar/)
  })
})