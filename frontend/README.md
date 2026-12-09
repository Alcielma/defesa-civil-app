# 📱 Frontend — Defesa Civil Vistorias

Aplicação mobile/web **offline-first** para registro, consulta e exportação em PDF de vistorias técnicas da Defesa Civil, construída com **React 19**, **TypeScript**, **Ionic 9**, **Capacitor 8**, **Vite 8** e **SQLite** local.

---

## 🛠️ Pré-requisitos

- **Node.js** 18+ e **npm**
- **Android Studio / SDK** (opcional, apenas para compilar ou rodar no Android via Capacitor)
- Backend Laravel rodando (ou `VITE_ENABLE_MOCK_LOGIN=true` para testes locais sem backend)

---

## 🚀 Como rodar o projeto

### 1. Instalar dependências
```bash
cd frontend
npm install
```
> O script `postinstall` (`scripts/copy-sqlite-wasm.mjs`) copia automaticamente o `sql-wasm.wasm` para `public/assets` para o SQLite funcionar também no navegador.

### 2. Configurar variáveis de ambiente
Crie um arquivo `.env` a partir do `.env.example`:
```bash
cp .env.example .env
```

Principais variáveis disponíveis (lidas em `src/data/api/env.ts` e `src/services/AuthService.ts`):

| Variável | Padrão | Descrição |
|---|---|---|
| `VITE_API_URL` | `http://127.0.0.1:8001` *(no `.env.example`: `8000`)* | URL base do backend Laravel |
| `VITE_API_PREFIX` | `/api` | Prefixo das rotas da API |
| `VITE_SOCKET_URL` | `""` | URL do servidor de socket (opcional) |
| `VITE_ENABLE_MOCK_LOGIN` | `false` | Se `true`, habilita login offline de demonstração (`agente@defesa-civil.com` / `123456`) |
| `VITE_STORAGE_DB` | `defesa_civil_db` | Nome do banco SQLite local |
| `VITE_STORAGE_DB_VERSION` | `1` | Versão do banco SQLite |
| `VITE_NGROK_SKIP_WARNING` | — | Se `true` (ou em dev/URL com `ngrok`), envia `ngrok-skip-browser-warning: true` |

### 3. Scripts disponíveis

```bash
# Servidor de desenvolvimento web
npm run dev

# Verificação TypeScript + build de produção (gera dist/)
npm run build

# Visualizar o build de produção localmente
npm run preview

# Testes unitários (Vitest)
npm run test.unit -- --run

# Testes E2E (Cypress)
npm run test.e2e

# Lint (ESLint)
npm run lint
```

### 4. Executar no Android (Capacitor)
```bash
npm run build
npx cap sync android
npx cap open android
```

---

## 📁 Estrutura de Pastas (`src/`)

O projeto utiliza o alias `@/*` (configurado em `tsconfig.json` e `vite.config.ts`) apontando para `src/*`. Imports entre camadas devem usar `@/` e consumir os arquivos `index.ts` (barrel files) de cada módulo.

```text
frontend/src/
├── domain/                 # Regras de negócio puras (sem dependência de UI, HTTP ou SQLite)
│   ├── entities/           # Entidades, tipos, opções e defaults (Vistoria, Usuario, FormularioVistoria)
│   ├── repositories/       # Contratos/interfaces (ex: IVistoriaRepository)
│   └── useCases/           # Casos de uso (listagem, busca, filtro, contagem, validação do formulário)
├── data/                   # Infraestrutura de dados
│   ├── api/                # Cliente HTTP (apiClient.ts) e configuração de ambiente (env.ts)
│   └── sqlite/             # Persistência local (localDb.ts, authOfflineStore.ts, storageKeyValue.ts, migrations/)
├── sync/                   # Motor de sincronização offline → online
│   ├── syncEngine.ts       # Fila com retry e backoff exponencial (30s até 1h)
│   ├── autoSync.ts         # Gatilhos automáticos (rede, foco do app, intervalo periódico)
│   └── network.ts          # Monitoramento de conectividade (@capacitor/network)
├── services/               # Orquestração entre API, cache local e fila + conversão de payloads
│   ├── AuthService.ts      # Login online/offline, sessão local e refresh de usuário
│   ├── FormularioService.ts# Envio, listagem, cache SQLite-first e sincronização de formulários
│   ├── VistoriaService.ts  # Listagem consolidada (enviados + fila) e contagem para a Home
│   ├── sincronizacao.ts    # Registra handlers no syncEngine e liga a sincronização automática
│   └── mappers/            # Mappers API ↔ Domínio e erros 422 do Laravel
├── store/                  # Estado global React (AuthProvider e useAuthStore)
├── hooks/                  # Hooks de tela (useFormularioWizard, useVistoriasHome, useVisualizacaoVistoria, usePdfExport)
├── components/             # Componentes UI reutilizáveis (OptionGroup, Input, Button, VistoriaCard, icons/, etc.)
├── pages/                  # Telas e rotas do app
│   ├── Login/              # Autenticação online/offline
│   ├── Home/               # Dashboard, filtros, busca e listagem de vistorias
│   ├── FormularioVistoria/ # Wizard de 12 etapas (etapas/) e tela de conclusão
│   └── VisualizacaoVistoria/ # Visualização detalhada e exportação em PDF (components/)
├── utils/                  # Utilitários puros (validação, formatação, compactação de imagem, hash de senha)
├── theme/                  # Variáveis CSS globais do tema
└── App.tsx                 # Setup do Ionic, AuthProvider, SincronizacaoAutomatica e rotas
```

