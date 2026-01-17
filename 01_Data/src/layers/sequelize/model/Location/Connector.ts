// Copyright Contributors to the CitrineOS Project
//
// SPDX-License-Identifier: Apache 2.0

import { OCPP1_6, OCPP1_6_Namespace } from '@citrineos/base';
import { BelongsTo, Column, DataType, ForeignKey, Table } from 'sequelize-typescript';
import { ChargingStation } from './ChargingStation';
import { BaseModelWithTenant } from '../BaseModelWithTenant';
import { UserChargingSessions } from '../User/UserChargingSessions';

@Table
export class Connector extends BaseModelWithTenant {
  static readonly MODEL_NAME: string = OCPP1_6_Namespace.Connector;

  @ForeignKey(() => ChargingStation)
  @Column({
    unique: 'stationId_connectorId',
    allowNull: false,
    type: DataType.STRING,
  })
  declare stationId: string;

  @Column({
    unique: 'stationId_connectorId',
    allowNull: false,
    type: DataType.INTEGER,
  })
  declare connectorId: number;

  @Column(DataType.ENUM(...Object.values(OCPP1_6.StatusNotificationRequestStatus)))
  declare status: OCPP1_6.StatusNotificationRequestStatus;

  @Column(DataType.ENUM(...Object.values(OCPP1_6.StatusNotificationRequestErrorCode)))
  declare errorCode: OCPP1_6.StatusNotificationRequestErrorCode;

  @Column({
    type: DataType.DATE,
    get() {
      const value = this.getDataValue('timestamp');
      return value ? value.toISOString() : null;
    },
  })
  declare timestamp: string | null;

  @Column(DataType.STRING)
  declare info?: string | null;

  @Column(DataType.STRING)
  declare vendorId?: string | null;

  @Column(DataType.STRING)
  declare vendorErrorCode?: string | null;

  @Column(DataType.ENUM('Type1', 'Type2', 'GB/T', 'CHAdeMO', 'CCS1', 'CCS2', 'Tesla'))
  declare connectorType?: 'Type1' | 'Type2' | 'GB/T' | 'CHAdeMO' | 'CCS1' | 'CCS2' | 'Tesla' | null;

  @Column(DataType.ENUM('AC', 'DC'))
  declare powerType?: 'AC' | 'DC' | null;

  @Column(DataType.DECIMAL)
  declare maxPower?: number | null;

  @Column(DataType.DECIMAL)
  declare maxVoltage?: number | null;

  @Column(DataType.DECIMAL)
  declare maxAmperage?: number | null;

  @Column(DataType.TEXT)
  declare description?: string | null;

  @Column(DataType.DECIMAL(10, 2))
  declare costPerKwh?: number | null;

  @Column(DataType.DECIMAL(10, 2))
  declare energyCostPerKwh?: number | null;

  @Column(DataType.DECIMAL(10, 2))
  declare sessionProfit?: number | null;

  @ForeignKey(() => UserChargingSessions)
  @Column(DataType.UUID)
  declare activeSessionId?: string | null;

  @BelongsTo(() => ChargingStation)
  declare chargingStation?: ChargingStation;

  @BelongsTo(() => UserChargingSessions)
  declare activeSession?: UserChargingSessions;
}
