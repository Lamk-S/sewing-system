/* eslint-disable react-refresh/only-export-components */
import { useEffect, useState, useCallback } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { AuthContext, type PerfilAuth } from './auth-context';
export { useAuth } from './useAuth';
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<PerfilAuth | null>(null);
  const [loading, setLoading] = useState(true);
  const fetchProfile = useCallback(async (uid: string): Promise<PerfilAuth | null> => {
    if (!uid) return null;
    try {
      const { data, error } = await supabase.from('perfiles').select('id, nombres, apellidos, email, rol').eq('id', uid).single();
      if (error) {
        if (error.code === 'PGRST116') {
          await new Promise((r) => setTimeout(r, 600));
          const { data: retry } = await supabase.from('perfiles').select('id, nombres, apellidos, email, rol').eq('id', uid).single();
          return (retry as PerfilAuth) ?? null;
        }
        console.warn('fetchProfile error', error.message);
        return null;
      }
      return data as PerfilAuth;
    } catch (e) {
      console.warn('fetchProfile exception', e);
      return null;
    }
  }, []);
  useEffect(() => {
    let mounted = true;
    const init = async () => {
      try {
        const { data: { session: initialSession } } = await supabase.auth.getSession();
        if (!mounted) return;
        setSession(initialSession);
        setUser(initialSession?.user ?? null);
        if (initialSession?.user?.id) {
          const prof = await fetchProfile(initialSession.user.id);
          if (!mounted) return;
          setProfile(prof);
        }
      } finally {
        if (mounted) setLoading(false);
      }
    };
    void init();
    const { data: listener } = supabase.auth.onAuthStateChange(async (_event, newSession) => {
      if (!mounted) return;
      setSession(newSession);
      setUser(newSession?.user ?? null);
      if (newSession?.user?.id) {
        setLoading(true);
        const prof = await fetchProfile(newSession.user.id);
        if (!mounted) return;
        setProfile(prof);
        setLoading(false);
      } else {
        setProfile(null);
        setLoading(false);
      }
    });
    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, [fetchProfile]);
  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setSession(null);
    setUser(null);
    setProfile(null);
  }, []);
  const role = profile?.rol ?? null;
  const isAdmin = role === 'admin';
  const isTrabajador = role === 'trabajador';
  return (
    <AuthContext.Provider value={{ session, user, profile, role, loading, isAdmin, isTrabajador, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}
