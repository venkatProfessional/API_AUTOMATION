import * as winston from 'winston';
import * as path from 'path';
import * as fs from 'fs';
import { ConfigManager } from './ConfigManager';

const logDir = path.resolve(__dirname, '../../logs');
if (!fs.existsSync(logDir)) {
  fs.mkdirSync(logDir, { recursive: true });
}

// Function to mask sensitive fields in strings/JSON
export function maskSensitiveData(data: any): string {
  if (!data) return '';
  if (typeof data !== 'string') {
    try {
      data = JSON.stringify(data);
    } catch {
      return String(data);
    }
  }

  // Regexes to mask fields like "password", "currentPassword", "newPassword", "confirmPassword", "token", "accessToken"
  // Match JSON properties: "password": "value"
  return data
    .replace(/(["'](?:password|currentPassword|newPassword|confirmPassword|token|accessToken|refreshToken|oldPassword)["']\s*:\s*)(["'])(?:.*?)(["'])/gi, '$1$2*****$3')
    // Match authorization headers: "Authorization": "Bearer token"
    .replace(/(["']?Authorization["']?\s*:\s*)(["'])Bearer\s+.*?(["'])/gi, '$1$2Bearer *****$3')
    .replace(/(Bearer\s+)[a-zA-Z0-9\-._~+/]+=*/gi, '$1*****');
}

const logFormat = winston.format.printf(({ timestamp, level, message }) => {
  return `[${timestamp}] [${level.toUpperCase()}]: ${maskSensitiveData(message)}`;
});

export const logger = winston.createLogger({
  level: ConfigManager.logLevel,
  format: winston.format.combine(
    winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    logFormat
  ),
  transports: [
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
        logFormat
      )
    }),
    new winston.transports.File({
      filename: path.join(logDir, 'api-test.log'),
      maxsize: 5 * 1024 * 1024, // 5MB
      maxFiles: 5,
    })
  ]
});
