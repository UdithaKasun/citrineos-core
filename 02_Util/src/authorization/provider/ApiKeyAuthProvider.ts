/*
 * // Copyright Contributors to the CitrineOS Project
 * //
 * // SPDX-License-Identifier: Apache 2.0
 *
 */

import { FastifyRequest } from 'fastify';
import { ILogObj, Logger } from 'tslog';
import {
  ApiAuthenticationResult,
  ApiAuthorizationResult,
  IApiAuthProvider,
  UserInfo,
} from '@citrineos/base';

export interface ApiKeyConfig {
  // Client ID for API key authentication
  clientId: string;

  // API key for authentication
  apiKey: string;
}

/**
 * API Key authentication provider implementation
 * Authenticates requests using client ID and API key from headers or query parameters
 */
export class ApiKeyAuthProvider implements IApiAuthProvider {
  private readonly _config: ApiKeyConfig;
  private readonly _logger: Logger<ILogObj>;
  private readonly _defaultTenantId: string = '1'; //TODO get default from config

  /**
   * Creates a new API Key authentication provider
   *
   * @param config API Key configuration
   * @param logger Optional logger instance
   */
  constructor(config: ApiKeyConfig, logger?: Logger<ILogObj>) {
    this._config = config;

    this._logger = logger
      ? logger.getSubLogger({ name: this.constructor.name })
      : new Logger<ILogObj>({ name: this.constructor.name });

    this._logger.info('API Key auth provider initialized');
  }

  /**
   * Extracts the client ID and API key from request headers
   * Looks for:
   * - Headers: X-Client-Id and X-Api-Key
   *
   * @param request Fastify request
   * @returns Combined client ID and API key as token string, or null if not found
   */
  async extractToken(request: FastifyRequest): Promise<string | null> {
    // Extract from headers only
    const clientId = request.headers['x-client-id'] as string;
    const apiKey = request.headers['x-api-key'] as string;

    if (!clientId || !apiKey) {
      this._logger.warn('Missing X-Client-Id or X-Api-Key header in request');
      return null;
    }

    // Combine client ID and API key into a single token string
    // Format: clientId:apiKey
    const token = `${clientId}:${apiKey}`;
    this._logger.debug('Extracted API key credentials from request headers');
    return token;
  }

  /**
   * Authenticates using client ID and API key
   *
   * @param token Combined client ID and API key in format "clientId:apiKey"
   * @returns Authentication result with user info if successful
   */
  async authenticateToken(token: string): Promise<ApiAuthenticationResult> {
    try {
      // Parse the token (format: clientId:apiKey)
      const [clientId, apiKey] = token.split(':');

      if (!clientId || !apiKey) {
        throw new Error('Invalid token format');
      }

      // Validate client ID and API key
      if (clientId !== this._config.clientId || apiKey !== this._config.apiKey) {
        this._logger.warn('Invalid client ID or API key provided');
        return ApiAuthenticationResult.failure('Invalid client ID or API key');
      }

      this._logger.debug(`API key authentication successful for client: ${clientId}`);

      // Create user info from validated credentials
      const user: UserInfo = {
        id: clientId,
        name: `API Client: ${clientId}`,
        email: `${clientId}@api.client`,
        roles: ['api_client', 'user'],
        tenantId: this._defaultTenantId,
        metadata: {
          authenticationType: 'api_key',
          clientId: clientId,
        },
      };

      return ApiAuthenticationResult.success(user);
    } catch (error) {
      this._logger.error('API key authentication failed:', error);
      return ApiAuthenticationResult.failure(
        error instanceof Error ? error.message : 'Invalid credentials',
      );
    }
  }

  /**
   * Authorizes a user for a specific request
   * For API key authentication, all authenticated users are authorized
   * You can customize this to add more granular permission checks
   *
   * @param user User information
   * @param request Fastify request
   * @returns Authorization result
   */
  async authorizeUser(user: UserInfo, request: FastifyRequest): Promise<ApiAuthorizationResult> {
    try {
      this._logger.debug(`API key authorization for ${user.id} - ${request.method} ${request.url}`);

      // For basic API key auth, any authenticated user is authorized
      // You can add custom authorization logic here based on:
      // - request.url
      // - request.method
      // - user.roles
      // - user.metadata

      return ApiAuthorizationResult.success();
    } catch (error) {
      this._logger.error('Authorization error:', error);
      return ApiAuthorizationResult.failure(
        `Authorization error: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }
}
