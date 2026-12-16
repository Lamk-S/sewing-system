import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { queryClient } from '../lib/queryClient';
import { AuthContext, type AuthContextValue, type PerfilAuth } from './auth-context';

const CACHE_KEY = 'lamksew.perfil';
const REINTENTO_MS = 600;

// Copia local del perfil: la app es offline-first y un operario que recarga sin señal
// no debe quedar fuera. Solo se usa para decidir qué pantalla mostrar; los permisos
// reales los aplica Supabase (RLS) en cada consulta.
function leerCache(uid: string): PerfilAuth | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const p = JSON.parse(raw) as PerfilAuth;
    return p?.id === uid && (p.rol === 'admin' || p.rol === 'trabajador') ? p : null;
  } catch {
    return null;
  }
}
function guardarCache(p: PerfilAuth): void {
  try { localStorage.setItem(CACHE_KEY, JSON.stringify(p)); } catch { /* sin almacenamiento */ }
}
function borrarCache(): void {
  try { localStorage.removeItem(CACHE_KEY); } catch { /* sin almacenamiento */ }
}

const pausa = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

async function pedirPerfil(uid: string): Promise<PerfilAuth | null> {
  for (let intento = 0; intento < 2; intento++) {
    const { data, error } = await supabase
      .from('perfiles')
      .select('id, nombres, apellidos, email, rol')
      .eq('id', uid)
      .maybeSingle();
    if (error) return leerCache(uid); // sin red o error del servidor
    if (data) return { ...data, rol: data.rol ?? 'trabajador' };
    await pausa(REINTENTO_MS);
  }
  return null;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<PerfilAuth | null>(null);
  const [sessionReady, setSessionReady] = useState(false);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState(false);
  const uidActual = useRef<string | null>(null);
  const activo = useRef(true);
  const huboEvento = useRef(false);

  const cargarPerfil = useCallback(async (uid: string) => {
    setProfileLoading(true);
    setProfileError(false);
    const perfil = await pedirPerfil(uid);
    if (!activo.current || uidActual.current !== uid) return; // otra sesión tomó el relevo (o se cerró la sesión)
    if (perfil) guardarCache(perfil);
    setProfile(perfil);
    setProfileError(perfil === null);
    setProfileLoading(false);
  }, []);

  useEffect(() => {
    activo.current = true;
    const aplicarSesion = (nueva: Session | null) => {
      if (!activo.current) return;
      setSession(nueva);
      setSessionReady(true);
      const uid = nueva?.user.id ?? null;
      if (!uid) {
        uidActual.current = null;
        setProfile(null);
        setProfileError(false);
        setProfileLoading(false);
        return;
      }
      if (uidActual.current === uid) return;
      uidActual.current = uid;
      setProfile(null);
      setProfileLoading(true);
      setProfileError(false);
      setTimeout(() => { void cargarPerfil(uid); }, 0);
    };

    const { data } = supabase.auth.onAuthStateChange((_evento, nueva) => {
      huboEvento.current = true;
      aplicarSesion(nueva);
    });

    // Respaldo por si el evento inicial no llega. Si ya llegó un evento, su información es
    // más reciente que la de getSession() y no se pisa.
    supabase.auth.getSession()
      .then(({ data: d }) => { if (!huboEvento.current) aplicarSesion(d.session); })
      .catch(() => { if (activo.current) setSessionReady(true); });

    return () => {
      activo.current = false;
      data.subscription.unsubscribe();
    };
  }, [cargarPerfil]);

  const retryProfile = useCallback(() => {
    const uid = uidActual.current;
    if (uid) void cargarPerfil(uid);
  }, [cargarPerfil]);

  const signOut = useCallback(async () => {
    // Primero lo local, de forma síncrona: aunque la red falle o tarde, este equipo queda cerrado.
    // No se toca IndexedDB: los bultos pendientes de enviar se conservan.
    uidActual.current = null;
    borrarCache();
    queryClient.clear();
    try {
      // 'local' cierra esta sesión sin depender de la red.
      await supabase.auth.signOut({ scope: 'local' });
    } catch (e) {
      console.warn('signOut', e);
    }
    setSession(null);
    setProfile(null);
    setProfileError(false);
    setProfileLoading(false);
  }, []);

  const value = useMemo<AuthContextValue>(() => {
    const role = profile?.rol ?? null;
    return {
      session,
      user: session?.user ?? null,
      profile,
      role,
      loading: !sessionReady || (session !== null && profileLoading),
      profileError: session !== null && profileError,
      isAdmin: role === 'admin',
      isTrabajador: role === 'trabajador',
      retryProfile,
      signOut,
    };
  }, [session, profile, sessionReady, profileLoading, profileError, retryProfile, signOut]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}