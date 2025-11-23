// Copyright Contributors to the CitrineOS Project
//
// SPDX-License-Identifier: Apache 2.0

import {
  BelongsTo,
  Column,
  DataType,
  Default,
  ForeignKey,
  Model,
  PrimaryKey,
  Table,
  CreatedAt,
  UpdatedAt,
} from 'sequelize-typescript';
import { User } from './User';
import { UserWalletTransactions } from './UserWalletTransactions';
import { ChargingMode, SessionPaymentStatus, SessionStatus, StopReason } from './UserEnums';
import { Authorization } from '../Authorization';
import { Transaction } from '../TransactionEvent';

@Table
export class UserChargingSessions extends Model {
  static readonly MODEL_NAME: string = 'UserChargingSessions';

  @PrimaryKey
  @Default(DataType.UUIDV4)
  @Column(DataType.UUID)
  declare id: string;

  @ForeignKey(() => User)
  @Column({
    type: DataType.UUID,
    allowNull: false,
  })
  declare userId: string;

  @Column({
    type: DataType.INTEGER,
    allowNull: false,
  })
  declare connectorId: number;

  @Column({
    type: DataType.STRING,
    allowNull: false,
  })
  declare stationId: string;

  @ForeignKey(() => Authorization)
  @Column(DataType.INTEGER)
  declare authorizationId?: number | null;

  @ForeignKey(() => UserWalletTransactions)
  @Column(DataType.UUID)
  declare walletTransactionId?: string | null;

  @ForeignKey(() => Transaction)
  @Column(DataType.INTEGER)
  declare transactionId?: number | null;

  @Column(DataType.STRING)
  declare mode?: ChargingMode | null;

  @Column(DataType.DECIMAL(10, 2))
  declare target?: number | null;

  @Column(DataType.DECIMAL(10, 2))
  declare estimatedCost?: number | null;

  @Column(DataType.DECIMAL(10, 2))
  declare estimatedKWh?: number | null;

  @Column(DataType.DECIMAL(10, 2))
  declare actualCost?: number | null;

  @Column(DataType.DECIMAL(10, 2))
  declare actualKWh?: number | null;

  @Column(DataType.DECIMAL(10, 2))
  declare avgKW?: number | null;

  @Column(DataType.DECIMAL(10, 2))
  declare initialMeterValue?: number | null;

  @Column(DataType.INTEGER)
  declare initialSoc?: number | null;

  @Column(DataType.DECIMAL(10, 2))
  declare latestMeterValue?: number | null;

  @Column(DataType.INTEGER)
  declare latestSoc?: number | null;

  @Column(DataType.DECIMAL(10, 2))
  declare latestKW?: number | null;

  @Column(DataType.DECIMAL(10, 2))
  declare latestAmpere?: number | null;

  @Column(DataType.DECIMAL(10, 2))
  declare latestVoltage?: number | null;

  @Default(true)
  @Column(DataType.BOOLEAN)
  declare isActive?: boolean;

  @Default(SessionStatus.PENDING)
  @Column(DataType.STRING)
  declare status?: SessionStatus;

  @Column(DataType.STRING)
  declare paymentStatus?: SessionPaymentStatus | null;

  @Column(DataType.STRING)
  declare authorizationRequestId?: string | null;

  @Column(DataType.STRING)
  declare remoteStartRequestId?: string | null;

  @Column(DataType.STRING)
  declare remoteStopRequestId?: string | null;

  @Column(DataType.STRING)
  declare remoteStartRequestError?: string | null;

  @Column(DataType.STRING)
  declare remoteStopRequestError?: string | null;

  @Column(DataType.DATE)
  declare startedAt?: Date | null;

  @Column(DataType.DATE)
  declare finishedAt?: Date | null;

  @Column(DataType.STRING)
  declare stopReason?: StopReason | null;

  @CreatedAt
  declare createdAt: Date;

  @UpdatedAt
  declare updatedAt: Date;

  @BelongsTo(() => User)
  declare user?: User;

  @BelongsTo(() => Authorization)
  declare authorization?: Authorization;

  @BelongsTo(() => Transaction)
  declare transaction?: Transaction;

  @BelongsTo(() => UserWalletTransactions)
  declare walletTransaction?: UserWalletTransactions;
}
