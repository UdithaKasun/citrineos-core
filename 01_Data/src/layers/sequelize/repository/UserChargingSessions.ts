// Copyright Contributors to the CitrineOS Project
//
// SPDX-License-Identifier: Apache 2.0

import { SequelizeRepository } from './Base';
import { BootstrapConfig } from '@citrineos/base';
import { Sequelize } from 'sequelize-typescript';
import { ILogObj, Logger } from 'tslog';
import { UserChargingSessions } from '../model/User';
import { Authorization, IdToken } from '../model/Authorization';

export class SequelizeUserChargingSessionsRepository extends SequelizeRepository<UserChargingSessions> {
  constructor(config: BootstrapConfig, logger?: Logger<ILogObj>, sequelizeInstance?: Sequelize) {
    super(config, UserChargingSessions.MODEL_NAME, logger, sequelizeInstance);
  }

  async findChargingSessionByIdTokenAndConnectorId(
    idToken: string,
    connectorId: number,
  ): Promise<UserChargingSessions | null> {
    return (await this.s.models[UserChargingSessions.MODEL_NAME].findOne({
      where: { connectorId },
      include: [
        {
          model: Authorization,
          required: true,
          include: [
            {
              model: IdToken,
              required: true,
              where: {
                idToken: idToken,
              },
            },
          ],
        },
      ],
      logging: console.log,
    })) as UserChargingSessions | null;
  }

  async findChargingSessionByUserId(userId: string): Promise<UserChargingSessions[]> {
    return (await this.s.models[UserChargingSessions.MODEL_NAME].findAll({
      where: { userId },
      order: [['createdAt', 'DESC']],
    })) as UserChargingSessions[];
  }

  async findChargingSessionByTransactionId(
    transactionId: number,
  ): Promise<UserChargingSessions | null> {
    return (await this.s.models[UserChargingSessions.MODEL_NAME].findOne({
      where: { transactionId },
    })) as UserChargingSessions | null;
  }

  async updateChargingSessionByIdTokenAndConnectorId(
    idToken: string,
    connectorId: number,
    data: Partial<UserChargingSessions>,
  ): Promise<UserChargingSessions | null> {
    const session = await this.findChargingSessionByIdTokenAndConnectorId(idToken, connectorId);
    if (session) {
      await session.update(data);
      return session;
    }
    return null;
  }

  async updateChargingSessionByUserId(
    userId: string,
    data: Partial<UserChargingSessions>,
  ): Promise<[number, UserChargingSessions[]]> {
    return (await this.s.models[UserChargingSessions.MODEL_NAME].update(data, {
      where: { userId },
      returning: true,
    })) as [number, UserChargingSessions[]];
  }

  async updateChargingSessionByTransactionId(
    transactionId: number,
    data: Partial<UserChargingSessions>,
  ): Promise<UserChargingSessions | null> {
    const [count, sessions] = (await this.s.models[UserChargingSessions.MODEL_NAME].update(data, {
      where: { transactionId },
      returning: true,
    })) as [number, UserChargingSessions[]];
    return count > 0 ? sessions[0] : null;
  }

  async findChargingSessionByRemoteStartRequestId(
    remoteStartRequestId: string,
  ): Promise<UserChargingSessions | null> {
    return (await this.s.models[UserChargingSessions.MODEL_NAME].findOne({
      where: { remoteStartRequestId },
    })) as UserChargingSessions | null;
  }

  async updateChargingSessionByRemoteStartRequestId(
    remoteStartRequestId: string,
    data: Partial<UserChargingSessions>,
  ): Promise<UserChargingSessions | null> {
    const [count, sessions] = (await this.s.models[UserChargingSessions.MODEL_NAME].update(data, {
      where: { remoteStartRequestId },
      returning: true,
    })) as [number, UserChargingSessions[]];
    return count > 0 ? sessions[0] : null;
  }

  async findChargingSessionByRemoteStopRequestId(
    remoteStopRequestId: string,
  ): Promise<UserChargingSessions | null> {
    return (await this.s.models[UserChargingSessions.MODEL_NAME].findOne({
      where: { remoteStopRequestId },
    })) as UserChargingSessions | null;
  }

  async updateChargingSessionByRemoteStopRequestId(
    remoteStopRequestId: string,
    data: Partial<UserChargingSessions>,
  ): Promise<UserChargingSessions | null> {
    const [count, sessions] = (await this.s.models[UserChargingSessions.MODEL_NAME].update(data, {
      where: { remoteStopRequestId },
      returning: true,
    })) as [number, UserChargingSessions[]];
    return count > 0 ? sessions[0] : null;
  }

  async findActiveChargingSessionByStationAndConnector(
    stationId: string,
    connectorId: number,
  ): Promise<UserChargingSessions | null> {
    return (await this.s.models[UserChargingSessions.MODEL_NAME].findOne({
      where: {
        stationId,
        connectorId,
        isActive: true,
      },
    })) as UserChargingSessions | null;
  }

  async findChargingSessionByAuthorizationRequestId(
    authorizationRequestId: string,
  ): Promise<UserChargingSessions | null> {
    return (await this.s.models[UserChargingSessions.MODEL_NAME].findOne({
      where: { authorizationRequestId },
    })) as UserChargingSessions | null;
  }

  async updateChargingSessionByAuthorizationRequestId(
    authorizationRequestId: string,
    data: Partial<UserChargingSessions>,
  ): Promise<UserChargingSessions | null> {
    const session = await this.findChargingSessionByAuthorizationRequestId(authorizationRequestId);
    if (session) {
      await session.update(data);
      return session;
    }
    return null;
  }

  async findActiveChargingSessionByIdTagAndStation(
    idToken: string,
    stationId: string,
  ): Promise<UserChargingSessions | null> {
    return (await this.s.models[UserChargingSessions.MODEL_NAME].findOne({
      where: {
        stationId,
        isActive: true,
      },
      include: [
        {
          model: Authorization,
          required: true,
          include: [
            {
              model: IdToken,
              required: true,
              where: {
                idToken: idToken,
              },
            },
          ],
        },
      ],
    })) as UserChargingSessions | null;
  }

  async updateActiveChargingSessionByStationAndConnector(
    stationId: string,
    connectorId: number,
    data: Partial<UserChargingSessions>,
  ): Promise<UserChargingSessions | null> {
    const session = await this.findActiveChargingSessionByStationAndConnector(
      stationId,
      connectorId,
    );
    if (session) {
      await session.update(data);
      return session;
    }
    return null;
  }
}