---

## 🧭 Direção de Dependências e Fluxo de Dados

As dependências seguem o sentido de fora para dentro, mantendo `domain/` isolado:

```text
pages / components / hooks / store
               │
               ▼
           services  ◄──── sync (syncEngine, network)
          /        \
         ▼          ▼
      domain       data (apiClient, localDb, authOfflineStore)
```

### Regra rápida: onde colocar código novo?
- **Modelo, tipo ou constante do formulário/domínio** → `src/domain/entities/`
- **Regra de validação, busca, filtro ou contrato de repositório** → `src/domain/useCases/` ou `src/domain/repositories/`
- **Comunicação com API ou tabela/migration SQLite** → `src/data/api/` ou `src/data/sqlite/`
- **Conversão de campos entre backend Laravel e frontend** → `src/services/mappers/`
- **Orquestração online/offline de uma entidade** → `src/services/` (e registrar o handler em `src/services/sincronizacao.ts`)
- **Estado e efeitos de uma tela específica** → `src/hooks/`
- **Componente visual reutilizável ou ícone SVG** → `src/components/` (e `src/components/icons/`)
- **Nova tela** → `src/pages/<NomeDaPagina>/` (com `index.ts`) e rota registrada em `src/App.tsx`

---

## 🔄 Como funciona o modo Offline-First

1. **Autenticação**:
   - No primeiro login online, o `AuthService` salva o token/usuário e grava uma credencial local com hash PBKDF2 (`authOfflineStore.ts` + `utils/passwordHash.ts`).
   - Sem internet, o app valida a senha informada contra o hash salvo localmente.
2. **Envio e edição de formulários**:
   - Online, `FormularioService.enviar()` envia diretamente para `POST /formularios` e atualiza o cache local no SQLite.
   - Offline (ou em falha de rede/5xx), o payload é salvo na fila `sync_queue` do SQLite com ID `fila-<id>` e aparece imediatamente na Home como **Pendente**.
   - Erros `4xx` (como `422` de validação) são mapeados por `formularioErrosMapper.ts` e exibidos diretamente na etapa correspondente do wizard.
3. **Sincronização automática**:
   - Ao autenticar, `SincronizacaoAutomatica` (em `App.tsx`) chama `iniciarSincronizacao()`, que registra o handler de `formularios` no `syncEngine` e ativa os gatilhos do `autoSync.ts` (ao iniciar logado, quando a rede volta a ficar online, quando o app volta ao primeiro plano e a cada 2 minutos).
   - O `syncEngine` processa itens sequencialmente, interrompe a rodada se perder rede/sessão (`401`/`419`) e aplica backoff exponencial em falhas temporárias.

---

## 🗺️ Rotas da Aplicação (`src/App.tsx`)

| Rota | Acesso | Página |
|---|---|---|
| `/` | Redireciona | Vai para `/home` se autenticado ou `/login` caso contrário |
| `/login` | Pública (bloqueia se logado) | `Login` |
| `/home` | Protegida | `Home` |
| `/formulario-vistoria/:id?` | Protegida | `FormularioVistoria` (criação ou edição) |
| `/visualizacao-vistoria/:id` | Protegida | `VisualizacaoVistoria` (detalhes e PDF) |
