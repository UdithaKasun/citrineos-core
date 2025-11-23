// Copyright (c) 2023 S44, LLC
// Copyright Contributors to the CitrineOS Project
//
// SPDX-License-Identifier: Apache 2.0

import { FastifyInstance } from 'fastify';
import { ILogObj, Logger } from 'tslog';
import { IEVDriverModuleApi } from '../interface';
import { EVDriverModule } from '../module';
import {
  AbstractModuleApi,
  AsMessageEndpoint,
  CallAction,
  DEFAULT_TENANT_ID,
  IMessageConfirmation,
  OCPP1_6,
  OCPP1_6_CallAction,
  OCPPVersion,
} from '@citrineos/base';
import { v4 as uuidv4 } from 'uuid';
import { Connector, SessionStatus } from '@citrineos/data';

export class EVDriverOcpp16Api
  extends AbstractModuleApi<EVDriverModule>
  implements IEVDriverModuleApi
{
  /**
   * Constructs a new instance of the class.
   *
   * @param {EVDriverModule} evDriverModule - The EVDriver module.
   * @param {FastifyInstance} server - The Fastify server instance.
   * @param {Logger<ILogObj>} [logger] - The logger for logging.
   */
  constructor(evDriverModule: EVDriverModule, server: FastifyInstance, logger?: Logger<ILogObj>) {
    super(evDriverModule, server, OCPPVersion.OCPP1_6, logger);
  }

  @AsMessageEndpoint(
    OCPP1_6_CallAction.RemoteStartTransaction,
    OCPP1_6.RemoteStartTransactionRequestSchema,
  )
  async remoteStartTransaction(
    identifier: string[],
    request: OCPP1_6.RemoteStartTransactionRequest,
    callbackUrl?: string,
    tenantId: number = DEFAULT_TENANT_ID,
  ): Promise<IMessageConfirmation[]> {
    const results = identifier.map(async (id) => {
      const correlationId = uuidv4();
      const confirmation = await this._module.sendCall(
        id,
        tenantId,
        OCPPVersion.OCPP1_6,
        OCPP1_6_CallAction.RemoteStartTransaction,
        request,
        callbackUrl,
        correlationId,
      );

      // Update UserChargingSessions with remoteStartRequestId or error
      if (confirmation.success) {
        // Find the session first to get its id
        const session =
          await this._module.userChargingSessionsRepository.findChargingSessionByIdTokenAndConnectorId(
            request.idTag,
            request.connectorId!,
          );

        if (session) {
          await session.update({
            remoteStartRequestId: correlationId,
            status: SessionStatus.REMOTE_START_REQUESTED,
          });

          // Update Connector's activeSessionId
          await Connector.update(
            { activeSessionId: session.id },
            {
              where: {
                stationId: id,
                connectorId: request.connectorId,
              },
            },
          );
        }
      } else {
        await this._module.userChargingSessionsRepository.updateChargingSessionByIdTokenAndConnectorId(
          request.idTag,
          request.connectorId!,
          {
            remoteStartRequestError: confirmation.payload as string,
            status: SessionStatus.FAILED,
          },
        );
      }

      return confirmation;
    });
    return Promise.all(results);
  }

  @AsMessageEndpoint(
    OCPP1_6_CallAction.RemoteStopTransaction,
    OCPP1_6.RemoteStopTransactionRequestSchema,
  )
  async remoteStopTransaction(
    identifier: string[],
    request: OCPP1_6.RemoteStopTransactionRequest,
    callbackUrl?: string,
    tenantId: number = DEFAULT_TENANT_ID,
  ): Promise<IMessageConfirmation[]> {
    const results = identifier.map(async (id) => {
      const correlationId = uuidv4();
      const confirmation = await this._module.sendCall(
        id,
        tenantId,
        OCPPVersion.OCPP1_6,
        OCPP1_6_CallAction.RemoteStopTransaction,
        request,
        callbackUrl,
        correlationId,
      );

      // Update UserChargingSessions with remoteStopRequestId or error
      if (confirmation.success) {
        await this._module.userChargingSessionsRepository.updateChargingSessionByTransactionId(
          request.transactionId,
          {
            remoteStopRequestId: correlationId,
            status: SessionStatus.REMOTE_STOP_REQUESTED,
          },
        );
      } else {
        await this._module.userChargingSessionsRepository.updateChargingSessionByTransactionId(
          request.transactionId,
          {
            remoteStopRequestError: confirmation.payload as string,
            status: SessionStatus.FAILED,
          },
        );
      }

      return confirmation;
    });
    return Promise.all(results);
  }

  /**
   * Overrides superclass method to generate the URL path based on the input {@link CallAction}
   * and the module's endpoint prefix configuration.
   *
   * @param {CallAction} input - The input {@link CallAction}.
   * @return {string} - The generated URL path.
   */
  protected _toMessagePath(input: CallAction): string {
    const endpointPrefix = this._module.config.modules.evdriver.endpointPrefix;
    return super._toMessagePath(input, endpointPrefix);
  }
}
