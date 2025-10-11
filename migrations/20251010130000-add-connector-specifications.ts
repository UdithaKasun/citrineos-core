'use strict';

/** @type {import('sequelize-cli').Migration} */
import { QueryInterface } from 'sequelize';
import { DataType } from 'sequelize-typescript';

const TABLE_NAME = 'Connectors';

export = {
  up: async (queryInterface: QueryInterface) => {
    const tableDescription = await queryInterface.describeTable(TABLE_NAME);

    // Create enum type for connectorType if it doesn't exist
    await queryInterface.sequelize.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'enum_Connectors_connectorType') THEN
          CREATE TYPE "enum_Connectors_connectorType" AS ENUM ('Type1', 'Type2', 'GB/T', 'CHAdeMO', 'CCS1', 'CCS2', 'Tesla');
        END IF;
      END$$;
    `);

    // Add connectorType column if it doesn't exist
    if (!tableDescription['connectorType']) {
      await queryInterface.addColumn(TABLE_NAME, 'connectorType', {
        type: DataType.ENUM('Type1', 'Type2', 'GB/T', 'CHAdeMO', 'CCS1', 'CCS2', 'Tesla'),
        allowNull: true,
      });
    }

    // Create enum type for powerType if it doesn't exist
    await queryInterface.sequelize.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'enum_Connectors_powerType') THEN
          CREATE TYPE "enum_Connectors_powerType" AS ENUM ('AC', 'DC');
        END IF;
      END$$;
    `);

    // Add powerType column if it doesn't exist
    if (!tableDescription['powerType']) {
      await queryInterface.addColumn(TABLE_NAME, 'powerType', {
        type: DataType.ENUM('AC', 'DC'),
        allowNull: true,
      });
    }

    // Add maxPower column if it doesn't exist
    if (!tableDescription['maxPower']) {
      await queryInterface.addColumn(TABLE_NAME, 'maxPower', {
        type: DataType.DECIMAL,
        allowNull: true,
      });
    }

    // Add maxVoltage column if it doesn't exist
    if (!tableDescription['maxVoltage']) {
      await queryInterface.addColumn(TABLE_NAME, 'maxVoltage', {
        type: DataType.DECIMAL,
        allowNull: true,
      });
    }

    // Add maxAmperage column if it doesn't exist
    if (!tableDescription['maxAmperage']) {
      await queryInterface.addColumn(TABLE_NAME, 'maxAmperage', {
        type: DataType.DECIMAL,
        allowNull: true,
      });
    }
  },

  down: async (queryInterface: QueryInterface) => {
    const tableDescription = await queryInterface.describeTable(TABLE_NAME);

    // Remove maxAmperage column if it exists
    if (tableDescription['maxAmperage']) {
      await queryInterface.removeColumn(TABLE_NAME, 'maxAmperage');
    }

    // Remove maxVoltage column if it exists
    if (tableDescription['maxVoltage']) {
      await queryInterface.removeColumn(TABLE_NAME, 'maxVoltage');
    }

    // Remove maxPower column if it exists
    if (tableDescription['maxPower']) {
      await queryInterface.removeColumn(TABLE_NAME, 'maxPower');
    }

    // Remove powerType column if it exists
    if (tableDescription['powerType']) {
      await queryInterface.removeColumn(TABLE_NAME, 'powerType');
    }

    // Remove connectorType column if it exists
    if (tableDescription['connectorType']) {
      await queryInterface.removeColumn(TABLE_NAME, 'connectorType');
    }

    // Drop enum type for connectorType
    await queryInterface.sequelize.query(`
      DROP TYPE IF EXISTS "enum_Connectors_connectorType";
    `);

    // Drop enum type for powerType
    await queryInterface.sequelize.query(`
      DROP TYPE IF EXISTS "enum_Connectors_powerType";
    `);
  },
};
