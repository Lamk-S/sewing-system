import { createContext } from 'react';
import type { Session, User } from '@supabase/supabase-js';

export interface PerfilAuth {
  id: string;
  nombres: string;
  apellidos: string;
  email: string | null;
  rol: 'admin' | 'trabajador';
}

export interface AuthContextValue {
  session: Session | null;
  user: User | null;
  profile: PerfilAuth | null;
  role: 'admin' | 'trabajador' | null;
  loading: boolean;
  isAdmin: boolean;
  isTrabajador: boolean;
  signOut: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue>({
  session: null,
  user: null,
  profile: null,
  role: null,
  loading: true,
  isAdmin: false,
  isTrabajador: false,
  signOut: async () => {},
});
