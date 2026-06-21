export interface EnvironmentConfig {
  baseUrl: string;
  logLevel: string;
  timeout: number;
}

const configMap: Record<string, EnvironmentConfig> = {
  local: {
    baseUrl: 'http://localhost:3000',
    logLevel: 'debug',
    timeout: 10000,
  },
  test: {
    baseUrl: 'https://test-api.example.com',
    logLevel: 'info',
    timeout: 15000,
  },
  prod: {
    baseUrl: 'https://api.example.com',
    logLevel: 'warn',
    timeout: 20000,
  }
};

export const getEnvironmentConfig = (envName?: string): EnvironmentConfig => {
  const env = envName || process.env.ENV || 'local';
  const config = configMap[env.toLowerCase()];
  if (!config) {
    throw new Error(`Environment config for "${env}" not found. Available envs: ${Object.keys(configMap).join(', ')}`);
  }
  return config;
};
