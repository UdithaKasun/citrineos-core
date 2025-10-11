'use strict';

/** @type {import('sequelize-cli').Migration} */
import { QueryInterface } from 'sequelize';
import { DataType } from 'sequelize-typescript';

const TABLE_NAME = 'Transactions';

export = {
  up: async (queryInterface: QueryInterface) => {
    const tableDescription = await queryInterface.describeTable(TABLE_NAME);

    // Add startedAt column if it doesn't exist
    if (!tableDescription['startedAt']) {
      await queryInterface.addColumn(TABLE_NAME, 'startedAt', {
        type: DataType.DATE,
        allowNull: true,
      });
    }

    // Add finishedAt column if it doesn't exist
    if (!tableDescription['finishedAt']) {
      await queryInterface.addColumn(TABLE_NAME, 'finishedAt', {
        type: DataType.DATE,
        allowNull: true,
      });
    }
  },

  down: async (queryInterface: QueryInterface) => {
    const tableDescription = await queryInterface.describeTable(TABLE_NAME);

    // Remove startedAt column if it exists
    if (tableDescription['startedAt']) {
      await queryInterface.removeColumn(TABLE_NAME, 'startedAt');
    }

    // Remove finishedAt column if it exists
    if (tableDescription['finishedAt']) {
      await queryInterface.removeColumn(TABLE_NAME, 'finishedAt');
    }
  },
};
