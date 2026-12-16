import { describe, it, expect, vi, beforeEach, type Mock } from 'vitest'
import { render, screen, waitFor, act, fireEvent } from '@testing-library/react'
import type { Session } from '@supabase/supabase-js'
import { AuthProvider } from '../AuthProvider'
import { useAuth } from '../useAuth'
import { supabase } from '../../lib/supabase'

type Respuesta = { data: unknown; error: unknown }

const h = vi.hoisted(() => ({
  listener: null as ((evento: string, sesion: unknown) => void) | null,
  enListener: false,
  llamadasEnListener: 0,
  perfilLlamadas: 0,
  perfil: (): Respuesta => ({ data: null, error: null }),
  getSession: (): Promise<unknown> => Promise.resolve({ data: { session: null }, error: null }),
  signOut: vi.fn((): Promise<unknown> => Promise.resolve({ error: null })),
}))

// src/test/setup.ts ya simula '../shared/lib/supabase'; aquí se le dan los comportamientos de cada caso.
const sb = supabase as unknown as {
  auth: { onAuthStateChange: Mock; getSession: Mock; signOut: Mock }
  from: Mock
}

function prepararSupabase() {
  sb.auth.onAuthStateChange.mockImplementation((cb: (e: string, s: unknown) => void) => {
    h.listener = cb
    return { data: { subscription: { unsubscribe: vi.fn() } } }
  })
  sb.auth.getSession.mockImplementation(() => h.getSession())
  sb.auth.signOut.mockImplementation((...args: unknown[]) => (h.signOut as (...a: unknown[]) => Promise<unknown>)(...args))
  sb.from.mockImplementation(() => ({
    select: () => ({
      eq: () => ({
        maybeSingle: () => {
          h.perfilLlamadas += 1
          if (h.enListener) h.llamadasEnListener += 1
          return Promise.resolve(h.perfil())
        },
      }),
    }),
  }))
}

const sesion = (id = 'u1') => ({ user: { id }, access_token: 't' }) as unknown as Session
const PERFIL_ADMIN = { id: 'u1', nombres: 'Melvin', apellidos: 'López', email: 'a@t.com', rol: 'admin' }
const ERROR_RED = { message: 'TypeError: Failed to fetch', code: '' }

function emitir(evento: string, s: Session | null) {
  h.enListener = true
  try { h.listener?.(evento, s) } finally { h.enListener = false }
}

function Sonda() {
  const a = useAuth()
  return (
    <div>
      <span data-testid="estado">{`${a.loading}|${a.role}|${a.profileError}`}</span>
      <button onClick={a.retryProfile}>reintentar</button>
      <button onClick={() => { void a.signOut() }}>salir</button>
    </div>
  )
}
const estado = () => screen.getByTestId('estado').textContent
const montar = () => render(<AuthProvider><Sonda /></AuthProvider>)

beforeEach(() => {
  prepararSupabase()
  localStorage.clear()
  h.listener = null
  h.llamadasEnListener = 0
  h.perfilLlamadas = 0
  h.perfil = () => ({ data: PERFIL_ADMIN, error: null })
  h.getSession = () => Promise.resolve({ data: { session: null }, error: null })
  h.signOut.mockReset()
  h.signOut.mockResolvedValue({ error: null })
})

