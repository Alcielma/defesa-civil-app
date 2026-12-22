export enum StatusVistoria {
  PENDENTE = 'PENDENTE',
  CONCLUIDA = 'CONCLUIDA',
}

export interface Vistoria {
  id: string;
  nomeSolicitante: string;
  endereco: string;
  /** Número oficial gerado pelo servidor; vazio enquanto a vistoria não tem número. */
  protocolo: string;
  status: StatusVistoria;
  dataCriacao: Date;
  agenteResponsavelId?: string;
  /**
   * Só para vistorias da fila offline que já falharam ao enviar:
   * - `tentando`: falha temporária, o app tenta de novo sozinho;
   * - `recusado`: o servidor recusou os dados (ex: 422); só reenvia pelo botão de sincronizar.
   */
  falhaEnvio?: { tipo: 'tentando' | 'recusado'; mensagem: string };
}

export interface ContagemVistorias {
  pendentes: number;
  concluidas: number;
  total: number;
}
