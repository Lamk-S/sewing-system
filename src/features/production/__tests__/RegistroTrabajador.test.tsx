/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { screen, fireEvent, waitFor } from '@testing-library/react'
import { renderWithProviders } from '../../../test/test-utils'
import RegistroTrabajador from '../RegistroTrabajador'
import { db } from '../../../shared/lib/db'
import * as AuthProvider from '../../../shared/auth/AuthProvider'
import { toast } from 'sonner'
import type { Session } from '@supabase/supabase-js'

// Mock de Auth y Toast
vi.mock('../../../shared/auth/AuthProvider', async (importOriginal) => ({
  ...(await importOriginal() as object),
  useAuth: vi.fn(),
}))
vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }))

const getLocalDateString = (d: Date) =>
  d.toLocaleDateString('en-CA', { timeZone: 'America/Lima', year: 'numeric', month: '2-digit', day: '2-digit' })

const HOY = getLocalDateString(new Date())

describe('RegistroTrabajador', () => {
  beforeEach(async () => {
    await db.turnos.clear()
    await db.registros_produccion.clear()
    await db.prendas.clear()
    await db.operaciones.clear()
    vi.clearAllMocks()

    vi.mocked(AuthProvider.useAuth).mockReturnValue({
      session: { user: { id: 'worker-123' } } as unknown as Session,
      isAdmin: false,
      isAuthLoading: false,
      signOut: vi.fn(),
    } as any)
  })

  it('✓ validaciones de producción: bloquea registro si no hay turno activo', async () => {
    renderWithProviders(<RegistroTrabajador />)
    
    // Dexie resolverá vacío, el turno activo será null
    const alerta = await screen.findByText(/Turno no iniciado/i)
    expect(alerta).toBeInTheDocument()
    
    const boton = screen.getByRole('button', { name: /Registrar Bulto/i })
    expect(boton).toBeDisabled()
  })

  it('✓ validaciones de producción: rechaza cantidades inválidas', async () => {
    // Fuerza un turno activo en IndexedDB con fecha de HOY (evita Turno desfasado)
    await db.turnos.add({
      local_id: 'turno-1', 
      trabajador_id: 'worker-123', 
      fecha: HOY,
      hora_inicio: new Date().toISOString(), 
      estado: 'abierto', 
      sync_status: 'synced'
    } as any)

    renderWithProviders(<RegistroTrabajador />)
    
    const inputCantidad = await screen.findByPlaceholderText('0')
    const form = inputCantidad.closest('form')
    
    // Simula escribir negativos
    fireEvent.change(inputCantidad, { target: { value: '-5' } })
    fireEvent.submit(form!)

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith(expect.stringContaining('válida'))
    })
  })

  it('✓ creación de registros locales y comportamiento del formulario', async () => {
    // Seed mínimo con fecha dinámica
    await db.turnos.add({
      local_id: 'turno-1',
      trabajador_id: 'worker-123',
      fecha: HOY,
      hora_inicio: new Date().toISOString(),
      estado: 'abierto',
      sync_status: 'synced'
    } as any)
    
    await db.prendas.add({ 
      id: 1, 
      codigo: 'POL-01', 
      nombre: 'Polo', 
      activo: true, 
      creado_en: new Date().toISOString()
    } as any)
    
    await db.operaciones.add({ 
      id: 1, 
      prenda_id: 1, 
      nombre: 'Basta', 
      precio_fijo: 0.10, 
      activo: true, 
      tiempo_estimado_minutos: 1,
      creado_en: new Date().toISOString()
    } as any)

    renderWithProviders(<RegistroTrabajador />)

    // Llenar formulario
    const prendaSelect = await screen.findByLabelText(/1. Prenda a trabajar/i)
    fireEvent.change(prendaSelect, { target: { value: '1' } })

    const opSelect = await screen.findByLabelText(/2. Operación realizada/i)
    fireEvent.change(opSelect, { target: { value: '1' } })

    const inputCantidad = screen.getByPlaceholderText('0') as HTMLInputElement
    fireEvent.change(inputCantidad, { target: { value: '100' } })

    const form = inputCantidad.closest('form')
    fireEvent.submit(form!)

    // Validar estado de éxito y limpieza
    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith(expect.stringContaining('guardado localmente'))
    })

    await waitFor(() => {
      // Input number vacío es null para testing-library
      expect(inputCantidad).toHaveValue(null)
    })

    // Validar que realmente se escribió en IndexedDB
    const registrosLocales = await db.registros_produccion.toArray()
    expect(registrosLocales).toHaveLength(1)
    expect(registrosLocales[0].cantidad).toBe(100)
    expect(registrosLocales[0].sync_status).toBe('pending')
  })
})
