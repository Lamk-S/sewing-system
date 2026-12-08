import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { supabase } from '../shared/lib/supabase'
import { useAuth } from '../shared/auth/AuthProvider'
import { Loader2, AlertCircle, Lock } from 'lucide-react'

export default function Login() {
  const { session, isAdmin, isAuthLoading } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  if (isAuthLoading) {
    return (
      <div className="min-h-screen bg-[#F9F5EF] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#1E3A5F]" />
      </div>
    )
  }
  if (session) return <Navigate to={isAdmin ? '/admin' : '/produccion'} replace />

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!navigator.onLine) {
      setErrorMsg('Sin conexión. Necesitas internet para iniciar sesión por primera vez.')
      return
    }
    setIsSubmitting(true)
    setErrorMsg(null)
    try {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
      if (error) throw error
    } catch (err) {
      const message = err instanceof Error ? err.message : ''
      if (message === 'Invalid login credentials') setErrorMsg('Credenciales inválidas. Verifica tu correo y contraseña.')
      else if (message.includes('Failed to fetch') || message.includes('NetworkError') || !navigator.onLine) setErrorMsg('No se pudo conectar con el servidor. Verifica tu conexión a internet.')
      else setErrorMsg('Error del servidor. Intenta nuevamente en unos momentos.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="min-h-screen bg-[#F9F5EF] text-[#0F172A] selection:bg-[#1E3A5F]/10">
      <div className="min-h-screen lg:grid lg:grid-cols-[1.08fr_0.92fr]">
        <section className="hidden lg:flex flex-col justify-between bg-[#F0E9DF] border-r border-[#E6DDD0] px-16 py-12">
          <div>
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-[#1E3A5F] rounded-lg flex items-center justify-center relative overflow-hidden">
                <span className="text-white font-black text-[18px] tracking-tighter">L</span>
                <span className="absolute right-1.25 top-1.5 w-1.25 h-1.25 bg-[#FACC15] rounded-full" />
                <span className="absolute right-1.25 bottom-1.5 w-1.25 h-1.25 bg-[#FACC15] rounded-full" />
              </div>
              <span className="text-[21px] font-bold tracking-tight">LamkSew</span>
            </div>
            <div className="mt-18">
              <h1 className="text-[54px] font-extrabold leading-[0.9] tracking-[-0.03em]">Entra a tu<br/>jornada</h1>
              <p className="mt-5 text-[17px] leading-normal text-[#5C667A] max-w-104">Registra tus bultos y mira lo que llevas ganado. Sistema offline-first para taller.</p>
            </div>
            <div className="mt-12 grid gap-3">
              <div className="flex items-center gap-3 text-sm"><div className="w-8 h-8 rounded-full bg-white border border-[#E6DDD0] flex items-center justify-center">◍</div><span>Guardado local primero, sin perder producción</span></div>
              <div className="flex items-center gap-3 text-sm"><div className="w-8 h-8 rounded-full bg-white border border-[#E6DDD0] flex items-center justify-center">↗</div><span>Sincroniza automático cuando hay señal</span></div>
              <div className="flex items-center gap-3 text-sm"><div className="w-8 h-8 rounded-full bg-white border border-[#E6DDD0] flex items-center justify-center">S/</div><span>Cálculo de destajo con tarifa congelada</span></div>
            </div>
          </div>
          <div className="text-[11px] text-[#9AA3B2] tracking-wide">© 2026 LamkSew • Taller • Offline-first</div>
        </section>

        <section className="flex flex-col min-h-screen px-6 py-8 md:px-10 md:py-12 lg:px-10 lg:py-0 lg:justify-center lg:items-center">
          <div className="w-full max-w-90 md:max-w-110 lg:max-w-95 mx-auto">
            <div className="lg:hidden">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 bg-[#1E3A5F] rounded-lg flex items-center justify-center relative overflow-hidden">
                  <span className="text-white font-black text-[16px] leading-none">L</span>
                  <span className="absolute right-1 top-1 w-1 h-1 bg-[#FACC15] rounded-full" />
                  <span className="absolute right-1 bottom-1 w-1 h-1 bg-[#FACC15] rounded-full" />
                </div>
                <span className="text-[18px] font-bold tracking-tight text-[#0F172A]">LamkSew</span>
              </div>

              <h1 className="mt-12 text-[38px] leading-[1.05] tracking-[-0.02em] font-extrabold text-[#101828]">Entra a tu jornada</h1>
              <p className="mt-3 text-[16px] leading-normal text-[#5B6B80]">Registra tus bultos y mira lo que llevas ganado.</p>
            </div>

            <div className="mt-10 lg:mt-0 bg-white rounded-2xl border border-[#E6DDD0] shadow-[0_2px_24px_rgba(0,0,0,0.04)] overflow-hidden">
              <form onSubmit={handleLogin} noValidate>
                <div className="p-6">
                  {errorMsg && (
                    <div role="alert" className="mb-6 rounded-xl border bg-red-50 border-red-200 px-3.5 py-3 flex gap-2.5 text-red-800">
                      <AlertCircle size={18} className="shrink-0 mt-0.5" />
                      <p className="text-[13px] font-medium leading-snug">{errorMsg}</p>
                    </div>
                  )}

                  <div className="space-y-6">
                    <div>
                      <label htmlFor="email" className="block text-[15px] font-bold mb-2.5 text-[#0F172A]">Correo</label>
                      <input
                        id="email"
                        data-testid="emailInput"
                        type="email"
                        required
                        autoComplete="email"
                        inputMode="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="nombre@taller.com"
                        disabled={isSubmitting}
                        className="w-full h-14 px-4 rounded-xl border border-[#1E3A5F] bg-white text-[15px] placeholder:text-[#9AA3B2] outline-none focus:border-[#1E3A5F] focus:ring-2 focus:ring-[#1E3A5F]/10 transition disabled:opacity-50"
                      />
                    </div>

                    <div>
                      <label htmlFor="password" className="block text-[15px] font-bold mb-2.5 text-[#0F172A]">Contraseña</label>
                      <div className="relative">
                        <input
                          id="password"
                          data-testid="passwordInput"
                          type={showPassword ? 'text' : 'password'}
                          required
                          autoComplete="current-password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Tu contraseña"
                          disabled={isSubmitting}
                          className="w-full h-14 pl-4 pr-24 rounded-xl border border-[#1E3A5F] bg-white text-[15px] placeholder:text-[#9AA3B2] outline-none focus:border-[#1E3A5F] focus:ring-2 focus:ring-[#1E3A5F]/10 transition disabled:opacity-50"
                        />
                        <button
                          type="button"
                          data-testid="togglePassword"
                          onClick={() => setShowPassword((v) => !v)}
                          className="absolute right-1.5 top-1.5 bottom-1.5 px-4 rounded-lg text-[14px] font-bold text-[#1E3A5F] hover:bg-[#F1F5F9] transition"
                        >
                          {showPassword ? 'Ocultar' : 'Mostrar'}
                        </button>
                      </div>
                      <p className="mt-3 text-[13px] leading-normal text-[#6B7A90]">La clave la define el administrador del taller al crear tu cuenta.</p>
                    </div>
                  </div>
                </div>

                <div className="relative h-7 flex items-center">
                  <div className="absolute -left-3.5 top-1/2 -translate-y-1/2 w-7 h-7 bg-[#F9F5EF] rounded-full border border-[#E6DDD0]" />
                  <div className="absolute -right-3.5 top-1/2 -translate-y-1/2 w-7 h-7 bg-[#F9F5EF] rounded-full border border-[#E6DDD0]" />
                  <div className="w-full border-t-2 border-dashed border-[#D1C7B7] mx-7" />
                </div>

                <div className="p-6 pt-5">
                  <button
                    type="submit"
                    disabled={isSubmitting || !email.trim() || !password}
                    className="w-full h-14 rounded-xl bg-[#1E3A5F] hover:bg-[#162D46] active:bg-[#11233A] text-white text-[16px] font-bold flex items-center justify-center gap-2.5 transition disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isSubmitting ? <Loader2 className="animate-spin" size={20} /> : <>Entrar <span className="text-[18px] font-normal">→</span></>}
                  </button>
                </div>
              </form>
            </div>

            {/* Footer offline - exacto a PNG */}
            <div className="mt-12 space-y-4">
              <div className="flex gap-3 items-start">
                <Lock size={20} className="shrink-0 mt-0.5 text-[#1E3A5F]" />
                <p className="text-[14px] leading-normal text-[#4B5A6E]">Lo que registres se guarda primero en este equipo y se envía al servidor cuando hay señal.</p>
              </div>
              <p className="text-[13px] leading-normal text-[#8A95A6]">¿No puedes entrar? Habla con el administrador del taller.</p>
            </div>
          </div>
        </section>
      </div>
    </main>
  )
}
