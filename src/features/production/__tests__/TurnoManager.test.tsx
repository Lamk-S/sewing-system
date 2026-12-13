import { describe, it, expect, vi, beforeEach } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderWithProviders } from '../../../test/test-utils'
import TurnoManager from '../TurnoManager'
import { db } from '../../../shared/lib/db'
import Dexie from 'dexie'
import * as UseAuthModule from '../../../shared/auth/useAuth'
import type { Session } from '@supabase/supabase-js'
import { getLocalDateString } from '../utils/date'
import type { AuthContextValue } from '../../../shared/auth/auth-context'

vi.mock('../../../shared/auth/useAuth', () => ({
  useAuth: vi.fn(),
}))

describe('TurnoManager (Trabajador)', () => {
  beforeEach(async () => {
    try {
      db.close()
    } catch {
      // ignore
    }
    await Dexie.delete('SewingDB')
    await db.open()
    vi.clearAllMocks()
    const mockAuth = {
      session: { user: { id: 'worker-123' } } as unknown as Session,
      user: { id: 'worker-123' } as unknown as Session['user'],
      profile: { id: 'worker-123', nombres: 'Test', apellidos: 'Worker', email: 'test@taller.com', rol: 'trabajador' } as AuthContextValue['profile'],
      role: 'trabajador',
      loading: false,
      isAuthLoading: false,
      isAdmin: false,
      isTrabajador: true,
      signOut: vi.fn(),
    } as unknown as AuthContextValue
    vi.mocked(UseAuthModule.useAuth).mockReturnValue(mockAuth)
  })

  it('muestra el boton de Iniciar Turno si no hay turnos abiertos', async () => {
    renderWithProviders(<TurnoManager />)
    const btnIniciar = await screen.findByRole('button', { name: /iniciar turno/i })
    expect(btnIniciar).toBeInTheDocument()
    const statusTexts = screen.getAllByText(/Fuera de Turno/i)
    expect(statusTexts.length).toBeGreaterThanOrEqual(1)
    expect(statusTexts[0]).toBeInTheDocument()
  })

  it('muestra el boton de Finalizar Turno si ya hay un turno activo', async () => {
    const fechaHoy = getLocalDateString(new Date())
    await db.turnos.add({
      local_id: 'test-local-id',
      trabajador_id: 'worker-123',
      fecha: fechaHoy,
      hora_inicio: new Date().toISOString(),
      estado: 'abierto',
      sync_status: 'pending',
    })

    renderWithProviders(<TurnoManager />)
    const btnFinalizar = await screen.findByRole('button', { name: /^Finalizar Turno$/i })
    expect(btnFinalizar).toBeInTheDocument()

    const statusTexts = screen.getAllByText(/Estás en Turno/i)
    expect(statusTexts.length).toBeGreaterThanOrEqual(1)
  })

  it('requiere confirmación con ConfirmDialog al finalizar turno', async () => {
    const fechaHoy = getLocalDateString(new Date())
    await db.turnos.add({
      local_id: 'test-local-id-confirm',
      trabajador_id: 'worker-123',
      fecha: fechaHoy,
      hora_inicio: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
      estado: 'abierto',
      sync_status: 'pending',
    })

    const user = userEvent.setup()
    renderWithProviders(<TurnoManager />)

    const btnFinalizar = await screen.findByRole('button', { name: /^Finalizar Turno$/i })
    await user.click(btnFinalizar)

    const dialog = await screen.findByRole('dialog')
    expect(dialog).toBeInTheDocument()

    const dialogScope = within(dialog)
    const dialogTitle = dialogScope.getByRole('heading', { name: /Finalizar Turno/i })
    expect(dialogTitle).toBeInTheDocument()

    const dialogDescription = dialogScope.getByText(/¿Estás seguro de finalizar tu turno actual/i)
    expect(dialogDescription).toBeInTheDocument()

    const confirmBtn = dialogScope.getByRole('button', { name: /Finalizar Turno/i })
    await user.click(confirmBtn)

    await waitFor(async () => {
      const btnIniciar = await screen.findByRole('button', { name: /iniciar turno/i })
      expect(btnIniciar).toBeInTheDocument()
    }, { timeout: 3000 })
  })

  it('muestra hora de inicio y contador en tiempo real cuando hay turno activo', async () => {
    const fechaHoy = getLocalDateString(new Date())
    const horaInicio = new Date(Date.now() - 1000 * 65).toISOString()
    await db.turnos.add({
      local_id: 'test-time',
      trabajador_id: 'worker-123',
      fecha: fechaHoy,
      hora_inicio: horaInicio,
      estado: 'abierto',
      sync_status: 'pending',
    })

    renderWithProviders(<TurnoManager />)
    const horaInicioLabel = await screen.findByText(/Hora de inicio/i)
    expect(horaInicioLabel).toBeInTheDocument()
    const transcurridoLabel = await screen.findByText(/Transcurrido/i)
    expect(transcurridoLabel).toBeInTheDocument()
  })
})
