"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.logger = void 0;
exports.maskSensitiveData = maskSensitiveData;
const winston = __importStar(require("winston"));
const path = __importStar(require("path"));
const fs = __importStar(require("fs"));
const ConfigManager_1 = require("./ConfigManager");
const logDir = path.resolve(__dirname, '../../logs');
if (!fs.existsSync(logDir)) {
    fs.mkdirSync(logDir, { recursive: true });
}
// Function to mask sensitive fields in strings/JSON
function maskSensitiveData(data) {
    if (!data)
        return '';
    if (typeof data !== 'string') {
        try {
            data = JSON.stringify(data);
        }
        catch {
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
exports.logger = winston.createLogger({
    level: ConfigManager_1.ConfigManager.logLevel,
    format: winston.format.combine(winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }), logFormat),
    transports: [
        new winston.transports.Console({
            format: winston.format.combine(winston.format.colorize(), winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }), logFormat)
        }),
        new winston.transports.File({
            filename: path.join(logDir, 'api-test.log'),
            maxsize: 5 * 1024 * 1024, // 5MB
            maxFiles: 5,
        })
    ]
});
