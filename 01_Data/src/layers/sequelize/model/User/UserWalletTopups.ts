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
import { UserPaymentTokens } from './UserPaymentTokens';
import { UserWalletTransactions } from './UserWalletTransactions';
import {
  CurrencyCode,
  PaymentMethod,
  PaymentSource,
  PaymentStatusCode,
  PaymentType,
  PayableStatus,
  TopupStatus,
} from './UserEnums';

@Table
export class UserWalletTopups extends Model {
  static readonly MODEL_NAME: string = 'UserWalletTopups';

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
    type: DataType.DECIMAL(10, 2),
    allowNull: false,
  })
  declare topupAmount: number;

  @ForeignKey(() => UserWallets)
  @Column(DataType.UUID)
  declare walletId?: string | null;

  @ForeignKey(() => UserWalletTransactions)
  @Column(DataType.UUID)
  declare walletTransactionId?: string | null;

  @Column(DataType.STRING)
  declare orderId?: string | null;

  @Column(DataType.STRING)
  declare merchantId?: string | null;

  @Column(DataType.STRING)
  declare paymentId?: string | null;

  @ForeignKey(() => UserPaymentTokens)
  @Column(DataType.UUID)
  declare paymentTokenId?: string | null;

  @Column(DataType.DECIMAL(10, 2))
  declare chargedAmount?: number | null;

  @Column(DataType.STRING)
  declare paymentCurrency?: CurrencyCode | null;

  @Column(DataType.STRING)
  declare paymentType?: PaymentType | null;

  @Column(DataType.STRING)
  declare paymentSource?: PaymentSource | null;

  @Column(DataType.STRING)
  declare paymentStatusCode?: PaymentStatusCode | null;

  @Column(DataType.STRING)
  declare paymentStatusMessage?: string | null;

  @Column(DataType.STRING)
  declare status?: TopupStatus | null;

  @Column(DataType.STRING)
  declare payableStatus?: PayableStatus | null;

  @Column(DataType.STRING)
  declare method?: PaymentMethod | null;

  @Column(DataType.STRING)
  declare md5sig?: string | null;

  @Column(DataType.STRING)
  declare authorizationToken?: string | null;

  @Column(DataType.STRING)
  declare cardNo?: string | null;

  @Column(DataType.STRING)
  declare cardExpiry?: string | null;

  @Column(DataType.STRING)
  declare cardHolderName?: string | null;

  @Column(DataType.STRING)
  declare refundNumber?: string | null;

  @Column(DataType.STRING)
  declare refundStatus?: string | null;

  @Column(DataType.STRING)
  declare refundMessage?: string | null;

  @Column(DataType.STRING)
  declare custom1?: string | null;

  @Column(DataType.STRING)
  declare custom2?: string | null;

  @Column(DataType.JSON)
  declare paymentItems?: object | null;

  @CreatedAt
  declare createdAt: Date;

  @UpdatedAt
  declare updatedAt: Date;

  @BelongsTo(() => User)
  declare user?: User;

  @BelongsTo(() => UserWallets)
  declare wallet?: UserWallets;

  @BelongsTo(() => UserPaymentTokens)
  declare paymentToken?: UserPaymentTokens;

  @BelongsTo(() => UserWalletTransactions)
  declare walletTransaction?: UserWalletTransactions;
}
