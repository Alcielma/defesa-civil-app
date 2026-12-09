import { useCallback, useEffect, useState } from 'react';
import { useIonToast } from '@ionic/react';
import { FormularioVistoria, FORMULARIO_INICIAL_VAZIO } from '@/domain/entities';
import { formularioService } from '@/services';

/**
 * Carrega os dados completos de uma vistoria para visualização/impressão em PDF.
 */
export const useVisualizacaoVistoria = (id: string | undefined) => {
  const [dados, setDados] = useState<FormularioVistoria>(FORMULARIO_INICIAL_VAZIO);
  const [isLoading, setIsLoading] = useState(true);
  const [presentToast] = useIonToast();

  const carregarDados = useCallback(async () => {
    if (!id) return;
    setIsLoading(true);
    try {
      const form = await formularioService.obterPorVistoriaId(id);
      if (form) {
        setDados(form);
      } else {
        presentToast({
          message: 'Não foi possível carregar os dados.',
          duration: 3000,
          color: 'danger',
          position: 'bottom',
        });
      }
    } catch (e) {
      console.error(e);
      presentToast({
        message: 'Erro ao carregar vistoria.',
        duration: 3000,
        color: 'danger',
        position: 'bottom',
      });
    } finally {
      setIsLoading(false);
    }
  }, [id, presentToast]);

  useEffect(() => {
    carregarDados();
  }, [carregarDados]);

  return { dados, isLoading };
};

