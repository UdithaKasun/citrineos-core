'use strict';

/** @type {import('sequelize-cli').Migration} */
import { QueryInterface } from 'sequelize';
import { DataType } from 'sequelize-typescript';

export = {
  up: async (queryInterface: QueryInterface) => {
    // Add description column to ChargingStations table if it doesn't exist
    const chargingStationsTable = await queryInterface.describeTable('ChargingStations');
    if (!chargingStationsTable['description']) {
      await queryInterface.addColumn('ChargingStations', 'description', {
        type: DataType.TEXT,
        allowNull: true,
      });
    }

    // Add description column to Connectors table if it doesn't exist
    const connectorsTable = await queryInterface.describeTable('Connectors');
    if (!connectorsTable['description']) {
      await queryInterface.addColumn('Connectors', 'description', {
        type: DataType.TEXT,
        allowNull: true,
      });
    }
  },

  down: async (queryInterface: QueryInterface) => {
    // Remove description column from Connectors table if it exists
    const connectorsTable = await queryInterface.describeTable('Connectors');
    if (connectorsTable['description']) {
      await queryInterface.removeColumn('Connectors', 'description');
    }

    // Remove description column from ChargingStations table if it exists
    const chargingStationsTable = await queryInterface.describeTable('ChargingStations');
    if (chargingStationsTable['description']) {
      await queryInterface.removeColumn('ChargingStations', 'description');
    }
  },
};
