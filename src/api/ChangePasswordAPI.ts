import { ApiClient } from './ApiClient';
import { ChangePasswordRequest } from '../models/ChangePasswordRequest';
import { APIResponse } from '@playwright/test';

export class ChangePasswordAPI {
  private apiClient: ApiClient;

  constructor(apiClient: ApiClient) {
    this.apiClient = apiClient;
  }

  /**
   * Updates password via POST /api/change-password
   * @param payload ChangePasswordRequest payload
   * @param token Optional overrides token (e.g. for testing unauthorized/expired requests)
   * @returns Playwright APIResponse
   */
  public async changePassword(payload: ChangePasswordRequest, token?: string): Promise<APIResponse> {
    const options: any = { data: payload };
    if (token !== undefined) {
      options.headers = {
        'Authorization': token ? `Bearer ${token}` : ''
      };
    }
    return this.apiClient.post('/api/change-password', options);
  }
}
