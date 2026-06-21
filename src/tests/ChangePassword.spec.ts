import { test, expect } from '@playwright/test';
import { ApiClient } from '../api/ApiClient';
import { LoginAPI } from '../api/LoginAPI';
import { ChangePasswordAPI } from '../api/ChangePasswordAPI';
import { ExcelReader, UserCredentials } from '../utils/ExcelReader';
import { ReportManager } from '../utils/ReportManager';
import { logger } from '../utils/Logger';
import * as path from 'path';

const excelPath = path.resolve(__dirname, '../data/users.xlsx');

test.describe('Change Password API Automation Framework', () => {
  let users: UserCredentials[] = [];

  test.beforeAll(async () => {
    // Read test accounts from Excel
    try {
      users = await ExcelReader.readUsersFromExcel(excelPath);
    } catch (error: any) {
      logger.error(`Failed to parse users from Excel: ${error.message}`);
      throw error;
    }
  });

  test.afterAll(async () => {
    // Generate final Excel test execution report
    await ReportManager.generateExcelReport();
  });

  // Dynamic test suite generation from Excel data
  test('E2E Password Rotation Flow (Positive Cases)', async ({ request }) => {
    test.step('Validate user count', () => {
      expect(users.length).toBeGreaterThan(0);
    });

    for (const user of users) {
      const apiClient = new ApiClient(request);
      const loginApi = new LoginAPI(apiClient);
      const changePasswordApi = new ChangePasswordAPI(apiClient);
      
      const username = user.username;
      const currentPassword = user.currentPassword;
      const newPassword = user.newPassword;

      logger.info(`--- Starting E2E password change flow for user: ${username} ---`);

      let startTime = Date.now();
      let responseTime = 0;
      let statusCode = 0;

      try {
        // Step 1: Login with current password
        startTime = Date.now();
        const loginResponse = await loginApi.login({ username, password: currentPassword });
        responseTime = Date.now() - startTime;
        statusCode = loginResponse.status();

        expect(statusCode).toBe(200);
        const loginData = await loginResponse.json();
        expect(loginData.accessToken).toBeDefined();
        expect(loginData.refreshToken).toBeDefined();

        const token = loginData.accessToken;
        apiClient.setToken(token);

        ReportManager.addResult({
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

        expect(statusCode).toBe(200);
        const changeData = await changeResponse.json();
        expect(changeData.message).toContain('Password changed successfully');

        ReportManager.addResult({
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

        expect(statusCode).toBe(200);
        const verifyLoginData = await verifyLoginResponse.json();
        expect(verifyLoginData.accessToken).toBeDefined();

        ReportManager.addResult({
          username,
          testCaseName: 'Verify Login with New Password',
          status: 'PASSED',
          statusCode,
          responseTimeMs: responseTime,
          timestamp: new Date().toISOString()
        });

        // Step 4: Revert password back to original (Self-Cleanup)
        logger.info(`Reverting password back to original for database consistency...`);
        apiClient.setToken(verifyLoginData.accessToken);
        const revertResponse = await changePasswordApi.changePassword({
          oldPassword: newPassword,
          newPassword: currentPassword,
          confirmPassword: currentPassword
        });
        expect(revertResponse.status()).toBe(200);
        logger.info(`Revert completed successfully for user: ${username}`);

      } catch (error: any) {
        logger.error(`Exception in E2E password change flow for user ${username}: ${error.message}`);
        ReportManager.addResult({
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

  test.describe('Negative Validation Scenarios', () => {
    let apiClient: ApiClient;
    let loginApi: LoginAPI;
    let changePasswordApi: ChangePasswordAPI;
    let testUser: UserCredentials;

    test.beforeAll(async () => {
      // Use the first user in Excel for negative validations
      expect(users.length).toBeGreaterThan(0);
      testUser = users[0];
    });

    test.beforeEach(async ({ request }) => {
      apiClient = new ApiClient(request);
      loginApi = new LoginAPI(apiClient);
      changePasswordApi = new ChangePasswordAPI(apiClient);

      // Authenticate to get valid token
      const loginResponse = await loginApi.login({
        username: testUser.username,
        password: testUser.currentPassword
      });
      expect(loginResponse.status()).toBe(200);
      const data = await loginResponse.json();
      apiClient.setToken(data.accessToken);
    });

    test('Negative Case - Invalid Old Password', async () => {
      const startTime = Date.now();
      const response = await changePasswordApi.changePassword({
        oldPassword: 'WrongOldPassword@999',
        newPassword: testUser.newPassword,
        confirmPassword: testUser.newPassword
      });
      const elapsed = Date.now() - startTime;

      expect(response.status()).toBe(400);
      const data = await response.json();
      expect(data.error).toContain('Incorrect current password');

      ReportManager.addResult({
        username: testUser.username,
        testCaseName: 'Negative - Invalid Old Password',
        status: 'PASSED',
        statusCode: response.status(),
        responseTimeMs: elapsed,
        timestamp: new Date().toISOString()
      });
    });

    test('Negative Case - Empty Password Fields', async () => {
      const startTime = Date.now();
      const response = await changePasswordApi.changePassword({
        oldPassword: '',
        newPassword: '',
        confirmPassword: ''
      });
      const elapsed = Date.now() - startTime;

      expect(response.status()).toBe(400);
      const data = await response.json();
      expect(data.error).toContain('Passwords cannot be empty');

      ReportManager.addResult({
        username: testUser.username,
        testCaseName: 'Negative - Empty Password Fields',
        status: 'PASSED',
        statusCode: response.status(),
        responseTimeMs: elapsed,
        timestamp: new Date().toISOString()
      });
    });

    test('Negative Case - Password Policy Violation', async () => {
      const startTime = Date.now();
      // "simple" fails policy
      const response = await changePasswordApi.changePassword({
        oldPassword: testUser.currentPassword,
        newPassword: 'simple',
        confirmPassword: 'simple'
      });
      const elapsed = Date.now() - startTime;

      expect(response.status()).toBe(400);
      const data = await response.json();
      expect(data.error).toContain('Password policy violation');

      ReportManager.addResult({
        username: testUser.username,
        testCaseName: 'Negative - Password Policy Violation',
        status: 'PASSED',
        statusCode: response.status(),
        responseTimeMs: elapsed,
        timestamp: new Date().toISOString()
      });
    });

    test('Negative Case - Unauthorized Token', async () => {
      const startTime = Date.now();
      // Pass invalid token explicitly
      const response = await changePasswordApi.changePassword({
        oldPassword: testUser.currentPassword,
        newPassword: testUser.newPassword,
        confirmPassword: testUser.newPassword
      }, 'invalid-token');
      const elapsed = Date.now() - startTime;

      expect(response.status()).toBe(401);
      const data = await response.json();
      expect(data.error).toContain('Unauthorized token');

      ReportManager.addResult({
        username: testUser.username,
        testCaseName: 'Negative - Unauthorized Token',
        status: 'PASSED',
        statusCode: response.status(),
        responseTimeMs: elapsed,
        timestamp: new Date().toISOString()
      });
    });

    test('Negative Case - Expired Token', async () => {
      const startTime = Date.now();
      // Pass expired token explicitly
      const response = await changePasswordApi.changePassword({
        oldPassword: testUser.currentPassword,
        newPassword: testUser.newPassword,
        confirmPassword: testUser.newPassword
      }, 'expired-token');
      const elapsed = Date.now() - startTime;

      expect(response.status()).toBe(401);
      const data = await response.json();
      expect(data.error).toContain('Token has expired');

      ReportManager.addResult({
        username: testUser.username,
        testCaseName: 'Negative - Expired Token',
        status: 'PASSED',
        statusCode: response.status(),
        responseTimeMs: elapsed,
        timestamp: new Date().toISOString()
      });
    });

    test('Negative Case - Invalid User Login', async () => {
      const startTime = Date.now();
      const response = await loginApi.login({
        username: 'nonexistent_user',
        password: 'Password123!'
      });
      const elapsed = Date.now() - startTime;

      expect(response.status()).toBe(404);
      const data = await response.json();
      expect(data.error).toContain('User not found');

      ReportManager.addResult({
        username: 'nonexistent_user',
        testCaseName: 'Negative - Invalid User Login',
        status: 'PASSED',
        statusCode: response.status(),
        responseTimeMs: elapsed,
        timestamp: new Date().toISOString()
      });
    });

    test('Negative Case - Missing Required Fields on Change Password', async () => {
      const startTime = Date.now();
      // Omit oldPassword
      const response = await changePasswordApi.changePassword({
        newPassword: testUser.newPassword,
        confirmPassword: testUser.newPassword
      } as any);
      const elapsed = Date.now() - startTime;

      expect(response.status()).toBe(400);
      const data = await response.json();
      expect(data.error).toContain('Missing required fields');

      ReportManager.addResult({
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
