// Copyright Contributors to the CitrineOS Project
//
// SPDX-License-Identifier: Apache 2.0

import {
  Column,
  DataType,
  Model,
  PrimaryKey,
  Table,
  Default,
  CreatedAt,
  UpdatedAt,
} from 'sequelize-typescript';

@Table
export class User extends Model {
  static readonly MODEL_NAME: string = 'User';

  @PrimaryKey
  @Default(DataType.UUIDV4)
  @Column(DataType.UUID)
  declare id: string;

  @Column({
    type: DataType.STRING,
    allowNull: false,
  })
  declare phone: string;

  @Column(DataType.STRING)
  declare email?: string | null;

  @Column(DataType.STRING)
  declare firstName?: string | null;

  @Column(DataType.STRING)
  declare lastName?: string | null;

  @Column(DataType.STRING)
  declare address?: string | null;

  @Column(DataType.STRING)
  declare city?: string | null;

  @Column(DataType.STRING)
  declare country?: string | null;

  @CreatedAt
  declare createdAt: Date;

  @UpdatedAt
  declare updatedAt: Date;
}