describe('AuthProvider', () => {
  it('sin sesión deja de cargar y no hay rol', async () => {
    montar()
    await waitFor(() => expect(estado()).toBe('false|null|false'))
  })

  it('al iniciar sesión carga el perfil y NO consulta a Supabase dentro del callback de auth', async () => {
    montar()
    await waitFor(() => expect(estado()).toBe('false|null|false'))
    act(() => emitir('SIGNED_IN', sesion()))
    expect(estado()).toBe('true|null|false') // cargando desde el primer instante: Login no redirige con rol vacío
    expect(h.llamadasEnListener).toBe(0)
    await waitFor(() => expect(estado()).toBe('false|admin|false'))
    expect(h.perfilLlamadas).toBe(1)
  })

  it('renovar el token no vuelve a pedir el perfil ni muestra cargando', async () => {
    montar()
    act(() => emitir('SIGNED_IN', sesion()))
    await waitFor(() => expect(estado()).toBe('false|admin|false'))
    act(() => emitir('TOKEN_REFRESHED', sesion()))
    expect(estado()).toBe('false|admin|false')
    expect(h.perfilLlamadas).toBe(1)
  })

  it('getSession y el evento inicial con la misma sesión piden el perfil una sola vez', async () => {
    h.getSession = () => Promise.resolve({ data: { session: sesion() }, error: null })
    montar()
    act(() => emitir('INITIAL_SESSION', sesion()))
    await waitFor(() => expect(estado()).toBe('false|admin|false'))
    expect(h.perfilLlamadas).toBe(1)
  })

  it('si el evento inicial no llega, getSession aporta la sesión', async () => {
    h.getSession = () => Promise.resolve({ data: { session: sesion() }, error: null })
    montar()
    await waitFor(() => expect(estado()).toBe('false|admin|false'))
  })

  it('un evento que llega antes que getSession no es pisado por su respuesta vieja', async () => {
    let resolver: (v: unknown) => void = () => {}
    h.getSession = () => new Promise((r) => { resolver = r })
    montar()
    act(() => emitir('SIGNED_IN', sesion()))
    await waitFor(() => expect(estado()).toBe('false|admin|false'))
    await act(async () => { resolver({ data: { session: null }, error: null }) })
    expect(estado()).toBe('false|admin|false')
  })

  it('si getSession falla no se queda cargando para siempre', async () => {
    h.getSession = () => Promise.reject(new Error('boom'))
    montar()
    await waitFor(() => expect(estado()).toBe('false|null|false'))
  })

  it('sin red usa la copia local del perfil', async () => {
    localStorage.setItem('lamksew.perfil', JSON.stringify({ ...PERFIL_ADMIN, rol: 'trabajador' }))
    h.perfil = () => ({ data: null, error: ERROR_RED })
    montar()
    act(() => emitir('SIGNED_IN', sesion()))
    await waitFor(() => expect(estado()).toBe('false|trabajador|false'))
  })

  it('sin red y sin copia local muestra error de perfil y Reintentar lo resuelve', async () => {
    h.perfil = () => ({ data: null, error: ERROR_RED })
    montar()
    act(() => emitir('SIGNED_IN', sesion()))
    await waitFor(() => expect(estado()).toBe('false|null|true'))
    h.perfil = () => ({ data: PERFIL_ADMIN, error: null })
    fireEvent.click(screen.getByText('reintentar'))
    await waitFor(() => expect(estado()).toBe('false|admin|false'))
  })

  it('un perfil inexistente (tras 2 intentos) se informa como error, no como carga infinita', async () => {
    h.perfil = () => ({ data: null, error: null })
    montar()
    act(() => emitir('SIGNED_IN', sesion()))
    await waitFor(() => expect(estado()).toBe('false|null|true'), { timeout: 3000 })
    expect(h.perfilLlamadas).toBe(2)
  })

  it('un rol nulo en la base se trata como trabajador (el permiso mínimo)', async () => {
    h.perfil = () => ({ data: { ...PERFIL_ADMIN, rol: null }, error: null })
    montar()
    act(() => emitir('SIGNED_IN', sesion()))
    await waitFor(() => expect(estado()).toBe('false|trabajador|false'))
  })

  it('cerrar sesión limpia todo aunque el servidor falle, y usa el alcance local', async () => {
    montar()
    act(() => emitir('SIGNED_IN', sesion()))
    await waitFor(() => expect(estado()).toBe('false|admin|false'))
    expect(localStorage.getItem('lamksew.perfil')).not.toBeNull()
    h.signOut.mockRejectedValue(new Error('Failed to fetch'))
    fireEvent.click(screen.getByText('salir'))
    await waitFor(() => expect(estado()).toBe('false|null|false'))
    expect(h.signOut).toHaveBeenCalledWith({ scope: 'local' })
    expect(localStorage.getItem('lamksew.perfil')).toBeNull()
  })

  it('al entrar otro usuario se vuelve a pedir su perfil', async () => {
    montar()
    act(() => emitir('SIGNED_IN', sesion('u1')))
    await waitFor(() => expect(estado()).toBe('false|admin|false'))
    h.perfil = () => ({ data: { ...PERFIL_ADMIN, id: 'u2', rol: 'trabajador' }, error: null })
    act(() => emitir('SIGNED_IN', sesion('u2')))
    await waitFor(() => expect(estado()).toBe('false|trabajador|false'))
    expect(h.perfilLlamadas).toBe(2)
  })
})