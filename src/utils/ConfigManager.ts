import * as dotenv from 'dotenv';
import * as path from 'path';
import { getEnvironmentConfig, EnvironmentConfig } from '../config/environments';

// Load .env
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

export class ConfigManager {
  private static config: EnvironmentConfig;

  static {
    const env = process.env.ENV || 'local';
    // Load config based on ENV
    const envConfig = getEnvironmentConfig(env);
    
    // Override with environment variables if present
    this.config = {
      baseUrl: process.env.BASE_URL || envConfig.baseUrl,
      logLevel: process.env.LOG_LEVEL || envConfig.logLevel,
      timeout: process.env.TIMEOUT ? parseInt(process.env.TIMEOUT, 10) : envConfig.timeout
    };
  }

  public static get baseUrl(): string {
    return this.config.baseUrl;
  }

  public static get logLevel(): string {
    return this.config.logLevel;
  }

  public static get timeout(): number {
    return this.config.timeout;
  }

  public static get env(): string {
    return process.env.ENV || 'local';
  }
}
