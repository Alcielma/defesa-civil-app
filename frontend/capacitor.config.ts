import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'io.ionic.starter',
  appName: 'Vistoria em Ação',
  webDir: 'dist',
  android: {
    // Mesmo mínimo do `build.target` do Vite. Abaixo disso o app não roda, e o
    // Capacitor registra o motivo no Logcat em vez de abrir uma tela branca.
    minWebViewVersion: 89,
  },
  plugins: {
    CapacitorSQLite: {
      // Banco local criptografado com SQLCipher; a senha fica no
      // Keystore (Android) / Keychain (iOS), nunca no código do app.
      androidIsEncryption: true,
      iosIsEncryption: true,
      iosKeychainPrefix: 'vistoria-em-acao',
    },
  },
};

export default config;
