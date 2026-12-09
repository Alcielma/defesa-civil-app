export interface Usuario {
  id: string;
  nome: string;
  email: string;
  cargo?: string;
  matricula?: string;
}

export interface Credenciais {
  email: string;
  senha: string;
}

