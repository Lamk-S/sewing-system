import { createContext } from 'react';
import type { Session, User } from '@supabase/supabase-js';

export type RolUsuario = 'admin' | 'trabajador';

export interface Perfil {
  id: string;
  nombres: string;
  apellidos: string;
  email?: string | null;
  telefono?: string | null;
  rol: RolUsuario;
  activo?: boolean;
  creado_en?: string;
}

export interface AuthContextType {
  session: Session | null;
  user: User | null;
  profile: Perfil | null;
  isAdmin: boolean;
  isAuthLoading: boolean;
}

export const AuthContext = createContext<AuthContextType>({
  session: null,
  user: null,
  profile: null,
  isAdmin: false,
  isAuthLoading: true,
});
