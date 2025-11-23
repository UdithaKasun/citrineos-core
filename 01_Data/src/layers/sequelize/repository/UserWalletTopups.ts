// Copyright Contributors to the CitrineOS Project
//
// SPDX-License-Identifier: Apache 2.0

import { SequelizeRepository } from './Base';
import { BootstrapConfig } from '@citrineos/base';
import { Sequelize } from 'sequelize-typescript';
import { ILogObj, Logger } from 'tslog';
import { UserWalletTopups } from '../model/User';

export class SequelizeUserWalletTopupsRepository extends SequelizeRepository<UserWalletTopups> {
  constructor(config: BootstrapConfig, logger?: Logger<ILogObj>, sequelizeInstance?: Sequelize) {
    super(config, UserWalletTopups.MODEL_NAME, logger, sequelizeInstance);
  }
}
