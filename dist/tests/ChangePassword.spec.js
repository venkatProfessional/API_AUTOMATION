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
const test_1 = require("@playwright/test");
const ApiClient_1 = require("../api/ApiClient");
const LoginAPI_1 = require("../api/LoginAPI");
const ChangePasswordAPI_1 = require("../api/ChangePasswordAPI");
const ExcelReader_1 = require("../utils/ExcelReader");
const ReportManager_1 = require("../utils/ReportManager");
const Logger_1 = require("../utils/Logger");
const path = __importStar(require("path"));
const excelPath = path.resolve(__dirname, '../data/users.xlsx');
test_1.test.describe('Change Password API Automation Framework', () => {
    let users = [];
    test_1.test.beforeAll(async () => {
        // Read test accounts from Excel
        try {
            users = await ExcelReader_1.ExcelReader.readUsersFromExcel(excelPath);
        }
        catch (error) {
            Logger_1.logger.error(`Failed to parse users from Excel: ${error.message}`);
            throw error;
        }
    });
    test_1.test.afterAll(async () => {
        // Generate final Excel test execution report
        await ReportManager_1.ReportManager.generateExcelReport();
    });
    // Dynamic test suite generation from Excel data
    (0, test_1.test)('E2E Password Rotation Flow (Positive Cases)', async ({ request }) => {
        test_1.test.step('Validate user count', () => {
            (0, test_1.expect)(users.length).toBeGreaterThan(0);
        });
        for (const user of users) {
            const apiClient = new ApiClient_1.ApiClient(request);
            const loginApi = new LoginAPI_1.LoginAPI(apiClient);
            const changePasswordApi = new ChangePasswordAPI_1.ChangePasswordAPI(apiClient);
            const username = user.username;
            const currentPassword = user.currentPassword;
            const newPassword = user.newPassword;
            Logger_1.logger.info(`--- Starting E2E password change flow for user: ${username} ---`);
            let startTime = Date.now();
            let responseTime = 0;
            let statusCode = 0;
            try {
                // Step 1: Login with current password
                startTime = Date.now();
                const loginResponse = await loginApi.login({ username, password: currentPassword });
                responseTime = Date.now() - startTime;
                statusCode = loginResponse.status();
                (0, test_1.expect)(statusCode).toBe(200);
                const loginData = await loginResponse.json();
                (0, test_1.expect)(loginData.accessToken).toBeDefined();
                (0, test_1.expect)(loginData.refreshToken).toBeDefined();
                const token = loginData.accessToken;
                apiClient.setToken(token);
                ReportManager_1.ReportManager.addResult({
                    username,
                    testCaseName: 'Login with Current Password',
                    status: 'PASSED',
                    statusCode,
                    responseTimeMs: responseTime,
                    timestamp: new Date().toISOString()
                });
                // Step 2: Change password
                startTime = Date.now();
                const changeResponse = await changePasswordApi.changePassword({
                    oldPassword: currentPassword,
                    newPassword: newPassword,
                    confirmPassword: newPassword
                });
                responseTime = Date.now() - startTime;
                statusCode = changeResponse.status();
                (0, test_1.expect)(statusCode).toBe(200);
                const changeData = await changeResponse.json();
                (0, test_1.expect)(changeData.message).toContain('Password changed successfully');
                ReportManager_1.ReportManager.addResult({
                    username,
                    testCaseName: 'Change Password to New Password',
                    status: 'PASSED',
                    statusCode,
                    responseTimeMs: responseTime,
                    timestamp: new Date().toISOString()
                });
                // Step 3: Verify login with the new password
                apiClient.clearToken();
                startTime = Date.now();
                const verifyLoginResponse = await loginApi.login({ username, password: newPassword });
                responseTime = Date.now() - startTime;
                statusCode = verifyLoginResponse.status();
                (0, test_1.expect)(statusCode).toBe(200);
                const verifyLoginData = await verifyLoginResponse.json();
                (0, test_1.expect)(verifyLoginData.accessToken).toBeDefined();
                ReportManager_1.ReportManager.addResult({
                    username,
                    testCaseName: 'Verify Login with New Password',
                    status: 'PASSED',
                    statusCode,
                    responseTimeMs: responseTime,
                    timestamp: new Date().toISOString()
                });
                // Step 4: Revert password back to original (Self-Cleanup)
                Logger_1.logger.info(`Reverting password back to original for database consistency...`);
                apiClient.setToken(verifyLoginData.accessToken);
                const revertResponse = await changePasswordApi.changePassword({
                    oldPassword: newPassword,
                    newPassword: currentPassword,
                    confirmPassword: currentPassword
                });
                (0, test_1.expect)(revertResponse.status()).toBe(200);
                Logger_1.logger.info(`Revert completed successfully for user: ${username}`);
            }
            catch (error) {
                Logger_1.logger.error(`Exception in E2E password change flow for user ${username}: ${error.message}`);
                ReportManager_1.ReportManager.addResult({
                    username,
                    testCaseName: 'E2E Password Rotation Flow',
                    status: 'FAILED',
                    statusCode,
                    responseTimeMs: Date.now() - startTime,
                    errorMessage: error.message,
                    timestamp: new Date().toISOString()
                });
                throw error;
            }
        }
    });
    test_1.test.describe('Negative Validation Scenarios', () => {
        let apiClient;
        let loginApi;
        let changePasswordApi;
        let testUser;
        test_1.test.beforeAll(async () => {
            // Use the first user in Excel for negative validations
            (0, test_1.expect)(users.length).toBeGreaterThan(0);
            testUser = users[0];
        });
        test_1.test.beforeEach(async ({ request }) => {
            apiClient = new ApiClient_1.ApiClient(request);
            loginApi = new LoginAPI_1.LoginAPI(apiClient);
            changePasswordApi = new ChangePasswordAPI_1.ChangePasswordAPI(apiClient);
            // Authenticate to get valid token
            const loginResponse = await loginApi.login({
                username: testUser.username,
                password: testUser.currentPassword
            });
            (0, test_1.expect)(loginResponse.status()).toBe(200);
            const data = await loginResponse.json();
            apiClient.setToken(data.accessToken);
        });
        (0, test_1.test)('Negative Case - Invalid Old Password', async () => {
            const startTime = Date.now();
            const response = await changePasswordApi.changePassword({
                oldPassword: 'WrongOldPassword@999',
                newPassword: testUser.newPassword,
                confirmPassword: testUser.newPassword
            });
            const elapsed = Date.now() - startTime;
            (0, test_1.expect)(response.status()).toBe(400);
            const data = await response.json();
            (0, test_1.expect)(data.error).toContain('Incorrect current password');
            ReportManager_1.ReportManager.addResult({
                username: testUser.username,
                testCaseName: 'Negative - Invalid Old Password',
                status: 'PASSED',
                statusCode: response.status(),
                responseTimeMs: elapsed,
                timestamp: new Date().toISOString()
            });
        });
        (0, test_1.test)('Negative Case - Empty Password Fields', async () => {
            const startTime = Date.now();
            const response = await changePasswordApi.changePassword({
                oldPassword: '',
                newPassword: '',
                confirmPassword: ''
            });
            const elapsed = Date.now() - startTime;
            (0, test_1.expect)(response.status()).toBe(400);
            const data = await response.json();
            (0, test_1.expect)(data.error).toContain('Passwords cannot be empty');
            ReportManager_1.ReportManager.addResult({
                username: testUser.username,
                testCaseName: 'Negative - Empty Password Fields',
                status: 'PASSED',
                statusCode: response.status(),
                responseTimeMs: elapsed,
                timestamp: new Date().toISOString()
            });
        });
        (0, test_1.test)('Negative Case - Password Policy Violation', async () => {
            const startTime = Date.now();
            // "simple" fails policy
            const response = await changePasswordApi.changePassword({
                oldPassword: testUser.currentPassword,
                newPassword: 'simple',
                confirmPassword: 'simple'
            });
            const elapsed = Date.now() - startTime;
            (0, test_1.expect)(response.status()).toBe(400);
            const data = await response.json();
            (0, test_1.expect)(data.error).toContain('Password policy violation');
            ReportManager_1.ReportManager.addResult({
                username: testUser.username,
                testCaseName: 'Negative - Password Policy Violation',
                status: 'PASSED',
                statusCode: response.status(),
                responseTimeMs: elapsed,
                timestamp: new Date().toISOString()
            });
        });
        (0, test_1.test)('Negative Case - Unauthorized Token', async () => {
            const startTime = Date.now();
            // Pass invalid token explicitly
            const response = await changePasswordApi.changePassword({
                oldPassword: testUser.currentPassword,
                newPassword: testUser.newPassword,
                confirmPassword: testUser.newPassword
            }, 'invalid-token');
            const elapsed = Date.now() - startTime;
            (0, test_1.expect)(response.status()).toBe(401);
            const data = await response.json();
            (0, test_1.expect)(data.error).toContain('Unauthorized token');
            ReportManager_1.ReportManager.addResult({
                username: testUser.username,
                testCaseName: 'Negative - Unauthorized Token',
                status: 'PASSED',
                statusCode: response.status(),
                responseTimeMs: elapsed,
                timestamp: new Date().toISOString()
            });
        });
        (0, test_1.test)('Negative Case - Expired Token', async () => {
            const startTime = Date.now();
            // Pass expired token explicitly
            const response = await changePasswordApi.changePassword({
                oldPassword: testUser.currentPassword,
                newPassword: testUser.newPassword,
                confirmPassword: testUser.newPassword
            }, 'expired-token');
            const elapsed = Date.now() - startTime;
            (0, test_1.expect)(response.status()).toBe(401);
            const data = await response.json();
            (0, test_1.expect)(data.error).toContain('Token has expired');
            ReportManager_1.ReportManager.addResult({
                username: testUser.username,
                testCaseName: 'Negative - Expired Token',
                status: 'PASSED',
                statusCode: response.status(),
                responseTimeMs: elapsed,
                timestamp: new Date().toISOString()
            });
        });
        (0, test_1.test)('Negative Case - Invalid User Login', async () => {
            const startTime = Date.now();
            const response = await loginApi.login({
                username: 'nonexistent_user',
                password: 'Password123!'
            });
            const elapsed = Date.now() - startTime;
            (0, test_1.expect)(response.status()).toBe(404);
            const data = await response.json();
            (0, test_1.expect)(data.error).toContain('User not found');
            ReportManager_1.ReportManager.addResult({
                username: 'nonexistent_user',
                testCaseName: 'Negative - Invalid User Login',
                status: 'PASSED',
                statusCode: response.status(),
                responseTimeMs: elapsed,
                timestamp: new Date().toISOString()
            });
        });
        (0, test_1.test)('Negative Case - Missing Required Fields on Change Password', async () => {
            const startTime = Date.now();
            // Omit oldPassword
            const response = await changePasswordApi.changePassword({
                newPassword: testUser.newPassword,
                confirmPassword: testUser.newPassword
            });
            const elapsed = Date.now() - startTime;
            (0, test_1.expect)(response.status()).toBe(400);
            const data = await response.json();
            (0, test_1.expect)(data.error).toContain('Missing required fields');
            ReportManager_1.ReportManager.addResult({
                username: testUser.username,
                testCaseName: 'Negative - Missing Required Fields',
                status: 'PASSED',
                statusCode: response.status(),
                responseTimeMs: elapsed,
                timestamp: new Date().toISOString()
            });
        });
    });
});
