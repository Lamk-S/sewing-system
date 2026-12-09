import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { supabase } from '../shared/lib/supabase'
import { useAuth } from '../shared/auth/AuthProvider'
import { LamkSewLogo } from '../shared/components/ui/LamkSewLogo'
import { Loader2, AlertCircle, Lock, Database, RefreshCw, ShieldCheck, WifiOff, CheckCircle2, } from 'lucide-react'

export default function Login() {
  const { session, isAdmin, isAuthLoading } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  if (isAuthLoading) {
    return (
      <div className="min-h-screen bg-[#F6F4EE] flex items-center justify-center">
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
    <main className="min-h-screen bg-[#F6F4EE] text-[#0F172A]">
      <div className="min-h-screen lg:grid lg:grid-cols-[1.08fr_0.92fr]">
        <section className="surface-dark hidden lg:flex flex-col justify-between relative overflow-hidden bg-[#1E3A5F] text-white border-r border-[#0F2238] px-14 xl:px-20 py-12">
          <div
            className="absolute inset-0 opacity-[0.06] pointer-events-none"
            style={{
              backgroundImage:
                'linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)',
              backgroundSize: '32px 32px',
            }}
            aria-hidden="true"
          />

          <div className="relative z-10 flex items-center justify-between">
            <div className="flex items-center gap-3.5">
              <LamkSewLogo size="lg" variant="inverse" />
              <div>
                <span className="text-[22px] font-semibold tracking-tight block leading-none">
                  LamkSew
                </span>
                <span className="text-[12px] font-mono tracking-wider text-slate-300 mt-1 block">
                  SISTEMA DE DESTAJO
                </span>
              </div>
            </div>

            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#0F2238] border border-white/15 text-[13px] font-medium text-white">
              <span className="w-2 h-2 rounded-full bg-[#E3B23C]" />
              Offline-First
            </div>
          </div>

          <div className="relative z-10 my-auto py-10 max-w-xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded bg-[#E3B23C] text-[#0F172A] text-[12px] font-mono font-semibold tracking-wide mb-5">
              PLANTA DE CONFECCIÓN
            </div>

            <h2 className="text-[44px] xl:text-[50px] font-semibold leading-[1.04] tracking-[-0.025em] text-white">
              Cada bulto cuenta, incluso sin señal.
            </h2>

            <p className="mt-4 text-[16px] leading-relaxed text-slate-200 max-w-lg">
              Una sola base para dos ambientes: papel cálido para el trabajador, mesa fría para el administrador. El ticket de bulto es la unidad de la interfaz.
            </p>

            <div className="mt-10 space-y-3">
              <div className="flex items-start gap-3.5 p-4 rounded-xl bg-[#0F2238]/70 border border-white/15">
                <Database size={20} strokeWidth={2} className="text-[#E3B23C] shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-[15px] font-bold text-white">En este equipo primero</h3>
                  <p className="text-[13px] text-slate-300 mt-0.5 leading-relaxed">
                    Tus registros se guardan localmente en IndexedDB sin detener el ritmo de producción.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 p-4 rounded-xl bg-[#0F2238]/70 border border-white/15">
                <RefreshCw size={20} strokeWidth={2} className="text-[#E3B23C] shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-[15px] font-bold text-white">Sincronización idempotente</h3>
                  <p className="text-[13px] text-slate-300 mt-0.5 leading-relaxed">
                    Al detectar señal, los bultos pendientes se envían automáticamente al servidor sin duplicados.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 p-4 rounded-xl bg-[#0F2238]/70 border border-white/15">
                <ShieldCheck size={20} strokeWidth={2} className="text-[#E3B23C] shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-[15px] font-bold text-white">Tarifa congelada por operación</h3>
                  <p className="text-[13px] text-slate-300 mt-0.5 leading-relaxed">
                    El precio fijo aplicado queda registrado en cada bulto para liquidaciones exactas.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="relative z-10 flex items-center justify-between pt-6 border-t border-white/15 text-[13px] text-slate-300">
            <span>© 2026 LamkSew • Taller</span>
          </div>
        </section>

        <section className="flex flex-col min-h-screen px-6 py-8 md:px-12 md:py-12 lg:px-12 lg:py-10 justify-between lg:justify-center items-center">
          <div className="hidden md:flex lg:hidden w-full max-w-xl items-center justify-between pb-6 border-b border-[#D6D1C2]">
            <div className="flex items-center gap-3">
              <LamkSewLogo size="md" />
              <div>
                <span className="text-[18px] font-bold tracking-tight text-[#0F172A] block leading-none">
                  LamkSew
                </span>
                <span className="text-[12px] text-[#5A6478] mt-1 block">
                  Control de Producción y Destajo
                </span>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-dashed border-[#D6D1C2] text-[13px] font-medium text-[#475569]">
              <WifiOff size={15} strokeWidth={2} />
              En este equipo
            </span>
          </div>

          <div className="w-full max-w-90 md:max-w-xl lg:max-w-110 mx-auto my-auto md:my-8 lg:my-auto">
            <div className="md:hidden">
              <div className="flex items-center gap-2.5">
                <LamkSewLogo size="sm" />
                <span className="text-[18px] font-bold tracking-tight text-[#0F172A]">LamkSew</span>
              </div>

              <h1 className="mt-12 text-[38px] leading-[1.05] tracking-[-0.02em] font-semibold text-[#0F172A]">
                Entra a tu jornada
              </h1>
              <p className="mt-3 text-[16px] leading-normal text-[#475569]">
                Registra tus bultos y mira lo que llevas ganado.
              </p>
            </div>

            <div className="hidden md:block mb-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-[#F0F4F9] border border-[#D6D1C2] text-[#1E3A5F] text-[13px] font-medium mb-3">
                <CheckCircle2 size={15} strokeWidth={2} />
                Acceso Operarios y Administración
              </div>
              <h1 className="text-[36px] lg:text-[34px] leading-[1.08] tracking-[-0.02em] font-semibold text-[#0F172A]">
                Entra a tu jornada
              </h1>
              <p className="mt-2 text-[15px] leading-relaxed text-[#475569]">
                Ingresa tus credenciales para registrar bultos o gestionar la planilla del taller.
              </p>
            </div>

            <div className="mt-10 md:mt-0 bg-white rounded-xl border border-[#D6D1C2] overflow-hidden">
              <div className="hidden md:flex items-center justify-between px-7 py-2.5 bg-[#F6F4EE]/60 border-b border-[#D6D1C2] text-[12px] font-mono text-[#5A6478]">
                <span>TICKET DE ACCESO • JORNADA</span>
                <span className="text-[#0F172A] font-semibold">AMERICA / LIMA</span>
              </div>

              <form onSubmit={handleLogin} noValidate>
                {/* Cuerpo del ticket */}
                <div className="p-6 md:p-7">
                  {errorMsg && (
                    <div
                      role="alert"
                      className="mb-6 rounded-lg border border-dashed border-red-400 bg-red-50 px-3.5 py-3 flex gap-2.5 text-red-800"
                    >
                      <AlertCircle size={18} strokeWidth={2} className="shrink-0 mt-0.5" />
                      <p className="text-[13px] font-medium leading-snug">{errorMsg}</p>
                    </div>
                  )}

                  <div className="space-y-5">
                    <div>
                      <label
                        htmlFor="email"
                        className="block text-[15px] font-bold mb-2 text-[#0F172A]"
                      >
                        Correo
                      </label>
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
                        className="w-full h-12 md:h-12 px-3.5 rounded-lg border border-[#1E3A5F] bg-white text-[16px] md:text-[15px] text-[#0F172A] placeholder:text-[#5A6478]/60 outline-none focus:border-[#2B4F7E] focus:ring-[3px] focus:ring-[#2B4F7E]/25 focus:ring-offset-2 transition-[border-color,box-shadow] duration-150 motion-reduce:transition-none disabled:opacity-50"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="password"
                        className="block text-[15px] font-bold mb-2 text-[#0F172A]"
                      >
                        Contraseña
                      </label>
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
                          className="w-full h-12 md:h-12 pl-3.5 pr-24 rounded-lg border border-[#1E3A5F] bg-white text-[16px] md:text-[15px] text-[#0F172A] placeholder:text-[#5A6478]/60 outline-none focus:border-[#2B4F7E] focus:ring-[3px] focus:ring-[#2B4F7E]/25 focus:ring-offset-2 transition-[border-color,box-shadow] duration-150 motion-reduce:transition-none disabled:opacity-50"
                        />
                        <button
                          type="button"
                          data-testid="togglePassword"
                          onClick={() => setShowPassword((v) => !v)}
                          className="select-none absolute right-1.5 top-1.5 bottom-1.5 px-3.5 rounded-md text-[14px] font-bold text-[#1E3A5F] hover:bg-[#F0F4F9] focus:outline-none focus:ring-[3px] focus:ring-[#2B4F7E]/25 transition-colors duration-150 motion-reduce:transition-none"
                        >
                          {showPassword ? 'Ocultar' : 'Mostrar'}
                        </button>
                      </div>
                      <p className="mt-2.5 text-[13px] leading-normal text-[#5A6478]">
                        La clave la define el administrador del taller al crear tu cuenta.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Perforación que separa el cuerpo del talón */}
                <div className="relative h-7 flex items-center">
                  <div className="absolute -left-3.5 top-1/2 -translate-y-1/2 w-7 h-7 bg-[#F6F4EE] rounded-full border border-[#D6D1C2]" />
                  <div className="absolute -right-3.5 top-1/2 -translate-y-1/2 w-7 h-7 bg-[#F6F4EE] rounded-full border border-[#D6D1C2]" />
                  <div className="w-full border-t-2 border-dashed border-[#D6D1C2] mx-7" />
                </div>

                {/* Talón del ticket: acción principal */}
                <div className="p-6 pt-4 md:px-7 md:pb-7">
                  <button
                    type="submit"
                    disabled={isSubmitting || !email.trim() || !password}
                    className="select-none w-full h-12 rounded-lg bg-[#1E3A5F] hover:bg-[#2B4F7E] active:bg-[#0F2238] text-white text-[16px] font-semibold flex items-center justify-center gap-2.5 focus:outline-none focus:ring-[3px] focus:ring-[#2B4F7E]/30 focus:ring-offset-2 transition-colors duration-150 motion-reduce:transition-none disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                  >
                    {isSubmitting ? (
                      <Loader2 className="animate-spin" size={20} strokeWidth={2} />
                    ) : (
                      <>
                        Entrar <span className="text-[18px] font-normal">→</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>

            <div className="mt-10 space-y-4 md:hidden">
              <div className="flex gap-3 items-start">
                <Lock size={20} strokeWidth={2} className="shrink-0 mt-0.5 text-[#1E3A5F]" />
                <p className="text-[14px] leading-normal text-[#475569]">
                  Lo que registres se guarda primero en este equipo y se envía al servidor cuando hay señal.
                </p>
              </div>
              <p className="text-[13px] leading-normal text-[#5A6478]">
                ¿No puedes entrar? Habla con el administrador del taller.
              </p>
            </div>

            <div className="hidden md:block mt-6 space-y-3">
              <div className="flex items-start gap-3 p-3.5 rounded-xl bg-white border border-dashed border-[#D6D1C2]">
                <Lock size={18} strokeWidth={2} className="shrink-0 mt-0.5 text-[#1E3A5F]" />
                <p className="text-[13px] leading-relaxed text-[#475569]">
                  <strong className="text-[#0F172A] font-semibold">En este equipo:</strong> Lo que registres se guarda primero localmente y se envía al servidor cuando haya señal.
                </p>
              </div>
              <p className="text-[13px] text-center text-[#5A6478]">
                ¿No puedes entrar? Habla con el administrador del taller.
              </p>
            </div>
          </div>

          <div className="hidden md:flex lg:hidden w-full max-w-xl items-center justify-between pt-6 border-t border-[#D6D1C2] text-[13px] text-[#5A6478]">
            <span>© 2026 LamkSew • Taller</span>
            <span>IndexedDB Local • Sincronización Segura</span>
          </div>
        </section>
      </div>
    </main>
  )
}