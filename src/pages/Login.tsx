import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { supabase } from '../shared/lib/supabase'
import { useAuth } from '../shared/auth/AuthProvider'
import { Button } from '../shared/components/ui/button'
import { Loader2, AlertCircle, Eye, EyeOff, ShieldCheck, Factory, Lock } from 'lucide-react'

export default function Login() {
  const { session, isAdmin, isAuthLoading } = useAuth()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  if (isAuthLoading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#1E3A5F]" aria-label="Cargando sesión" />
      </div>
    )
  }

  if (session) {
    return <Navigate to={isAdmin ? '/admin' : '/produccion'} replace />
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!navigator.onLine) {
      setErrorMsg('Sin conexión. Necesitas internet para iniciar sesión por primera vez.')
      return
    }

    setIsSubmitting(true)
    setErrorMsg(null)

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      })
      if (error) throw error
    } catch (err) {
      const message = err instanceof Error ? err.message : ''
      if (message === 'Invalid login credentials') {
        setErrorMsg('Credenciales inválidas. Verifica tu correo y contraseña.')
      } else if (
        message.includes('Failed to fetch') ||
        message.includes('NetworkError') ||
        !navigator.onLine
      ) {
        setErrorMsg('No se pudo conectar con el servidor. Verifica tu conexión a internet.')
      } else {
        setErrorMsg('Error del servidor. Intenta nuevamente en unos momentos.')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4">
      <div className="w-full max-w-105">
        {/* Identidad LamkSew - institucional, sobria */}
        <div className="mb-7">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-[#1E3A5F] text-white flex items-center justify-center shadow-sm shrink-0">
              <Factory size={22} aria-hidden="true" />
            </div>
            <div className="min-w-0 pt-0.5">
              <div className="flex items-baseline gap-2">
                <h1 className="text-[22px] font-bold tracking-tight text-[#0F172A] leading-none">LamkSew</h1>
                <span className="text-[10px] font-semibold tracking-widest px-1.5 py-0.5 rounded bg-[#1E3A5F]/10 text-[#1E3A5F] border border-[#1E3A5F]/10">
                  TALLER
                </span>
              </div>
              <p className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[#1E3A5F]/70 mt-1">
                Sistema de Producción y Destajo
              </p>
            </div>
          </div>

          <div className="mt-5 flex gap-3">
            <div className="w-0.5 bg-[#1E3A5F]/15 rounded-full shrink-0" aria-hidden="true" />
            <p className="text-[13px] leading-[1.65] text-slate-600">
              Control operativo <span className="font-medium text-[#0F172A]">offline-first</span> para taller de confección.
              Registro rápido, cálculo de destajo y sincronización segura.
            </p>
          </div>
        </div>

        {/* Card Acceso */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="h-1 w-full bg-[#1E3A5F]" aria-hidden="true" />
          <div className="p-6 sm:p-7">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#F8FAFC] border border-slate-200 flex items-center justify-center text-[#1E3A5F]">
                  <ShieldCheck size={16} aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-[14px] font-semibold text-[#0F172A] leading-none">Acceso al Sistema</h2>
                  <p className="text-[11px] text-slate-500 mt-1">Credenciales de operario</p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 text-[10px] text-slate-500">
                <Lock size={12} aria-hidden="true" />
                <span className="font-medium">Offline-First</span>
              </div>
            </div>

            {errorMsg && (
              <div
                role="alert"
                aria-live="assertive"
                className="mb-5 rounded-xl border bg-red-50 border-red-200 px-3.5 py-3 flex gap-2.5 text-red-800"
              >
                <AlertCircle size={18} className="shrink-0 mt-0.5" aria-hidden="true" />
                <p className="text-[13px] font-medium leading-snug">{errorMsg}</p>
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-4" noValidate>
              <div className="space-y-1.5">
                <label htmlFor="email" className="text-[13px] font-semibold text-[#0F172A]">
                  Correo Electrónico
                </label>
                <input
                  id="email"
                  data-testid="emailInput"
                  type="email"
                  required
                  disabled={isSubmitting}
                  autoComplete="email"
                  inputMode="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="operario@lamksew.com"
                  className="w-full min-h-12 px-3.5 bg-white border border-slate-300 rounded-xl text-[#0F172A] text-[14px] placeholder:text-slate-400 focus:ring-2 focus:ring-[#1E3A5F] focus:border-[#1E3A5F] outline-none transition disabled:opacity-50 disabled:bg-slate-50"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="password" className="text-[13px] font-semibold text-[#0F172A]">
                  Contraseña
                </label>
                <div className="relative">
                  <input
                    id="password"
                    data-testid="passwordInput"
                    type={showPassword ? 'text' : 'password'}
                    required
                    disabled={isSubmitting}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full min-h-12 px-3.5 pr-11 bg-white border border-slate-300 rounded-xl text-[#0F172A] text-[14px] placeholder:text-slate-400 focus:ring-2 focus:ring-[#1E3A5F] focus:border-[#1E3A5F] outline-none transition disabled:opacity-50 disabled:bg-slate-50"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Ocultar clave' : 'Mostrar clave'}
                    title={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                    aria-pressed={showPassword}
                    data-testid="togglePassword"
                    className="absolute right-1 top-1 bottom-1 w-11 min-h-11 flex items-center justify-center rounded-lg text-slate-500 hover:text-[#0F172A] hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-[#1E3A5F] focus-visible:ring-offset-0 outline-none transition"
                  >
                    {showPassword ? (
                      <EyeOff size={18} aria-hidden="true" />
                    ) : (
                      <Eye size={18} aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <Button
                type="submit"
                disabled={isSubmitting || !email.trim() || !password}
                className="w-full min-h-12 mt-1 text-[14px] font-semibold bg-[#1E3A5F] hover:bg-[#1E3A5F]/90 text-white shadow-sm focus-visible:ring-2 focus-visible:ring-[#1E3A5F] focus-visible:ring-offset-2 disabled:opacity-50"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-5 h-5 mr-2 animate-spin" aria-hidden="true" />
                    Validando...
                  </>
                ) : (
                  'Iniciar Sesión'
                )}
              </Button>

              <p className="text-[11px] text-center text-slate-500 pt-1 leading-snug">
                Acceso offline disponible después del primer inicio de sesión. Tus bultos se guardan localmente.
              </p>
            </form>
          </div>
        </div>

        <p className="text-[11px] text-center text-slate-400 mt-6">© 2026 LamkSew • Sistema operativo para taller</p>
      </div>
    </main>
  )
}
