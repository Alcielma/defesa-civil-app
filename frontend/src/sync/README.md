# 🔄 Motor de Sincronização (`src/sync/`)

Camada responsável por detectar conectividade, gerenciar a fila offline e disparar reenvios automáticos em segundo plano.

---

## 📁 O que existe nesta pasta

| Arquivo | Responsabilidade |
|---|---|
| `syncEngine.ts` | Classe `SyncEngine` e instância global `syncEngine`: consome `sync_queue`, executa handlers por entidade, controla backoff e notifica assinantes. |
| `autoSync.ts` | Liga/desliga os gatilhos automáticos de sincronização (`iniciarSincronizacaoAutomatica`). |
| `network.ts` | `networkAdapter`: abstrai `navigator.onLine` (web) e `@capacitor/network` (nativo) + eventos `online`/`offline`. |
| `syncEngine.test.ts` | Testes unitários do motor de sincronia (backoff, interrupção offline/401, erros definitivos 4xx, dedupe). |
| `index.ts` | Re-exporta `syncEngine`, `networkAdapter`, `iniciarSincronizacaoAutomatica` e tipos (via `@/sync`). |

---

## ⚙️ Ciclo de Vida do `SyncEngine`

1. **Registro de handlers**: feito em `src/services/sincronizacao.ts` (`iniciarSincronizacao()`), chamado por `App.tsx` enquanto `isAutenticado === true`.
   - Atualmente registra `FORMULARIOS_ENTITY` → `sincronizarItemFormulario` (em `services/EnvioFormularioService.ts`).
2. **Gatilhos automáticos** (`autoSync.ts`):
   - Imediatamente ao autenticar no app;
   - Quando o dispositivo volta a ficar `online` (`networkAdapter.subscribe`);
   - Quando o app volta para primeiro plano (`App.addListener('appStateChange')`);
   - Periodicamente a cada **2 minutos** (`INTERVALO_PADRAO_MS`).
3. **Execução segura**:
   - `sincronizar()` retorna a mesma `Promise` (`emAndamento`) caso já haja uma rodada em execução, evitando envios duplicados em paralelo.
   - `sincronizarEmBreve(atrasoMs = 1500)` faz debounce de múltiplos pedidos seguidos.

---

## 🚦 Tratamento de Falhas (`classificarFalha`)

| Tipo de erro (`ApiError.status`) | Decisão no `SyncEngine` | Efeito na fila |
|---|---|---|
| `0` (sem rede / timeout) | `parar-offline` | Interrompe a rodada sem incrementar `attempts`. |
| `401` ou `419` (sessão expirada) | `parar-sessao` | Interrompe a rodada sem incrementar `attempts`. |
| `408`, `429` ou `>= 500` | `reenviar` | Mantém `status = 'pendente'`, soma `attempts` e agenda `nextAttemptAt` com backoff exponencial. |
| Demais `4xx` (ex: `422`) ou erro não-API | `erro-definitivo` | Marca `status = 'erro'` para não reenviar automaticamente sem correção. |

**Fórmula de espera (`calcularEspera`)**: `30s * 2^(tentativas - 1)`, limitado a **1 hora** (`30s`, `1min`, `2min`, `4min`...).

---

## ➕ Como adicionar uma nova entidade sincronizável

1. Defina o nome da entidade e o handler `(item: LocalSyncQueueRow) => Promise<void>` no serviço correspondente (ex: `EnvioFormularioService.ts`).
2. O handler **deve lançar o `ApiError` original** em caso de falha para que o `SyncEngine` classifique corretamente o status HTTP.
3. Registre o handler com `syncEngine.registrar(ENTIDADE, handler)` em `src/services/sincronizacao.ts`.

