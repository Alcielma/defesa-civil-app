import { RefObject, useCallback, useEffect, useMemo, useState } from 'react';
import { useIonRouter, useIonToast } from '@ionic/react';
import {
  ETAPAS_FORMULARIO,
  FormularioVistoria as FormularioVistoriaEntity,
  FORMULARIO_INICIAL_VAZIO,
} from '@/domain/entities';
import { ErrosEtapa, primeiraEtapaComErro, validarEtapa } from '@/domain/useCases';
import { isApiError } from '@/data';
import { formularioService, mapearErrosBackend } from '@/services';

/**
 * Gerencia o estado e a navegação em etapas do formulário de vistoria:
 * carregamento para edição, validação por etapa, envio online/offline e
 * mapeamento de erros 422 do backend.
 */
export const useFormularioWizard = (
  id: string | undefined,
  contentRef: RefObject<HTMLIonContentElement | null>
) => {
  const router = useIonRouter();
  const [presentToast] = useIonToast();
  const [etapaAtual, setEtapaAtual] = useState(1);
  const [dadosFormulario, setDadosFormulario] = useState<FormularioVistoriaEntity>(
    FORMULARIO_INICIAL_VAZIO
  );
  const [erros, setErros] = useState<ErrosEtapa>({});
  const [isSalvando, setIsSalvando] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [showConcluido, setShowConcluido] = useState(false);
  const [idVistoriaCriada, setIdVistoriaCriada] = useState<string | null>(null);

  const avisar = useCallback(
    (message: string, color: 'success' | 'warning' | 'danger') =>
      presentToast({ message, color, duration: 3500, position: 'top' }),
    [presentToast]
  );

  const carregarDados = useCallback(async () => {
    if (!id) return;
    setIsLoading(true);
    try {
      const form = await formularioService.obterPorVistoriaId(id);
      if (form) {
        setDadosFormulario(form);
        setIdVistoriaCriada(id);
      } else {
        avisar('Não foi possível carregar os dados para edição.', 'danger');
      }
    } catch (e) {
      console.error(e);
      avisar('Erro ao carregar os dados da vistoria.', 'danger');
    } finally {
      setIsLoading(false);
    }
  }, [id, avisar]);

  useEffect(() => {
    carregarDados();
  }, [carregarDados]);

  const totalEtapas = useMemo(() => ETAPAS_FORMULARIO.length, []);
  const infoEtapaAtual = useMemo(
    () => ETAPAS_FORMULARIO[etapaAtual - 1],
    [etapaAtual]
  );
  const estaNaPrimeiraEtapa = etapaAtual === 1;
  const estaNaUltimaEtapa = etapaAtual === totalEtapas;

  const handleFechar = () => {
    router.push('/home', 'root', 'replace');
  };

  const handleVoltar = () => {
    if (estaNaPrimeiraEtapa) {
      handleFechar();
      return;
    }
    setErros({});
    setEtapaAtual((e) => Math.max(1, e - 1));
    contentRef.current?.scrollToTop(400);
  };

  const irParaEtapaComErros = (etapa: number, novosErros: ErrosEtapa) => {
    setEtapaAtual(etapa);
    setErros(novosErros);
  };

  const enviarFormulario = async () => {
    const pendente = primeiraEtapaComErro(dadosFormulario);
    if (pendente) {
      irParaEtapaComErros(pendente.etapa, pendente.erros);
      avisar('Corrija os campos destacados antes de concluir.', 'warning');
      return;
    }

    setIsSalvando(true);
    try {
      const { enviado, id: idRetornado } = await formularioService.enviar(
        dadosFormulario,
        idVistoriaCriada
      );
      avisar(
        enviado
          ? 'Formulário enviado com sucesso!'
          : 'Sem conexão: o formulário foi salvo e será enviado quando houver internet.',
        enviado ? 'success' : 'warning'
      );

      if (idRetornado) {
        setIdVistoriaCriada(idRetornado);
        setShowConcluido(true);
      } else {
        router.push('/home', 'root', 'replace');
      }
    } catch (e) {
      const errosBackend = isApiError(e) && e.status === 422 ? mapearErrosBackend(e.errors) : null;
      if (errosBackend) {
        irParaEtapaComErros(errosBackend.etapa, errosBackend.erros);
        avisar('O servidor recusou alguns campos. Verifique os campos destacados.', 'danger');
      } else {
        avisar(isApiError(e) ? e.message : 'Não foi possível enviar o formulário.', 'danger');
      }
    } finally {
      setIsSalvando(false);
    }
  };

  const handleProxima = async () => {
    const novosErros = validarEtapa(etapaAtual, dadosFormulario);
    if (Object.keys(novosErros).length > 0) {
      setErros(novosErros);
      return;
    }

    setErros({});

    if (estaNaUltimaEtapa) {
      await enviarFormulario();
      return;
    }

    setEtapaAtual((e) => Math.min(totalEtapas, e + 1));
    contentRef.current?.scrollToTop(400);
  };

  const atualizarSecao =
    <K extends keyof FormularioVistoriaEntity>(secao: K) =>
      (novos: FormularioVistoriaEntity[K]) => {
        setDadosFormulario((anterior) => ({ ...anterior, [secao]: novos }));
        if (Object.keys(erros).length > 0) {
          setErros({});
        }
      };

  const handleVisualizarDocumento = () => {
    if (idVistoriaCriada) {
      router.push(`/visualizacao-vistoria/${idVistoriaCriada}`, 'forward', 'push');
    }
  };

  const handleVoltarHomeConcluido = () => {
    router.push('/home', 'root', 'replace');
  };

  return {
    etapaAtual,
    totalEtapas,
    infoEtapaAtual,
    estaNaPrimeiraEtapa,
    estaNaUltimaEtapa,
    dadosFormulario,
    erros,
    isSalvando,
    isLoading,
    showConcluido,
    handleFechar,
    handleVoltar,
    handleProxima,
    atualizarSecao,
    handleVisualizarDocumento,
    handleVoltarHomeConcluido,
  };
};