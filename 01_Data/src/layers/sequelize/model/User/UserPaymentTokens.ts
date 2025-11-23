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
import { PaymentMethod } from './UserEnums';

@Table
export class UserPaymentTokens extends Model {
  static readonly MODEL_NAME: string = 'UserPaymentTokens';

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
    type: DataType.STRING,
    allowNull: false,
  })
  declare customerToken: string;

  @Column(DataType.STRING)
  declare cardNo?: string | null;

  @Column(DataType.STRING)
  declare cardExpiry?: string | null;

  @Column(DataType.STRING)
  declare cardHolderName?: string | null;

  @Column(DataType.STRING)
  declare method?: PaymentMethod | null;

  @Default(true)
  @Column(DataType.BOOLEAN)
  declare isActive?: boolean;

  @Default(false)
  @Column(DataType.BOOLEAN)
  declare isDefault?: boolean;

  @CreatedAt
  declare createdAt: Date;

  @UpdatedAt
  declare updatedAt: Date;

  @BelongsTo(() => User)
  declare user?: User;
}
