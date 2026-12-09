import { Usuario } from '@/domain/entities';

type LaravelUserShape = {
  id: number | string;
  name?: string;
  nome?: string;
  email?: string;
  cargo?: string;
  matricula?: string;
  [key: string]: unknown;
};

export const mapearUsuario = (raw: unknown): Usuario | null => {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Partial<LaravelUserShape>;
  const id = obj.id != null ? String(obj.id) : '';
  const nome = obj.nome ?? obj.name ?? '';
  const email = obj.email ?? '';
  if (!id || !email) return null;
  return {
    id,
    nome,
    email,
    cargo: obj.cargo,
    matricula: obj.matricula,
  };
};

