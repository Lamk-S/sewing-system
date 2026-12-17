import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Switch } from '../../../../shared/components/ui/Switch';
import { StatusBadge } from '../StatusBadge';
import { TapeBar } from '../TapeBar';
import { GanttTurnos } from '../GanttTurnos';
import { RangeSelector } from '../RangeSelector';
import { AdminTable, AdminTableCell, AdminTableRow } from '../../../../shared/components/ui/AdminTable';
import type { TurnoAdmin } from '../../services/adminService';

describe('Switch', () => {
  it('expone role switch y alterna con clic y teclado', async () => {
    const alCambiar = vi.fn();
    render(<Switch checked={false} onCheckedChange={alCambiar} aria-label="Activa" />);
    const sw = screen.getByRole('switch', { name: 'Activa' });
    expect(sw).toHaveAttribute('aria-checked', 'false');
    await userEvent.click(sw);
    sw.focus();
    await userEvent.keyboard(' ');
    expect(alCambiar).toHaveBeenCalledTimes(2);
    expect(alCambiar).toHaveBeenCalledWith(true);
  });
});

describe('StatusBadge', () => {
  it('muestra siempre texto, también en anómalos', () => {
    render(<StatusBadge estado="anomalo" texto="Anómalo · más de 12 h" />);
    expect(screen.getByText('Anómalo · más de 12 h')).toBeInTheDocument();
  });
  it('usa el texto por defecto', () => {
    render(<StatusBadge estado="sin-operaciones" />);
    expect(screen.getByText('Sin operaciones')).toBeInTheDocument();
  });
});

describe('TapeBar', () => {
  it('muestra la etiqueta y limita el ancho al 100 %', () => {
    const { container } = render(<TapeBar valor={900} escala={600} marca={50} etiqueta="$900.00" />);
    expect(screen.getByText('$900.00')).toBeInTheDocument();
    expect((container.querySelector('[style*="width"]') as HTMLElement).style.width).toBe('100%');
  });
});

describe('RangeSelector', () => {
  const rango = { desde: '2026-12-01', hasta: '2026-12-07' };
  it('marca el período activo y avisa al elegir otro', async () => {
    const alPreset = vi.fn();
    render(<RangeSelector preset="7dias" rango={rango} onPreset={alPreset} onRango={vi.fn()} />);
    expect(screen.getByRole('button', { name: '7 días' })).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(screen.getByRole('button', { name: 'Hoy' }));
    expect(alPreset).toHaveBeenCalledWith('hoy');
  });
  it('valida Desde ≤ Hasta antes de aplicar fechas a mano', async () => {
    const alRango = vi.fn();
    render(<RangeSelector preset="7dias" rango={rango} onPreset={vi.fn()} onRango={alRango} />);
    await userEvent.click(screen.getByRole('button', { name: /Elegir fechas/ }));
    const desde = screen.getByLabelText('Desde');
    await userEvent.clear(desde);
    await userEvent.type(desde, '2026-12-09');
    await userEvent.click(screen.getByRole('button', { name: 'Aplicar' }));
    expect(screen.getByRole('alert')).toHaveTextContent(/Desde/);
    expect(alRango).not.toHaveBeenCalled();
  });
});

describe('AdminTable', () => {
  it('lleva el encabezado y las etiquetas de cada celda para la vista en tarjetas', () => {
    render(
      <AdminTable columns={[{ key: 'a', label: 'Operario' }]} caption="Prueba">
        <AdminTableRow><AdminTableCell label="Operario">Rosa</AdminTableCell></AdminTableRow>
      </AdminTable>,
    );
    expect(screen.getByRole('columnheader', { name: 'Operario' })).toBeInTheDocument();
    expect(screen.getByText('Rosa')).toHaveAttribute('data-label', 'Operario');
  });
});

describe('GanttTurnos', () => {
  const ahora = new Date('2026-12-07T16:17:00Z').getTime(); // 11:17 en Lima
  const operarios = [{ id: 'a', nombre: 'Rosa Quispe' }, { id: 'b', nombre: 'Luis Paredes' }];
  const turno = (extra: Partial<TurnoAdmin>): TurnoAdmin => ({
    id: 1, trabajadorId: 'a', nombre: 'Rosa Quispe', fecha: '2026-12-07', horaInicio: '2026-12-07T12:58:00Z', horaFin: null, horas: null, estado: 'abierto', esAnomalo: false, motivo: null, ...extra,
  });
  it('muestra la entrada y duración y "Sin turno todavía" para quien no entró', () => {
    render(<GanttTurnos fecha="2026-12-07" esHoy ahora={ahora} operarios={operarios} turnos={[turno({})]} />);
    expect(screen.getByText(/07:58 · 3 h 19 min/)).toBeInTheDocument();
    expect(screen.getByText('Sin turno todavía')).toBeInTheDocument();
    expect(screen.getByText('11:17')).toBeInTheDocument();
  });
  it('suma varios turnos del mismo día y los cuenta', () => {
    const t = [
      turno({ id: 1, horaInicio: '2026-12-07T12:00:00Z', horaFin: '2026-12-07T14:00:00Z', horas: 2, estado: 'cerrado' }),
      turno({ id: 2, horaInicio: '2026-12-07T15:00:00Z' }),
    ];
    render(<GanttTurnos fecha="2026-12-07" esHoy ahora={ahora} operarios={operarios} turnos={t} />);
    expect(screen.getByText(/07:00 · 3 h 17 min · 2 turnos/)).toBeInTheDocument();
  });
  it('en otro día no dibuja la línea de ahora ni dice "todavía"', () => {
    render(<GanttTurnos fecha="2026-12-05" esHoy={false} ahora={ahora} operarios={operarios} turnos={[]} />);
    expect(screen.getAllByText('Sin turno ese día')).toHaveLength(2);
    expect(screen.queryByText(/Ahora,/)).toBeNull();
  });
});