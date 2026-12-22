// `import.meta.env` escrito literalmente: é a forma que o Vite (build) e o
// Vitest (`vi.stubEnv`) reconhecem e substituem.
const readEnv = (key: string, fallback = ''): string => {
  const val: unknown = import.meta.env[key];
  return typeof val === 'string' && val.trim().length > 0 ? val.trim() : fallback;
};

export const env = {
  API_URL: (() => {
    const raw = readEnv('VITE_API_URL', 'http://127.0.0.1:8000');
    return raw.replace(/\/$/, '');
  })(),
  API_PREFIX: readEnv('VITE_API_PREFIX', '/api'),
  get API_BASE(): string {
    return `${this.API_URL}${this.API_PREFIX}`;
  },
  SOCKET_URL: readEnv('VITE_SOCKET_URL'),
  /** Registro remoto de erros (Sentry). Vazio = desligado. */
  SENTRY_DSN: readEnv('VITE_SENTRY_DSN'),
  STORAGE_DB_NAME: readEnv('VITE_STORAGE_DB', 'defesa_civil_db'),
  STORAGE_DB_VERSION: Number(readEnv('VITE_STORAGE_DB_VERSION', '1')) || 1,
  OFFLINE_TOKEN_KEY: 'defesa_civil_token',
  OFFLINE_USER_KEY: 'defesa_civil_usuario',
};

const isDevEnv = Boolean(import.meta.env.DEV);

export const getDevHeaders = (): Record<string, string> => {
  if (isDevEnv || /ngrok/i.test(env.API_URL) || readEnv('VITE_NGROK_SKIP_WARNING') === 'true') {
    return { 'ngrok-skip-browser-warning': 'true' };
  }
  return {};
};
