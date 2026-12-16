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
  /** true mientras se resuelve la sesión y, si la hay, el perfil. */
  loading: boolean;
  /** Hay sesión pero no se pudo obtener el perfil (sin red y sin copia local, o perfil inexistente). */
  profileError: boolean;
  isAdmin: boolean;
  isTrabajador: boolean;
  /** Vuelve a pedir el perfil del usuario actual. */
  retryProfile: () => void;
  signOut: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue>({
  session: null,
  user: null,
  profile: null,
  role: null,
  loading: true,
  profileError: false,
  isAdmin: false,
  isTrabajador: false,
  retryProfile: () => {},
  signOut: async () => {},
});