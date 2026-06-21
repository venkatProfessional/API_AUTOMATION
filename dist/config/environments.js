"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getEnvironmentConfig = void 0;
const configMap = {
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
const getEnvironmentConfig = (envName) => {
    const env = envName || process.env.ENV || 'local';
    const config = configMap[env.toLowerCase()];
    if (!config) {
        throw new Error(`Environment config for "${env}" not found. Available envs: ${Object.keys(configMap).join(', ')}`);
    }
    return config;
};
exports.getEnvironmentConfig = getEnvironmentConfig;
