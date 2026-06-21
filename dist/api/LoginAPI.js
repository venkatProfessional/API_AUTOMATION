"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LoginAPI = void 0;
class LoginAPI {
    apiClient;
    constructor(apiClient) {
        this.apiClient = apiClient;
    }
    /**
     * Logs in a user via POST /api/login
     * @param payload LoginRequest payload
     * @returns Playwright APIResponse
     */
    async login(payload) {
        return this.apiClient.post('/api/login', { data: payload });
    }
}
exports.LoginAPI = LoginAPI;
