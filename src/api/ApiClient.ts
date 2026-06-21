import { APIRequestContext, APIResponse } from '@playwright/test';
import { logger } from '../utils/Logger';
import { ConfigManager } from '../utils/ConfigManager';

export interface RequestOptions {
  headers?: Record<string, string>;
  data?: any;
  params?: Record<string, string | number | boolean>;
}

export class ApiClient {
  private requestContext: APIRequestContext;
  private token: string | null = null;

  constructor(requestContext: APIRequestContext) {
    this.requestContext = requestContext;
  }

  public setToken(token: string): void {
    this.token = token;
  }

  public clearToken(): void {
    this.token = null;
  }

  public async get(url: string, options: RequestOptions = {}): Promise<APIResponse> {
    return this.sendRequest('GET', url, options);
  }

  public async post(url: string, options: RequestOptions = {}): Promise<APIResponse> {
    return this.sendRequest('POST', url, options);
  }

  public async put(url: string, options: RequestOptions = {}): Promise<APIResponse> {
    return this.sendRequest('PUT', url, options);
  }

  public async delete(url: string, options: RequestOptions = {}): Promise<APIResponse> {
    return this.sendRequest('DELETE', url, options);
  }

  private async sendRequest(method: string, url: string, options: RequestOptions): Promise<APIResponse> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    if (options.headers) {
      Object.assign(headers, options.headers);
    }

    const requestData = {
      headers,
      data: options.data,
      params: options.params,
      timeout: ConfigManager.timeout,
    };

    const startTime = Date.now();
    logger.info(`Sending Request: [${method}] ${ConfigManager.baseUrl}${url}`);
    logger.debug(`Request Headers: ${JSON.stringify(headers)}`);
    if (options.data) {
      logger.debug(`Request Payload: ${JSON.stringify(options.data)}`);
    }

    try {
      let response: APIResponse;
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
      } catch {
        responseBody = '[Unparsable Binary Data]';
      }

      logger.info(`Received Response: [${status} ${statusText}] in ${elapsed}ms`);
      logger.debug(`Response Headers: ${JSON.stringify(response.headers())}`);
      logger.debug(`Response Body: ${responseBody}`);

      return response;
    } catch (error: any) {
      const elapsed = Date.now() - startTime;
      logger.error(`Exception encountered during request [${method}] ${url} in ${elapsed}ms: ${error.message}`);
      throw error;
    }
  }
}
