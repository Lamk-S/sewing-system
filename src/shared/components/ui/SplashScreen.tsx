import { useState } from 'react'
import { Loader2, Factory } from 'lucide-react'

export function SplashScreen({ message = 'Iniciando sistema...' }: { message?: string }) {
  const [imgFailed, setImgFailed] = useState(false)

  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="fixed inset-0 z-50 bg-[#F8FAFC] flex flex-col items-center justify-center p-6"
    >
      <div className="absolute top-0 left-0 right-0 h-1 bg-[#1E3A5F]" aria-hidden="true" />

      <div className="flex flex-col items-center text-center">
        <div className="relative">
          <div className="w-14 h-14 rounded-xl bg-[#1E3A5F] text-white flex items-center justify-center shadow-sm ring-1 ring-[#1E3A5F]/10">
            {imgFailed ? (
              <Factory size={24} aria-hidden="true" />
            ) : (
              <img
                src="/favicon.svg"
                alt="LamkSew"
                width={28}
                height={28}
                className="w-7 h-7 object-contain"
                onError={() => setImgFailed(true)}
              />
            )}
          </div>
          <span className="absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full bg-white border border-slate-200 flex items-center justify-center shadow-sm">
            <span className="w-2 h-2 rounded-full bg-emerald-500 motion-safe:animate-pulse" aria-hidden="true" />
          </span>
        </div>

        <h1 className="mt-4 text-[22px] font-bold tracking-tight text-[#0F172A] leading-none">LamkSew</h1>
        <p className="mt-1.5 text-[11px] font-semibold tracking-[0.14em] uppercase text-[#1E3A5F]/70">
          Sistema de Producción y Destajo
        </p>

        <div className="mt-8 inline-flex items-center gap-2.5 px-4 py-2.5 rounded-full bg-white border border-slate-200 shadow-sm min-h-11">
          <Loader2 className="w-4 h-4 text-[#1E3A5F] motion-safe:animate-spin shrink-0" aria-hidden="true" />
          <p className="text-[13px] font-medium text-slate-700 leading-none">{message}</p>
        </div>

        <p className="mt-3 text-[11px] text-slate-500">Operación offline-first • Sincronización segura</p>
      </div>

      <p className="absolute bottom-6 text-[11px] text-slate-400 tracking-wide">
        © 2026 LamkSew • Sistema operativo para taller
      </p>
    </div>
  )
}
