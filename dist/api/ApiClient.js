"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ApiClient = void 0;
const Logger_1 = require("../utils/Logger");
const ConfigManager_1 = require("../utils/ConfigManager");
class ApiClient {
    requestContext;
    token = null;
    constructor(requestContext) {
        this.requestContext = requestContext;
    }
    setToken(token) {
        this.token = token;
    }
    clearToken() {
        this.token = null;
    }
    async get(url, options = {}) {
        return this.sendRequest('GET', url, options);
    }
    async post(url, options = {}) {
        return this.sendRequest('POST', url, options);
    }
    async put(url, options = {}) {
        return this.sendRequest('PUT', url, options);
    }
    async delete(url, options = {}) {
        return this.sendRequest('DELETE', url, options);
    }
    async sendRequest(method, url, options) {
        const headers = {
            'Content-Type': 'application/json',
            ...options.headers,
        };
        if (this.token) {
            headers['Authorization'] = `Bearer ${this.token}`;
        }
        const requestData = {
            headers,
            data: options.data,
            params: options.params,
            timeout: ConfigManager_1.ConfigManager.timeout,
        };
        const startTime = Date.now();
        Logger_1.logger.info(`Sending Request: [${method}] ${ConfigManager_1.ConfigManager.baseUrl}${url}`);
        Logger_1.logger.debug(`Request Headers: ${JSON.stringify(headers)}`);
        if (options.data) {
            Logger_1.logger.debug(`Request Payload: ${JSON.stringify(options.data)}`);
        }
        try {
            let response;
            switch (method.toUpperCase()) {
                case 'GET':
                    response = await this.requestContext.get(url, requestData);
                    break;
                case 'POST':
                    response = await this.requestContext.post(url, requestData);
                    break;
                case 'PUT':
                    response = await this.requestContext.put(url, requestData);
                    break;
                case 'DELETE':
                    response = await this.requestContext.delete(url, requestData);
                    break;
                default:
                    throw new Error(`Unsupported HTTP method: ${method}`);
            }
            const elapsed = Date.now() - startTime;
            const status = response.status();
            const statusText = response.statusText();
            let responseBody = '';
            try {
                const text = await response.text();
                responseBody = text;
            }
            catch {
                responseBody = '[Unparsable Binary Data]';
            }
            Logger_1.logger.info(`Received Response: [${status} ${statusText}] in ${elapsed}ms`);
            Logger_1.logger.debug(`Response Headers: ${JSON.stringify(response.headers())}`);
            Logger_1.logger.debug(`Response Body: ${responseBody}`);
            return response;
        }
        catch (error) {
            const elapsed = Date.now() - startTime;
            Logger_1.logger.error(`Exception encountered during request [${method}] ${url} in ${elapsed}ms: ${error.message}`);
            throw error;
        }
    }
}
exports.ApiClient = ApiClient;
