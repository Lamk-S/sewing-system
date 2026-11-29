import { describe, it, expect, vi, beforeEach } from 'vitest'
import { screen } from '@testing-library/react'
import { renderWithProviders } from '../../../test/test-utils'
import TurnoManager from '../TurnoManager'
import { db } from '../../../shared/lib/db'
import Dexie from 'dexie'
import * as AuthProvider from '../../../shared/auth/AuthProvider'
import type { Session } from '@supabase/supabase-js'
import { getLocalDateString } from '../utils/date'

vi.mock('../../../shared/auth/AuthProvider', async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...(actual as object),
    useAuth: vi.fn(),
  }
})

type MockAuthReturn = ReturnType<typeof AuthProvider.useAuth>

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
    vi.mocked(AuthProvider.useAuth).mockReturnValue({
      session: { user: { id: 'worker-123' } } as unknown as Session,
      isAdmin: false,
      isAuthLoading: false,
      signOut: vi.fn(),
    } as MockAuthReturn)
  })

  it('muestra el boton de Iniciar Turno si no hay turnos abiertos', async () => {
    renderWithProviders(<TurnoManager />)
    const btnIniciar = await screen.findByRole('button', { name: /iniciar turno/i })
    expect(btnIniciar).toBeInTheDocument()
    const statusText = screen.getByText(/Fuera de Turno/i)
    expect(statusText).toBeInTheDocument()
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
    const btnFinalizar = await screen.findByRole('button', { name: /finalizar turno/i })
    expect(btnFinalizar).toBeInTheDocument()
    const statusText = screen.getByText(/Estás en Turno/i)
    expect(statusText).toBeInTheDocument()
  })
})
