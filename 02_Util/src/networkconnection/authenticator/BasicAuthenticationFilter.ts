import { ILogObj, Logger } from 'tslog';
import { CryptoUtils, IDeviceModelRepository } from '@citrineos/data';
import { IncomingMessage } from 'http';
import { extractBasicCredentials } from '../../util/RequestOperations';
import { AuthenticatorFilter } from './AuthenticatorFilter';
import { AuthenticationOptions, OCPP2_0_1 } from '@citrineos/base';
import { UpgradeAuthenticationError } from './errors/AuthenticationError';

/**
 * Filter used to authenticate incoming HTTP requests based on basic authorization header.
 * It only applies when the security profile is set to 1 or 2.
 */
export class BasicAuthenticationFilter extends AuthenticatorFilter {
  private _deviceModelRepository: IDeviceModelRepository;

  constructor(deviceModelRepository: IDeviceModelRepository, logger?: Logger<ILogObj>) {
    super(logger);
    this._deviceModelRepository = deviceModelRepository;
  }

  protected shouldFilter(options: AuthenticationOptions): boolean {
    return (
      options.securityProfile === 0 ||
      options.securityProfile === 1 ||
      options.securityProfile === 2
    );
  }

  protected async filter(
    tenantId: number,
    identifier: string,
    request: IncomingMessage,
  ): Promise<void> {
    const { username, password } = extractBasicCredentials(request);
    if (!username || !password) {
      throw new UpgradeAuthenticationError('Auth header missing or incorrectly formatted');
    }

    if (username !== identifier || !(await this._isPasswordValid(tenantId, username, password))) {
      throw new UpgradeAuthenticationError(`Unauthorized ${identifier}`);
    }
  }

  private async _isPasswordValid(tenantId: number, username: string, password: string) {
    const envPasswordHash = process.env.CITRINEOS_CHARGEPOINT_PASSWORD_HASH;

    if (!envPasswordHash) {
      this._logger.warn('CITRINEOS_CHARGEPOINT_PASSWORD_HASH environment variable not set');
      return false;
    }

    // Use CryptoUtils to compare the provided password with the stored hash
    return CryptoUtils.isPasswordMatch(envPasswordHash, password);
  }
}
