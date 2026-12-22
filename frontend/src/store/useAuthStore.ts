import { useContext } from 'react';
import { AuthContext, AuthContextValue } from './authContext';

export type { AuthContextValue, OrigemSessao, Usuario, Credenciais } from './authContext';

/** Estado e ações de autenticação. Precisa estar dentro de `<AuthProvider>`. */
export const useAuthStore = (): AuthContextValue => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuthStore deve ser usado dentro de AuthProvider');
  }
  return ctx;
};
