// Copyright Contributors to the CitrineOS Project
//
// SPDX-License-Identifier: Apache 2.0

import {
  BelongsTo,
  Column,
  DataType,
  Default,
  ForeignKey,
  HasMany,
  Model,
  PrimaryKey,
  Table,
  CreatedAt,
  UpdatedAt,
} from 'sequelize-typescript';
import { User } from './User';
import { UserWalletTransactions } from './UserWalletTransactions';
import { CurrencyCode } from './UserEnums';

@Table
export class UserWallets extends Model {
  static readonly MODEL_NAME: string = 'UserWallets';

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

  @Default(0)
  @Column(DataType.DECIMAL(10, 2))
  declare balance: number;

  @Column(DataType.STRING)
  declare currency?: CurrencyCode | null;

  @Default(true)
  @Column(DataType.BOOLEAN)
  declare isActive?: boolean;

  @CreatedAt
  declare createdAt: Date;

  @UpdatedAt
  declare updatedAt: Date;

  @BelongsTo(() => User)
  declare user?: User;

  @HasMany(() => UserWalletTransactions)
  declare transactions?: UserWalletTransactions[];
}
