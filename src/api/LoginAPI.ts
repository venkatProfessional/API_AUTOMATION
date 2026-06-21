import { ApiClient } from './ApiClient';
import { LoginRequest } from '../models/LoginRequest';
import { APIResponse } from '@playwright/test';

export class LoginAPI {
  private apiClient: ApiClient;

  constructor(apiClient: ApiClient) {
    this.apiClient = apiClient;
  }

  /**
   * Logs in a user via POST /api/login
   * @param payload LoginRequest payload
   * @returns Playwright APIResponse
   */
  public async login(payload: LoginRequest): Promise<APIResponse> {
    return this.apiClient.post('/api/login', { data: payload });
  }
}
