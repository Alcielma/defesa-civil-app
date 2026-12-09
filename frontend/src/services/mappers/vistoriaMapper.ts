import { StatusVistoria, Vistoria } from '@/domain/entities';
import type { LocalDBSchema } from '@/data';

type RawVistoriaShape = {
  id: number | string;
  nome_solicitante?: string;
  nomeSolicitante?: string;
  endereco?: string;
  protocolo?: string;
  status?: string;
  data_criacao?: string;
  dataCriacao?: string;
  agente_responsavel_id?: number | string | null;
  agenteResponsavelId?: string | null;
  created_at?: string;
  updated_at?: string;
  [key: string]: unknown;
};

const STATUS_BACKEND_TO_ENUM: Record<string, StatusVistoria> = {
  PENDENTE: StatusVistoria.PENDENTE,
  pendente: StatusVistoria.PENDENTE,
  PENDING: StatusVistoria.PENDENTE,
  'EM ANDAMENTO': StatusVistoria.PENDENTE,
  EM_ANDAMENTO: StatusVistoria.PENDENTE,
  EM_CURSO: StatusVistoria.PENDENTE,
  em_curso: StatusVistoria.PENDENTE,
  IN_PROGRESS: StatusVistoria.PENDENTE,
  CONCLUIDA: StatusVistoria.CONCLUIDA,
  'CONCLUÍDA': StatusVistoria.CONCLUIDA,
  concluida: StatusVistoria.CONCLUIDA,
  COMPLETED: StatusVistoria.CONCLUIDA,
  FINALIZADA: StatusVistoria.CONCLUIDA,
};

export const mapearParaVistoriaEntity = (raw: unknown): Vistoria | null => {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as RawVistoriaShape;
  const id = obj.id != null ? String(obj.id) : '';
  const nomeSolicitante = obj.nomeSolicitante ?? obj.nome_solicitante ?? '';
  const endereco = obj.endereco ?? '';
  const protocolo = obj.protocolo ?? '';
  const statusRaw = (obj.status ?? 'PENDENTE').toUpperCase();
  const status = STATUS_BACKEND_TO_ENUM[statusRaw] ?? StatusVistoria.PENDENTE;
  const dataRaw = obj.dataCriacao ?? obj.data_criacao ?? obj.created_at ?? new Date().toISOString();
  const agenteResponsavelId = (() => {
    const v = obj.agenteResponsavelId ?? obj.agente_responsavel_id;
    return v == null || v === '' ? undefined : String(v);
  })();
  if (!id || !nomeSolicitante) return null;
  return {
    id,
    nomeSolicitante,
    endereco,
    protocolo,
    status,
    dataCriacao: new Date(dataRaw),
    agenteResponsavelId,
  };
};

export const paraLinhaLocalVistoria = (
  v: Vistoria,
  dirty: boolean
): Omit<LocalDBSchema['vistorias']['value'], 'updatedAt'> => ({
  id: v.id,
  payload: {
    ...v,
    dataCriacao: v.dataCriacao instanceof Date ? v.dataCriacao.toISOString() : v.dataCriacao,
  },
  dirty,
});

