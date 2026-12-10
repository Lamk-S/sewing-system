/* eslint-disable react-refresh/only-export-components */
import { useEffect, useState, type ReactNode } from 'react';
import { supabase } from '../lib/supabase';
import { AuthContext, type Perfil } from './auth-context';

export { useAuth } from './useAuth';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthContextType['session']>(null);
  const [user, setUser] = useState<AuthContextType['user']>(null);
  const [profile, setProfile] = useState<Perfil | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);

  useEffect(() => {
    const init = async () => {
      const { data } = await supabase.auth.getSession();
      setSession(data.session ?? null);
      setUser(data.session?.user ?? null);
      if (data.session?.user) {
        const { data: perfil } = await supabase.from('perfiles').select('*').eq('id', data.session.user.id).maybeSingle();
        if (perfil) {
          setProfile(perfil as Perfil);
        }
      }
      setIsAuthLoading(false);
    };
    void init();

    const { data: listener } = supabase.auth.onAuthStateChange(async (_event, newSession) => {
      setSession(newSession);
      setUser(newSession?.user ?? null);
      if (newSession?.user) {
        const { data: perfil } = await supabase.from('perfiles').select('*').eq('id', newSession.user.id).maybeSingle();
        setProfile((perfil as Perfil) ?? null);
      } else {
        setProfile(null);
      }
    });

    return () => {
      listener.subscription.unsubscribe();
    };
  }, []);

  const isAdmin = profile?.rol === 'admin';

  return (
    <AuthContext.Provider value={{ session, user, profile, isAdmin, isAuthLoading }}>
      {children}
    </AuthContext.Provider>
  );
}

type AuthContextType = {
  session: import('@supabase/supabase-js').Session | null;
  user: import('@supabase/supabase-js').User | null;
  profile: Perfil | null;
  isAdmin: boolean;
  isAuthLoading: boolean;
};
