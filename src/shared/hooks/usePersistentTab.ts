import { useState, useEffect } from 'react'

export function usePersistentTab<T extends string>(key: string, defaultValue: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const saved = localStorage.getItem(key) as T | null
      return saved ?? defaultValue
    } catch {
      return defaultValue
    }
  })

  useEffect(() => {
    try {
      localStorage.setItem(key, value)
    } catch {
      console.debug('[usePersistentTab] localStorage no disponible')
    }
  }, [key, value])

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        try {
          const latest = localStorage.getItem(key) as T | null
          if (latest && latest !== value) setValue(latest)
        } catch {
          console.debug('[usePersistentTab] no se pudo leer al volver')
        }
      }
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [key, value])

  return [value, setValue] as const
}

export function useScrollRestoration(key: string) {
  useEffect(() => {
    let ticking = false
    const save = () => {
      if (ticking) return
      ticking = true
      window.requestAnimationFrame(() => {
        try {
          sessionStorage.setItem(key, String(window.scrollY))
        } catch {
          console.debug('[scroll] no se pudo guardar')
        }
        ticking = false
      })
    }
    window.addEventListener('scroll', save, { passive: true })
    try {
      const y = sessionStorage.getItem(key)
      if (y) window.scrollTo(0, Number(y))
    } catch {
      console.debug('[scroll] no se pudo restaurar')
    }
    return () => window.removeEventListener('scroll', save)
  }, [key])
}
