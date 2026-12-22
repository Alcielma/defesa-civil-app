/// <reference types="vitest" />

import { readFileSync } from 'node:fs'
import { fileURLToPath, URL } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

/**
 * Navegadores/WebViews suportados. É o mesmo mínimo que o app já tinha com o
 * antigo `@vitejs/plugin-legacy` + `.browserslistrc` (WebView/Chrome 89+),
 * agora num bundle só, sem a segunda cópia "legacy". O `capacitor.config.ts`
 * usa o mesmo mínimo em `android.minWebViewVersion`.
 */
const NAVEGADORES_SUPORTADOS = ['es2020', 'chrome89', 'edge89', 'firefox75', 'safari16']

/**
 * Módulos JS de componentes do Ionic. O `@ionic/react` não declara
 * `sideEffects: false`, então o bundler mantinha os ~80 componentes do Ionic
 * mesmo o app usando uns 12. Marcados como sem efeito colateral, os não usados
 * saem do bundle. (Só `.js`: os `.css` do Ionic são importados por efeito.)
 */
const IONIC_SEM_EFEITOS_COLATERAIS = /node_modules[\\/]@ionic[\\/](core[\\/]components|react[\\/]dist)[\\/][^\\/]+\.js$/

const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'))

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  define: {
    // Versão do app nos erros registrados (Sentry), para saber em qual versão quebrou.
    __APP_VERSION__: JSON.stringify(version),
  },
  build: {
    target: NAVEGADORES_SUPORTADOS,
    rolldownOptions: {
      treeshake: {
        moduleSideEffects: (id) => (IONIC_SEM_EFEITOS_COLATERAIS.test(id) ? false : undefined),
      },
    },
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/setupTests.ts',
  }
})
