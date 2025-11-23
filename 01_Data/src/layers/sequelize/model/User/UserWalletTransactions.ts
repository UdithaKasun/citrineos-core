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
import { UserWallets } from './UserWallets';
import { ReferenceType, TransactionStatus, TransactionType } from './UserEnums';

@Table
export class UserWalletTransactions extends Model {
  static readonly MODEL_NAME: string = 'UserWalletTransactions';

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

  @ForeignKey(() => UserWallets)
  @Column({
    type: DataType.UUID,
    allowNull: false,
  })
  declare walletId: string;

  @Column({
    type: DataType.DECIMAL(10, 2),
    allowNull: false,
  })
  declare amount: number;

  @Column({
    type: DataType.DECIMAL(10, 2),
    allowNull: false,
  })
  declare balanceBefore: number;

  @Column({
    type: DataType.DECIMAL(10, 2),
    allowNull: false,
  })
  declare balanceAfter: number;

  @Column({
    type: DataType.STRING,
    allowNull: false,
  })
  declare type: TransactionType;

  @Column(DataType.STRING)
  declare status?: TransactionStatus | null;

  @Column(DataType.STRING)
  declare referenceType?: ReferenceType | null;

  @Column(DataType.STRING)
  declare referenceId?: string | null;

  @Column(DataType.STRING)
  declare description?: string | null;

  @Column(DataType.JSON)
  declare metadata?: object | null;

  @CreatedAt
  declare createdAt: Date;

  @UpdatedAt
  declare updatedAt: Date;

  @BelongsTo(() => User)
  declare user?: User;

  @BelongsTo(() => UserWallets)
  declare wallet?: UserWallets;
}
