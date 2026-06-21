"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ChangePasswordAPI = void 0;
class ChangePasswordAPI {
    apiClient;
    constructor(apiClient) {
        this.apiClient = apiClient;
    }
    /**
     * Updates password via POST /api/change-password
     * @param payload ChangePasswordRequest payload
     * @param token Optional overrides token (e.g. for testing unauthorized/expired requests)
     * @returns Playwright APIResponse
     */
    async changePassword(payload, token) {
        const options = { data: payload };
        if (token !== undefined) {
            options.headers = {
                'Authorization': token ? `Bearer ${token}` : ''
            };
        }
        return this.apiClient.post('/api/change-password', options);
    }
}
exports.ChangePasswordAPI = ChangePasswordAPI;
