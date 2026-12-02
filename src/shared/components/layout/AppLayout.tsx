import { useAuth } from '../../auth/AuthProvider'
import { Link, useLocation, Outlet } from 'react-router-dom'
import { Button } from '../ui/button'
import { LogOut, Home, Clock, History, BarChart3, Users, RefreshCw, WifiOff, CloudUpload } from 'lucide-react'
import { cn } from '../../lib/utils'
import { useSyncCatalogs } from '../../hooks/useSyncCatalogs'
import Footer from '../Footer'
import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../lib/db'
import { Badge } from '../ui/badge'

export default function AppLayout() {
  const { signOut, isAdmin, session } = useAuth()
  const location = useLocation()
  const { isSyncing, triggerSync } = useSyncCatalogs()
  const [isOnline, setIsOnline] = useState<boolean>(() => (typeof navigator !== 'undefined' ? navigator.onLine : true))

  useEffect(() => {
    const handleOnline = () => setIsOnline(true)
    const handleOffline = () => setIsOnline(false)
    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)
    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  useEffect(() => {
    if (session && !isAdmin && isOnline) {
      triggerSync(true)
    }
  }, [session, isAdmin, isOnline, triggerSync])

  const pendingCount = useLiveQuery(async () => {
    if (!session || isAdmin) return 0
    const [regs, turnos] = await Promise.all([
      db.registros_produccion.where('sync_status').equals('pending').count(),
      db.turnos.where('sync_status').equals('pending').count(),
    ])
    return regs + turnos
  }, [session, isAdmin, isOnline])

  const navItems = isAdmin
    ? [
        { path: '/admin', label: 'Panel de Control', icon: Users },
        { path: '/turnos', label: 'Monitor Turnos', icon: Clock },
      ]
    : [
        { path: '/produccion', label: 'Producción', icon: Home },
        { path: '/turnos', label: 'Mis Turnos', icon: Clock },
        { path: '/historial', label: 'Mi Historial', icon: History },
        { path: '/dashboard', label: 'Mi Rendimiento', icon: BarChart3 },
      ]

  return (
    <div className="flex flex-col min-h-screen bg-slate-50">
      {!isOnline && (
        <div
          role="status"
          aria-live="polite"
          className="bg-amber-100 border-b border-amber-200 text-amber-900 text-sm px-4 py-2 flex items-center justify-center gap-2"
        >
          <WifiOff size={16} aria-hidden="true" />
          <span className="font-semibold">
            Sin conexión {isAdmin ? '— los cambios no se sincronizarán hasta recuperar red' : '— trabajando en modo offline'}
          </span>
        </div>
      )}

      <header className="bg-white shadow-sm border-b sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 flex justify-between items-center py-3">
          <Link
            to={isAdmin ? '/admin' : '/produccion'}
            className="text-xl font-bold flex items-center gap-2 min-h-11 px-2 -ml-2 rounded-lg focus-visible:ring-2 focus-visible:ring-primary outline-none"
          >
            <img src="/favicon.svg" alt="LamkSew" className="w-8 h-8" />
            LamkSew
          </Link>

          <nav className="hidden md:flex gap-1.5" aria-label="Navegación principal">
            {navItems.map(({ path, label, icon: Icon }) => {
              const isActive = location.pathname === path
              return (
                <Link
                  key={path}
                  to={path}
                  aria-current={isActive ? 'page' : undefined}
                  className={cn(
                    'flex items-center gap-2 px-3.5 py-2.5 rounded-lg text-sm font-medium min-h-11 transition-colors focus-visible:ring-2 focus-visible:ring-primary outline-none',
                    isActive
                      ? 'bg-primary/10 text-primary font-semibold'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  )}
                >
                  <Icon className="w-4 h-4" aria-hidden="true" />
                  {label}
                </Link>
              )
            })}
          </nav>

          <div className="flex items-center gap-2">
            {!isAdmin && (
              <>
                {isSyncing && (
                  <Badge
                    variant="offline"
                    className="flex items-center gap-1.5 text-[11px] sm:text-xs px-2.5 py-1"
                    title="Sincronizando con el servidor"
                    aria-live="polite"
                  >
                    <RefreshCw size={12} className="animate-spin" aria-hidden="true" />
                    <span className="hidden xs:inline">Sincronizando</span>
                    <span className="xs:hidden">Sync</span>
                  </Badge>
                )}
                {!isSyncing && (pendingCount ?? 0) > 0 && (
                  <Badge
                    variant="warning"
                    className="flex items-center gap-1.5 text-[11px] sm:text-xs px-2.5 py-1"
                    title="Pendientes por sincronizar"
                    aria-live="polite"
                  >
                    <CloudUpload size={12} aria-hidden="true" />
                    {pendingCount} pend.
                  </Badge>
                )}
              </>
            )}

            <Button
              onClick={signOut}
              variant="ghost"
              className="min-h-11 min-w-11"
              aria-label="Cerrar sesión"
            >
              <LogOut className="w-4 h-4 sm:mr-2" aria-hidden="true" />
              <span className="hidden sm:inline">Salir</span>
            </Button>
          </div>
        </div>

        <div className="md:hidden flex overflow-x-auto p-2 gap-2 bg-white border-t scrollbar-hide" aria-label="Navegación móvil">
          {navItems.map(({ path, label, icon: Icon }) => {
            const isActive = location.pathname === path
            return (
              <Link
                key={path}
                to={path}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'flex items-center gap-2 px-4 py-2.5 rounded-full text-sm font-medium min-h-11 whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-primary outline-none',
                  isActive ? 'bg-primary/10 text-primary' : 'text-slate-600 bg-slate-50 hover:bg-slate-100'
                )}
              >
                <Icon className="w-4 h-4" aria-hidden="true" />
                {label}
              </Link>
            )
          })}
        </div>
      </header>

      <main className="flex-1 p-4 md:p-6 pb-20">
        <Outlet />
      </main>
      <Footer />
    </div>
  )
}
