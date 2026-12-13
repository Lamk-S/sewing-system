import { describe, it, expect, vi, beforeEach } from 'vitest'
import { screen, fireEvent, waitFor } from '@testing-library/react'
import { renderWithProviders } from '../../../test/test-utils'
import RegistroTrabajador from '../RegistroTrabajador'
import { db } from '../../../shared/lib/db'
import Dexie from 'dexie'
import * as UseAuthModule from '../../../shared/auth/useAuth'
import { toast } from 'sonner'
import type { Session } from '@supabase/supabase-js'
import { getLocalDateString } from '../utils/date'
import type { Database } from '../../../types/supabase'
import type { AuthContextValue } from '../../../shared/auth/auth-context'

type PrendaRow = Database['public']['Tables']['prendas']['Row']
type OperacionRow = Database['public']['Tables']['operaciones']['Row']
type ColorRow = Database['public']['Tables']['colores']['Row']

vi.mock('../../../shared/auth/useAuth', () => ({
  useAuth: vi.fn(),
}))
vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }))

const HOY = getLocalDateString(new Date())

describe('RegistroTrabajador', () => {
  beforeEach(async () => {
    try { db.close() } catch { /* ignore */ }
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

  it('bloquea registro si no hay turno activo', async () => {
    renderWithProviders(<RegistroTrabajador />)
    const alerta = await screen.findByText(/Turno no iniciado/i)
    expect(alerta).toBeInTheDocument()
    const boton = screen.getByRole('button', { name: /Registrar Bulto/i })
    expect(boton).toBeDisabled()
  })

  it('rechaza cantidades invalidas', async () => {
    await db.turnos.add({ local_id: 'turno-1', trabajador_id: 'worker-123', fecha: HOY, hora_inicio: new Date().toISOString(), estado: 'abierto', sync_status: 'synced' })
    renderWithProviders(<RegistroTrabajador />)
    const inputCantidad = await screen.findByTestId('cantidadInput') as HTMLInputElement
    const form = inputCantidad.closest('form')!
    fireEvent.change(inputCantidad, { target: { value: '-5' } })
    fireEvent.submit(form)
    await waitFor(() => { expect(toast.error).toHaveBeenCalledWith(expect.stringContaining('válida')) })
  })

  it('valida operacionId y colorId explícitamente', async () => {
    await db.turnos.add({ local_id: 'turno-1', trabajador_id: 'worker-123', fecha: HOY, hora_inicio: new Date().toISOString(), estado: 'abierto', sync_status: 'synced' })
    await db.prendas.add({ id: 1, codigo: 'POL-01', nombre: 'Polo', activo: true, creado_en: new Date().toISOString() } as PrendaRow)
    renderWithProviders(<RegistroTrabajador />)
    const prendaSelect = await screen.findByTestId('prendaSelect') as HTMLSelectElement

    await waitFor(() => {
      const opt = prendaSelect.querySelector('option[value="1"]')
      expect(opt).toBeInTheDocument()
    })

    fireEvent.change(prendaSelect, { target: { value: '1' } })

    await waitFor(() => {
      expect(prendaSelect.value).toBe('1')
    })

    const cantidad = screen.getByTestId('cantidadInput') as HTMLInputElement
    fireEvent.change(cantidad, { target: { value: '10' } })
    const form = cantidad.closest('form')!
    fireEvent.submit(form)
    await waitFor(() => { expect(toast.error).toHaveBeenCalledWith(expect.stringContaining('operación válida')) })
  })

  it('creacion de registros locales y comportamiento del formulario', async () => {
    await db.turnos.add({ local_id: 'turno-1', trabajador_id: 'worker-123', fecha: HOY, hora_inicio: new Date().toISOString(), estado: 'abierto', sync_status: 'synced' })
    await db.prendas.add({ id: 1, codigo: 'POL-01', nombre: 'Polo', activo: true, creado_en: new Date().toISOString() } as PrendaRow)
    await db.operaciones.add({ id: 1, prenda_id: 1, nombre: 'Basta', precio_fijo: 0.1, activo: true, tiempo_estimado_minutos: 1, creado_en: new Date().toISOString() } as OperacionRow)
    await db.colores.add({ id: 1, nombre: 'Blanco', codigo_hex: '#FFFFFF', activo: true, creado_en: new Date().toISOString() } as ColorRow)

    renderWithProviders(<RegistroTrabajador />)

    const prendaSelect = await screen.findByTestId('prendaSelect') as HTMLSelectElement
    await waitFor(() => {
      expect(prendaSelect.querySelector('option[value="1"]')).toBeInTheDocument()
    })
    fireEvent.change(prendaSelect, { target: { value: '1' } })
    await waitFor(() => expect(prendaSelect.value).toBe('1'))

    const opSelect = await screen.findByTestId('operacionSelect') as HTMLSelectElement
    await waitFor(() => {
      expect(opSelect.querySelector('option[value="1"]')).toBeInTheDocument()
    })
    fireEvent.change(opSelect, { target: { value: '1' } })
    await waitFor(() => expect(opSelect.value).toBe('1'))

    const colorSelect = await screen.findByTestId('colorSelect') as HTMLSelectElement
    await waitFor(() => {
      expect(colorSelect.querySelector('option[value="1"]')).toBeInTheDocument()
    })
    fireEvent.change(colorSelect, { target: { value: '1' } })
    await waitFor(() => expect(colorSelect.value).toBe('1'))

    const inputCantidad = screen.getByTestId('cantidadInput') as HTMLInputElement
    fireEvent.change(inputCantidad, { target: { value: '100' } })
    const form = inputCantidad.closest('form')!
    fireEvent.submit(form)

    await waitFor(() => { expect(toast.success).toHaveBeenCalledWith(expect.stringContaining('guardado localmente')) })
    await waitFor(() => { expect(inputCantidad).toHaveValue(null) })

    const registrosLocales = await db.registros_produccion.toArray()
    expect(registrosLocales).toHaveLength(1)
    expect(registrosLocales[0].cantidad).toBe(100)
    expect(registrosLocales[0].operacion_id).toBe(1)
    expect(registrosLocales[0].color_id).toBe(1)
    expect(registrosLocales[0].sync_status).toBe('pending')
  })
})
