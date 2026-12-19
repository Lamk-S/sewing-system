import { describe, expect, it } from 'vitest';
import { agruparPorDia, aTicketVista, estadoVisual, etiquetaDia } from '../tickets';
import { calcularRendimiento, etiquetaSemana, lunesDe, unirPorLocalId } from '../rendimiento';
import type { RegistroLocal } from '../../../../shared/lib/db';

const reg = (o: Partial<RegistroLocal>): RegistroLocal => ({
  local_id: 'a', operacion_id: 1, color_id: 1, cantidad: 100, talla: 'M', lote: 'OP-101', precio_aplicado: 0.12,
  fecha_trabajo: '2026-12-07', created_at: '2026-12-07T16:02:00Z', sync_status: 'pending', ...o,
});

describe('tickets', () => {
  it('traduce el estado de envío a lo que ve el operario', () => {
    expect(estadoVisual({ sync_status: 'synced' }, false)).toBe('server');
    expect(estadoVisual({ sync_status: 'pending' }, false)).toBe('local');
    expect(estadoVisual({ sync_status: 'pending' }, true)).toBe('sending');
    expect(estadoVisual({ sync_status: 'error' }, true)).toBe('error');
  });
  it('calcula el importe del ticket', () => {
    expect(aTicketVista(reg({ cantidad: 150, precio_aplicado: 0.12 })).importe).toBe(18);
  });
  it('etiqueta hoy, ayer y días anteriores', () => {
    expect(etiquetaDia('2026-12-07', '2026-12-07')).toBe('Hoy · lunes 7');
    expect(etiquetaDia('2026-12-06', '2026-12-07')).toBe('Ayer · domingo 6');
    expect(etiquetaDia('2026-12-02', '2026-12-07')).toBe('mié 2 dic');
  });
  it('agrupa por día con el más reciente primero y marca el total como estimado', () => {
    const g = agruparPorDia([
      aTicketVista(reg({ local_id: '1', sync_status: 'synced' })),
      aTicketVista(reg({ local_id: '2', fecha_trabajo: '2026-12-06', sync_status: 'synced' })),
      aTicketVista(reg({ local_id: '3' })),
    ], '2026-12-07');
    expect(g.map((x) => x.fecha)).toEqual(['2026-12-07', '2026-12-06']);
    expect(g[0].estimado).toBe(true);
    expect(g[0].total).toBe(24);
    expect(g[1].estimado).toBe(false);
  });
});

describe('rendimiento', () => {
  it('etiqueta los días de la semana y halla el lunes', () => {
    expect(etiquetaSemana('2026-12-07')).toBe('Lun');
    expect(lunesDe('2026-12-09')).toBe('2026-12-07');
    expect(lunesDe('2026-12-13')).toBe('2026-12-07'); // domingo
  });
  it('une sin repetir y manda lo del equipo', () => {
    const r = unirPorLocalId([{ local_id: 'a', v: 1 }], [{ local_id: 'a', v: 2 }, { local_id: 'b', v: 3 }]);
    expect(r).toHaveLength(2);
    expect(r.find((x) => x.local_id === 'a')?.v).toBe(1);
  });
  it('calcula hoy, los 7 días y la ganancia por hora de los días cerrados', () => {
    const r = calcularRendimiento({
      hoy: '2026-12-07',
      ahora: new Date('2026-12-07T16:17:00Z').getTime(),
      registros: [
        { local_id: '1', cantidad: 100, precio_aplicado: 0.5, fecha_trabajo: '2026-12-06' },
        { local_id: '2', cantidad: 150, precio_aplicado: 0.1, fecha_trabajo: '2026-12-07' },
        { local_id: '3', cantidad: 50, precio_aplicado: 0.3, fecha_trabajo: '2026-12-07' },
      ],
      turnos: [
        { local_id: 't1', fecha: '2026-12-06', hora_inicio: '2026-12-06T13:00:00Z', hora_fin: '2026-12-06T23:00:00Z', total_horas: 10, estado: 'cerrado' },
        { local_id: 't2', fecha: '2026-12-07', hora_inicio: '2026-12-07T13:05:00Z', estado: 'abierto' },
      ],
    });
    expect(r.dias).toHaveLength(7);
    expect(r.hoy).toMatchObject({ importe: 30, piezas: 200, tickets: 2, minutosTurno: 192, turnoAbierto: true });
    expect(r.total7Dias).toBe(80);
    expect(r.desdeElLunes).toBe(30); // hoy es lunes: la semana empieza hoy
    expect(r.porHora).toBe(5); // 50 / 10 h; hoy no cuenta hasta cerrar el turno
    expect(r.dias[0].vacio).toBe(true);
  });
  it('sin días cerrados no inventa ganancia por hora', () => {
    const r = calcularRendimiento({ hoy: '2026-12-07', ahora: Date.now(), registros: [], turnos: [] });
    expect(r.porHora).toBeNull();
    expect(r.hoy.minutosTurno).toBeNull();
  });
});