// Copyright (c) 2023 S44, LLC
// Copyright Contributors to the CitrineOS Project
//
// SPDX-License-Identifier: Apache 2.0

import {
  AbstractModule,
  AsHandler,
  BootstrapConfig,
  CallAction,
  CrudRepository,
  ErrorCode,
  EventGroup,
  HandlerProperties,
  ICache,
  IFileStorage,
  IMessage,
  IMessageHandler,
  IMessageSender,
  OCPP1_6,
  OCPP1_6_CallAction,
  OCPP2_0_1,
  OCPP2_0_1_CallAction,
  OcppError,
  OCPPVersion,
  SystemConfig,
} from '@citrineos/base';
import {
  Authorization,
  Component,
  IAuthorizationRepository,
  IDeviceModelRepository,
  ILocationRepository,
  IOCPPMessageRepository,
  IReservationRepository,
  ITariffRepository,
  ITransactionEventRepository,
  MeterValue,
  sequelize,
  Connector,
  SequelizeOCPPMessageRepository,
  SequelizeRepository,
  SequelizeUserChargingSessionsRepository,
  SessionStatus,
  StartTransaction,
  Transaction,
  UserChargingSessions,
  VariableAttribute,
  ChargingMode,
  UserWalletTransactions,
  UserWallets,
} from '@citrineos/data';
import {
  IAuthorizer,
  RabbitMqReceiver,
  RabbitMqSender,
  SignedMeterValuesUtil,
} from '@citrineos/util';
import { v4 as uuidv4 } from 'uuid';
import { ILogObj, Logger } from 'tslog';
import { TransactionService } from './TransactionService';
import { StatusNotificationService } from './StatusNotificationService';
import { CostNotifier } from './CostNotifier';
import { CostCalculator } from './CostCalculator';

/**
 * Component that handles transaction related messages.
 */
export class TransactionsModule extends AbstractModule {
  _requests: CallAction[] = [];

  _responses: CallAction[] = [];
  protected _transactionEventRepository: ITransactionEventRepository;
  protected _authorizeRepository: IAuthorizationRepository;
  protected _deviceModelRepository: IDeviceModelRepository;
  protected _componentRepository: CrudRepository<Component>;
  protected _locationRepository: ILocationRepository;
  protected _tariffRepository: ITariffRepository;
  protected _reservationRepository: IReservationRepository;
  protected _ocppMessageRepository: IOCPPMessageRepository;
  protected _userChargingSessionsRepository: SequelizeUserChargingSessionsRepository;

  protected _transactionService: TransactionService;
  protected _statusNotificationService: StatusNotificationService;

  protected _fileStorage: IFileStorage;

  private readonly _authorizers: IAuthorizer[];

  private readonly _signedMeterValuesUtil: SignedMeterValuesUtil;
  private _costNotifier: CostNotifier;
  private _costCalculator: CostCalculator;

  private readonly _sendCostUpdatedOnMeterValue: boolean | undefined;
  private readonly _costUpdatedInterval: number | undefined;

  /**
   * This is the constructor function that initializes the {@link TransactionsModule}.
   *
   * @param {BootstrapConfig & SystemConfig} config - The `config` contains configuration settings for the module.
   *
   * @param {ICache} [cache] - The cache instance which is shared among the modules & Central System to pass information such as blacklisted actions or boot status.
   *
   * @param {IFileStorage} [fileStorage] - The `fileStorage` allows access to the configured file storage.
   *
   * @param {IMessageSender} [sender] - The `sender` parameter is an optional parameter that represents an instance of the {@link IMessageSender} interface.
   * It is used to send messages from the central system to external systems or devices. If no `sender` is provided, a default {@link RabbitMqSender} instance is created and used.
   *
   * @param {IMessageHandler} [handler] - The `handler` parameter is an optional parameter that represents an instance of the {@link IMessageHandler} interface.
   * It is used to handle incoming messages and dispatch them to the appropriate methods or functions. If no `handler` is provided, a default {@link RabbitMqReceiver} instance is created and used.
   *
   * @param {Logger<ILogObj>} [logger] - The `logger` parameter is an optional parameter that represents an instance of {@link Logger<ILogObj>}.
   * It is used to propagate system-wide logger settings and will serve as the parent logger for any sub-component logging. If no `logger` is provided, a default {@link Logger<ILogObj>} instance is created and used.
   *
   * @param {ITransactionEventRepository} [transactionEventRepository] - An optional parameter of type {@link ITransactionEventRepository} which represents a repository for accessing and manipulating transaction event data.
   * If no `transactionEventRepository` is provided, a default {@link sequelize:transactionEventRepository} instance
   * is created and used.
   *
   * @param {IAuthorizationRepository} [authorizeRepository] - An optional parameter of type {@link IAuthorizationRepository} which represents a repository for accessing and manipulating authorization data.
   * If no `authorizeRepository` is provided, a default {@link sequelize:authorizeRepository} instance is
   * created and used.
   *
   * @param {IDeviceModelRepository} [deviceModelRepository] - An optional parameter of type {@link IDeviceModelRepository} which represents a repository for accessing and manipulating variable attribute data.
   * If no `deviceModelRepository` is provided, a default {@link sequelize:deviceModelRepository} instance is
   * created and used.
   *
   * @param {CrudRepository<Component>} [componentRepository] - An optional parameter of type {@link CrudRepository<Component>} which represents a repository for accessing and manipulating component data.
   * If no `componentRepository` is provided, a default {@link sequelize:componentRepository} instance is
   * created and used.
   *
   * @param {ILocationRepository} [locationRepository] - An optional parameter of type {@link ILocationRepository} which represents a repository for accessing and manipulating location and charging station data.
   * If no `locationRepository` is provided, a default {@link sequelize:locationRepository} instance is
   * created and used.
   *
   * @param {CrudRepository<Component>} [componentRepository] - An optional parameter of type {@link CrudRepository<Component>} which represents a repository for accessing and manipulating component data.
   * If no `componentRepository` is provided, a default {@link sequelize:componentRepository} instance is
   * created and used.
   *
   * @param {ILocationRepository} [locationRepository] - An optional parameter of type {@link ILocationRepository} which represents a repository for accessing and manipulating location and charging station data.
   * If no `locationRepository` is provided, a default {@link sequelize:locationRepository} instance is
   * created and used.
   *
   * @param {ITariffRepository} [tariffRepository] - An optional parameter of type {@link ITariffRepository} which
   * represents a repository for accessing and manipulating tariff data.
   * If no `tariffRepository` is provided, a default {@link sequelize:tariffRepository} instance is
   * created and used.
   *
   * @param {IReservationRepository} [reservationRepository] - An optional parameter of type {@link IReservationRepository}
   * which represents a repository for accessing and manipulating reservation data.
   * If no `reservationRepository` is provided, a default {@link sequelize:reservationRepository} instance is created and used.
   *
   * @param {IOCPPMessageRepository} [ocppMessageRepository] - An optional parameter of type {@link IOCPPMessageRepository}
   * which represents a repository for accessing and manipulating OCPP Message data.
   * If no `ocppMessageRepository` is provided, a default {@link sequelize:ocppMessageRepository} instance is created and used.
   *
   * @param {IAuthorizer[]} [authorizers] - An optional parameter of type {@link IAuthorizer[]} which represents
   * a list of authorizers that can be used to authorize requests.
   */
  constructor(
    config: BootstrapConfig & SystemConfig,
    cache: ICache,
    fileStorage: IFileStorage,
    sender?: IMessageSender,
    handler?: IMessageHandler,
    logger?: Logger<ILogObj>,
    transactionEventRepository?: ITransactionEventRepository,
    authorizeRepository?: IAuthorizationRepository,
    deviceModelRepository?: IDeviceModelRepository,
    componentRepository?: CrudRepository<Component>,
    locationRepository?: ILocationRepository,
    tariffRepository?: ITariffRepository,
    reservationRepository?: IReservationRepository,
    ocppMessageRepository?: IOCPPMessageRepository,
    authorizers?: IAuthorizer[],
  ) {
    super(
      config,
      cache,
      handler || new RabbitMqReceiver(config, logger),
      sender || new RabbitMqSender(config, logger),
      EventGroup.Transactions,
      logger,
    );

    this._requests = config.modules.transactions.requests;
    this._responses = config.modules.transactions.responses;

    this._fileStorage = fileStorage;

    this._transactionEventRepository =
      transactionEventRepository ||
      new sequelize.SequelizeTransactionEventRepository(config, logger);
    this._authorizeRepository =
      authorizeRepository || new sequelize.SequelizeAuthorizationRepository(config, logger);
    this._deviceModelRepository =
      deviceModelRepository || new sequelize.SequelizeDeviceModelRepository(config, logger);
    this._componentRepository =
      componentRepository ||
      new SequelizeRepository<Component>(config, Component.MODEL_NAME, logger);
    this._locationRepository =
      locationRepository || new sequelize.SequelizeLocationRepository(config, logger);
    this._tariffRepository =
      tariffRepository || new sequelize.SequelizeTariffRepository(config, logger);
    this._reservationRepository =
      reservationRepository || new sequelize.SequelizeReservationRepository(config, logger);
    this._ocppMessageRepository =
      ocppMessageRepository || new SequelizeOCPPMessageRepository(config, this._logger);
    this._userChargingSessionsRepository = new SequelizeUserChargingSessionsRepository(
      config,
      this._logger,
    );

    this._authorizers = authorizers || [];

    this._signedMeterValuesUtil = new SignedMeterValuesUtil(fileStorage, config, this._logger);

    this._sendCostUpdatedOnMeterValue = config.modules.transactions.sendCostUpdatedOnMeterValue;
    this._costUpdatedInterval = config.modules.transactions.costUpdatedInterval;

    this._transactionService = new TransactionService(
      this._transactionEventRepository,
      this._authorizeRepository,
      this._reservationRepository,
      this._ocppMessageRepository,
      this._authorizers,
      this._logger,
    );

    this._statusNotificationService = new StatusNotificationService(
      this._componentRepository,
      this._deviceModelRepository,
      this._locationRepository,
      this._logger,
    );

    this._costCalculator = new CostCalculator(
      this._tariffRepository,
      this._transactionService,
      this._logger,
    );

    this._costNotifier = new CostNotifier(
      this,
      this._transactionEventRepository,
      this._costCalculator,
      this._logger,
    );
  }

  get transactionEventRepository(): ITransactionEventRepository {
    return this._transactionEventRepository;
  }

  get authorizeRepository(): IAuthorizationRepository {
    return this._authorizeRepository;
  }

  get deviceModelRepository(): IDeviceModelRepository {
    return this._deviceModelRepository;
  }

  get tariffRepository(): ITariffRepository {
    return this._tariffRepository;
  }

  get ocppMessageRepository(): IOCPPMessageRepository {
    return this._ocppMessageRepository;
  }

  /**
   * Handle OCPP 2.0.1 requests
   */

  @AsHandler(OCPPVersion.OCPP2_0_1, OCPP2_0_1_CallAction.TransactionEvent)
  protected async _handleTransactionEvent(
    message: IMessage<OCPP2_0_1.TransactionEventRequest>,
    props?: HandlerProperties,
  ): Promise<void> {
    this._logger.debug('Transaction event received:', message, props);
    const tenantId: number = message.context.tenantId;
    const stationId: string = message.context.stationId;

    await this._transactionEventRepository.createOrUpdateTransactionByTransactionEventAndStationId(
      tenantId,
      message.payload,
      stationId,
    );

    const transactionEvent = message.payload;
    const transactionId = transactionEvent.transactionInfo.transactionId;

    if (message.payload.reservationId) {
      await this._transactionService.deactivateReservation(
        tenantId,
        transactionId,
        message.payload.reservationId,
        stationId,
      );
    }

    if (transactionEvent.idToken) {
      const response = await this._transactionService.authorizeIdToken(
        tenantId,
        transactionEvent,
        message.context,
      );
      const messageConfirmation = await this.sendCallResultWithMessage(message, response);
      this._logger.debug('Transaction response sent: ', messageConfirmation);
      // If the transaction is accepted and interval is set, start the cost update
      if (
        transactionEvent.eventType === OCPP2_0_1.TransactionEventEnumType.Started &&
        response.idTokenInfo?.status === OCPP2_0_1.AuthorizationStatusEnumType.Accepted &&
        this._costUpdatedInterval
      ) {
        this._costNotifier.notifyWhileActive(
          stationId,
          transactionId,
          message.context.tenantId,
          this._costUpdatedInterval,
        );
      }
    } else {
      const response: OCPP2_0_1.TransactionEventResponse = {
        // TODO determine how to set chargingPriority and updatedPersonalMessage for anonymous users
      };

      const transaction: Transaction | undefined =
        await this._transactionEventRepository.readTransactionByStationIdAndTransactionId(
          tenantId,
          stationId,
          transactionId,
        );

      if (message.payload.eventType === OCPP2_0_1.TransactionEventEnumType.Updated) {
        // I02 - Show EV Driver Running Total Cost During Charging
        if (transaction && transaction.isActive && this._sendCostUpdatedOnMeterValue) {
          response.totalCost = await this._costCalculator.calculateTotalCost(
            tenantId,
            stationId,
            transaction.id,
            transaction.totalKwh,
          );
        }

        // I06 - Update Tariff Information During Transaction
        const tariffAvailableAttributes: VariableAttribute[] =
          await this._deviceModelRepository.readAllByQuerystring(tenantId, {
            tenantId,
            stationId: stationId,
            component_name: 'TariffCostCtrlr',
            variable_instance: 'Tariff',
            variable_name: 'Available',
            type: OCPP2_0_1.AttributeEnumType.Actual,
          });
        const supportTariff: boolean =
          tariffAvailableAttributes.length !== 0 && Boolean(tariffAvailableAttributes[0].value);

        if (supportTariff && transaction && transaction.isActive) {
          this._logger.debug(
            `Checking if updated tariff information is available for traction ${transaction.transactionId}`,
          );
          // TODO: checks if there is updated tariff information available and set it in the PersonalMessage field.
        }
      }

      if (message.payload.eventType === OCPP2_0_1.TransactionEventEnumType.Ended && transaction) {
        response.totalCost = await this._costCalculator.calculateTotalCost(
          tenantId,
          stationId,
          transaction.id,
          transaction.totalKwh,
        );
      }

      // Store total cost in db
      if (response.totalCost && transaction) {
        await this._transactionEventRepository.updateTransactionTotalCostById(
          tenantId,
          response.totalCost,
          transaction.id,
        );
      }

      if (transactionEvent.meterValue) {
        const meterValuesValid = await this._signedMeterValuesUtil.validateMeterValues(
          tenantId,
          stationId,
          transactionEvent.meterValue,
        );

        if (!meterValuesValid) {
          this._logger.warn(
            'One or more MeterValues in this TransactionEvent have an invalid signature.',
          );
        }
      }

      const messageConfirmation = await this.sendCallResultWithMessage(message, response);
      this._logger.debug('Transaction response sent: ', messageConfirmation);
    }
  }

  @AsHandler(OCPPVersion.OCPP2_0_1, OCPP2_0_1_CallAction.MeterValues)
  protected async _handleMeterValues(
    message: IMessage<OCPP2_0_1.MeterValuesRequest>,
    props?: HandlerProperties,
  ): Promise<void> {
    this._logger.debug('MeterValues received:', message, props);

    // TODO: Meter values can be triggered. Ideally, it should be sent to the callbackUrl from the message api that sent the trigger message

    const meterValues = message.payload.meterValue;
    const tenantId = message.context.tenantId;
    const stationId = message.context.stationId;
    const evseId = message.payload.evseId;

    // When evseId is 0, the MeterValuesRequest message SHALL be associated with the entire Charging Station.
    if (this._sendCostUpdatedOnMeterValue && evseId !== 0) {
      const activeTransaction: Transaction | undefined =
        await this.transactionEventRepository.getActiveTransactionByStationIdAndEvseId(
          tenantId,
          stationId,
          evseId,
        );
      if (!activeTransaction) {
        this._logger.error(
          'Active Transaction not found on charging station {} evse {}',
          stationId,
          evseId,
        );
      }

      await this._transactionService.createMeterValues(
        tenantId,
        meterValues,
        activeTransaction?.id,
      );

      if (activeTransaction) {
        await this._costNotifier.calculateCostAndNotify(
          activeTransaction,
          message.context.tenantId,
        );
      }
    } else {
      await this._transactionService.createMeterValues(tenantId, meterValues);
    }

    const meterValuesValid = await this._signedMeterValuesUtil.validateMeterValues(
      tenantId,
      stationId,
      meterValues,
    );

    if (!meterValuesValid) {
      throw new OcppError(
        message.context.correlationId,
        ErrorCode.SecurityError,
        'One or more MeterValues have an invalid signature.',
      );
    }

    const response: OCPP2_0_1.MeterValuesResponse = {
      // TODO determine how to set chargingPriority and updatedPersonalMessage for anonymous users
    };

    const messageConfirmation = await this.sendCallResultWithMessage(message, response);
    this._logger.debug('MeterValues response sent: ', messageConfirmation);
  }

  @AsHandler(OCPPVersion.OCPP2_0_1, OCPP2_0_1_CallAction.StatusNotification)
  protected async _handleStatusNotification(
    message: IMessage<OCPP2_0_1.StatusNotificationRequest>,
    props?: HandlerProperties,
  ): Promise<void> {
    this._logger.debug('StatusNotification received:', message, props);

    await this._statusNotificationService.processStatusNotification(
      message.context.tenantId,
      message.context.stationId,
      message.payload,
    );

    // Create response
    const response: OCPP2_0_1.StatusNotificationResponse = {};
    const messageConfirmation = await this.sendCallResultWithMessage(message, response);
    this._logger.debug('StatusNotification response sent: ', messageConfirmation);
  }

  /**
   * Handle OCPP 2.0.1 responses
   */

  @AsHandler(OCPPVersion.OCPP2_0_1, OCPP2_0_1_CallAction.CostUpdated)
  protected _handleCostUpdated(
    message: IMessage<OCPP2_0_1.CostUpdatedResponse>,
    props?: HandlerProperties,
  ): void {
    this._logger.debug('CostUpdated response received:', message, props);
  }

  @AsHandler(OCPPVersion.OCPP2_0_1, OCPP2_0_1_CallAction.GetTransactionStatus)
  protected async _handleGetTransactionStatus(
    message: IMessage<OCPP2_0_1.GetTransactionStatusResponse>,
    props?: HandlerProperties,
  ): Promise<void> {
    this._logger.debug('GetTransactionStatus response received:', message, props);

    const response = message.payload;
    if (response.ongoingIndicator !== null && response.ongoingIndicator !== undefined) {
      await this._transactionService.updateTransactionStatus(
        message.context.tenantId,
        message.context.stationId,
        message.context.correlationId,
        response.ongoingIndicator,
      );
    }
  }

  /**
   * Handle OCPP 1.6 requests
   */

  @AsHandler(OCPPVersion.OCPP1_6, OCPP1_6_CallAction.StatusNotification)
  protected async _handleOcpp16StatusNotification(
    message: IMessage<OCPP1_6.StatusNotificationRequest>,
    props?: HandlerProperties,
  ): Promise<void> {
    this._logger.debug('StatusNotification request received:', message, props);

    const stationId = message.context.stationId;
    const connectorId = message.payload.connectorId;
    const connectorStatus = message.payload.status;
    const errorCode = message.payload.errorCode;

    await this._statusNotificationService.processOcpp16StatusNotification(
      message.context.tenantId,
      stationId,
      message.payload,
    );

    // Find connector to get activeSessionId
    const connector = await Connector.findOne({
      where: {
        stationId,
        connectorId,
      },
    });

    // Update active UserChargingSession status using activeSessionId
    const session = connector?.activeSessionId
      ? await UserChargingSessions.findByPk(connector.activeSessionId)
      : null;

    if (session && session.status) {
      let newStatus: SessionStatus | undefined;

      // First check for errors
      if (errorCode !== OCPP1_6.StatusNotificationRequestErrorCode.NoError) {
        switch (errorCode) {
          case OCPP1_6.StatusNotificationRequestErrorCode.ConnectorLockFailure:
            newStatus = SessionStatus.ERROR_CONNECTOR_LOCK_FAILURE;
            break;
          case OCPP1_6.StatusNotificationRequestErrorCode.EVCommunicationError:
            newStatus = SessionStatus.ERROR_EV_COMMUNICATION;
            break;
          case OCPP1_6.StatusNotificationRequestErrorCode.GroundFailure:
            newStatus = SessionStatus.ERROR_GROUND_FAILURE;
            break;
          case OCPP1_6.StatusNotificationRequestErrorCode.HighTemperature:
            newStatus = SessionStatus.ERROR_HIGH_TEMPERATURE;
            break;
          case OCPP1_6.StatusNotificationRequestErrorCode.InternalError:
            newStatus = SessionStatus.ERROR_INTERNAL;
            break;
          case OCPP1_6.StatusNotificationRequestErrorCode.LocalListConflict:
            newStatus = SessionStatus.ERROR_LOCAL_LIST_CONFLICT;
            break;
          case OCPP1_6.StatusNotificationRequestErrorCode.OtherError:
            newStatus = SessionStatus.ERROR_OTHER;
            break;
          case OCPP1_6.StatusNotificationRequestErrorCode.OverCurrentFailure:
            newStatus = SessionStatus.ERROR_OVER_CURRENT_FAILURE;
            break;
          case OCPP1_6.StatusNotificationRequestErrorCode.PowerMeterFailure:
            newStatus = SessionStatus.ERROR_POWER_METER_FAILURE;
            break;
          case OCPP1_6.StatusNotificationRequestErrorCode.PowerSwitchFailure:
            newStatus = SessionStatus.ERROR_POWER_SWITCH_FAILURE;
            break;
          case OCPP1_6.StatusNotificationRequestErrorCode.ReaderFailure:
            newStatus = SessionStatus.ERROR_READER_FAILURE;
            break;
          case OCPP1_6.StatusNotificationRequestErrorCode.ResetFailure:
            newStatus = SessionStatus.ERROR_RESET_FAILURE;
            break;
          case OCPP1_6.StatusNotificationRequestErrorCode.UnderVoltage:
            newStatus = SessionStatus.ERROR_UNDER_VOLTAGE;
            break;
          case OCPP1_6.StatusNotificationRequestErrorCode.OverVoltage:
            newStatus = SessionStatus.ERROR_OVER_VOLTAGE;
            break;
          case OCPP1_6.StatusNotificationRequestErrorCode.WeakSignal:
            newStatus = SessionStatus.ERROR_WEAK_SIGNAL;
            break;
        }
      } else {
        // Map connector status
        switch (connectorStatus) {
          case OCPP1_6.StatusNotificationRequestStatus.Available:
            newStatus = SessionStatus.CONNECTOR_AVAILABLE;
            break;
          case OCPP1_6.StatusNotificationRequestStatus.Preparing:
            newStatus = SessionStatus.CONNECTOR_PREPARING;
            break;
          case OCPP1_6.StatusNotificationRequestStatus.Charging:
            newStatus = SessionStatus.CONNECTOR_CHARGING;
            break;
          case OCPP1_6.StatusNotificationRequestStatus.SuspendedEVSE:
            newStatus = SessionStatus.CONNECTOR_SUSPENDED_EVSE;
            break;
          case OCPP1_6.StatusNotificationRequestStatus.SuspendedEV:
            newStatus = SessionStatus.CONNECTOR_SUSPENDED_EV;
            break;
          case OCPP1_6.StatusNotificationRequestStatus.Finishing:
            newStatus = SessionStatus.CONNECTOR_FINISHING;
            break;
          case OCPP1_6.StatusNotificationRequestStatus.Reserved:
            newStatus = SessionStatus.CONNECTOR_RESERVED;
            break;
          case OCPP1_6.StatusNotificationRequestStatus.Unavailable:
            newStatus = SessionStatus.CONNECTOR_UNAVAILABLE;
            break;
          case OCPP1_6.StatusNotificationRequestStatus.Faulted:
            newStatus = SessionStatus.CONNECTOR_FAULTED;
            break;
        }
      }

      if (newStatus) {
        await session.update({ status: newStatus });
        this._logger.debug(
          'Updated UserChargingSession status to',
          newStatus,
          'for station:',
          stationId,
          'connector:',
          connectorId,
        );

        // Clear activeSessionId and mark session as COMPLETED when connector becomes Available (unplug completed)
        if (newStatus === SessionStatus.CONNECTOR_AVAILABLE) {
          await session.update({ status: SessionStatus.COMPLETED, isActive: false });
          await Connector.update(
            { activeSessionId: null },
            {
              where: {
                stationId,
                connectorId,
              },
            },
          );
          this._logger.debug(
            'Session marked as COMPLETED and cleared activeSessionId on connector',
            connectorId,
            'for station:',
            stationId,
          );
        }
      }
    }

    // Create response
    const response: OCPP1_6.StatusNotificationResponse = {};
    const messageConfirmation = await this.sendCallResultWithMessage(message, response);
    this._logger.debug('StatusNotification response sent: ', messageConfirmation);
  }

  @AsHandler(OCPPVersion.OCPP1_6, OCPP1_6_CallAction.MeterValues)
  protected async _handleOcpp16MeterValues(
    message: IMessage<OCPP1_6.MeterValuesRequest>,
    props?: HandlerProperties,
  ): Promise<void> {
    this._logger.debug('MeterValues request received:', message, props);

    const tenantId = message.context.tenantId;
    const stationId = message.context.stationId;
    const connectorId = message.payload.connectorId;
    const transactionId = message.payload.transactionId;
    const meterValues = message.payload.meterValue;

    if (connectorId !== 0 && transactionId && meterValues.length > 0) {
      try {
        const meterValueEntities: MeterValue[] = [];
        for (const meterValue of meterValues) {
          if (meterValue.sampledValue && meterValue.sampledValue.length > 0) {
            meterValueEntities.push(
              MeterValue.build({
                tenantId,
                ...meterValue,
                connectorId,
              }),
            );
          }
        }

        // Update UserChargingSession with latest meter values
        if (transactionId) {
          const session =
            await this._userChargingSessionsRepository.findChargingSessionByTransactionId(
              transactionId,
            );

          if (session && meterValues.length > 0) {
            const latestMeterValue = meterValues[meterValues.length - 1];
            const updateData: Record<string, number | null> = {};

            for (const sampledValue of latestMeterValue.sampledValue || []) {
              const value = parseFloat(sampledValue.value);
              if (isNaN(value)) continue;

              switch (sampledValue.measurand) {
                case 'Energy.Active.Import.Register':
                  updateData.latestMeterValue = value;
                  break;
                case 'SoC':
                  updateData.latestSoc = value;
                  // Set initialSoc if not already set
                  if (session.initialSoc === null || session.initialSoc === undefined) {
                    updateData.initialSoc = value;
                  }
                  break;
                case 'Power.Active.Import':
                  // Convert W to kW if unit is W or not specified
                  updateData.latestKW = sampledValue.unit === 'kW' ? value : value / 1000;
                  break;
                case 'Current.Import':
                  updateData.latestAmpere = value;
                  break;
                case 'Voltage':
                  updateData.latestVoltage = value;
                  break;
              }
            }

            // Calculate actualKWh if we have both initial and latest meter values
            if (
              updateData.latestMeterValue !== undefined &&
              updateData.latestMeterValue !== null &&
              session.initialMeterValue !== null &&
              session.initialMeterValue !== undefined
            ) {
              // Convert Wh to kWh
              updateData.actualKWh =
                (updateData.latestMeterValue - session.initialMeterValue) / 1000;
            }

            // Calculate avgKW if we have actualKWh and startedAt
            if (
              updateData.actualKWh !== undefined &&
              updateData.actualKWh !== null &&
              session.startedAt !== null &&
              session.startedAt !== undefined
            ) {
              const now = new Date();
              const hoursElapsed =
                (now.getTime() - new Date(session.startedAt).getTime()) / (1000 * 60 * 60);
              if (hoursElapsed > 0) {
                updateData.avgKW = updateData.actualKWh / hoursElapsed;
              }
            }

            // Calculate actualCost based on costPerKwh from Connector
            if (updateData.actualKWh !== undefined && updateData.actualKWh !== null) {
              const connector = await Connector.findOne({
                where: {
                  stationId,
                  connectorId,
                },
              });
              if (connector && connector.costPerKwh) {
                updateData.actualCost = updateData.actualKWh * connector.costPerKwh;

                // Calculate sessionProfit: actualCost - (energyCostPerKwh * actualKWh)
                if (
                  connector.energyCostPerKwh !== null &&
                  connector.energyCostPerKwh !== undefined
                ) {
                  const sessionProfit =
                    updateData.actualCost - connector.energyCostPerKwh * updateData.actualKWh;
                  await connector.update({ sessionProfit });
                }
              }
            }

            if (Object.keys(updateData).length > 0) {
              await session.update(updateData);
              this._logger.debug(
                'Updated UserChargingSession with meter values for transactionId:',
                transactionId,
              );
            }

            // Send response first, then check targets
            await this.sendCallResultWithMessage(message, {} as OCPP1_6.MeterValuesResponse);

            // Check if session target has been exceeded and send RemoteStopTransaction
            await this._checkSessionTargetAndStop(session, updateData, stationId, tenantId);
            return;
          }
        }
      } catch (e) {
        this._logger.error(`Failed to process MeterValues.`, e);
      }
    }

    await this.sendCallResultWithMessage(message, {} as OCPP1_6.MeterValuesResponse);
  }

  @AsHandler(OCPPVersion.OCPP1_6, OCPP1_6_CallAction.StartTransaction)
  protected async _handleOcpp16StartTransaction(
    message: IMessage<OCPP1_6.StartTransactionRequest>,
    props?: HandlerProperties,
  ): Promise<void> {
    this._logger.debug('OCPP 1.6 StartTransaction request received:', message, props);
    const tenantId = message.context.tenantId;
    const stationId = message.context.stationId;
    const request = message.payload;

    // Find Connector to get activeSessionId
    const connector = await Connector.findOne({
      where: {
        stationId,
        connectorId: request.connectorId,
      },
    });

    // Find active UserChargingSession using activeSessionId
    const session = connector?.activeSessionId
      ? await UserChargingSessions.findByPk(connector.activeSessionId)
      : null;

    if (session) {
      await session.update({
        initialMeterValue: request.meterStart,
        startedAt: new Date(request.timestamp),
        status: SessionStatus.START_TRANSACTION_PENDING,
      });
      this._logger.debug('Updated UserChargingSession with initialMeterValue and startedAt');
    }

    // Authorize
    const response = await this._transactionService.authorizeOcpp16IdToken(tenantId, request.idTag);

    // Send response to charger
    if (response.idTagInfo.status !== OCPP1_6.StartTransactionResponseStatus.Accepted) {
      // Update session status based on rejection reason
      if (session) {
        let sessionStatus: SessionStatus;
        switch (response.idTagInfo.status) {
          case OCPP1_6.StartTransactionResponseStatus.Blocked:
            sessionStatus = SessionStatus.START_TRANSACTION_BLOCKED;
            break;
          case OCPP1_6.StartTransactionResponseStatus.Expired:
            sessionStatus = SessionStatus.START_TRANSACTION_EXPIRED;
            break;
          case OCPP1_6.StartTransactionResponseStatus.Invalid:
            sessionStatus = SessionStatus.START_TRANSACTION_INVALID;
            break;
          case OCPP1_6.StartTransactionResponseStatus.ConcurrentTx:
            sessionStatus = SessionStatus.START_TRANSACTION_CONCURRENT_TX;
            break;
          default:
            sessionStatus = SessionStatus.START_TRANSACTION_INVALID;
        }
        await session.update({ status: sessionStatus });
        this._logger.debug('Updated UserChargingSession status to:', sessionStatus);
      }
      await this.sendCallResultWithMessage(message, response);
    } else {
      try {
        // Create transaction
        const newTransaction =
          await this._transactionEventRepository.createTransactionByStartTransaction(
            tenantId,
            request,
            stationId,
          );
        response.transactionId = parseInt(newTransaction.transactionId);

        // Update session with transactionId and status
        if (session) {
          await session.update({
            transactionId: response.transactionId,
            status: SessionStatus.START_TRANSACTION_ACCEPTED,
          });
          this._logger.debug(
            'Updated UserChargingSession with transactionId:',
            response.transactionId,
          );
        }
      } catch (error) {
        this._logger.error(`Failed to create transaction for idTag ${request.idTag}`, error);
        response.idTagInfo = {
          status: OCPP1_6.StartTransactionResponseStatus.Invalid,
        };
        if (session) {
          await session.update({ status: SessionStatus.START_TRANSACTION_INVALID });
        }
      }
      await this.sendCallResultWithMessage(message, response);
    }

    // Deactivate reservation
    if (request.reservationId) {
      await this._transactionService.deactivateReservation(
        tenantId,
        response.transactionId.toString(),
        request.reservationId,
        stationId,
      );
    }
  }

  @AsHandler(OCPPVersion.OCPP1_6, OCPP1_6_CallAction.StopTransaction)
  protected async _handleOcpp16StopTransaction(
    message: IMessage<OCPP1_6.StopTransactionRequest>,
    props?: HandlerProperties,
  ): Promise<void> {
    this._logger.debug('OCPP 1.6 StopTransaction request received:', message, props);

    const tenantId = message.context.tenantId;
    const stationId = message.context.stationId;
    const request = message.payload;

    const authorization: Authorization | undefined = request.idTag
      ? await this._authorizeRepository.readOnlyOneByQuerystring(tenantId, {
          idToken: request.idTag,
          type: null, //explicitly ignore type
        })
      : undefined;

    let idTokenInfoStatus = authorization?.idTokenInfo?.status;
    if (authorization === undefined && request.idTag) {
      // Unknown idTag, fallback to Invalid
      idTokenInfoStatus = OCPP1_6.StopTransactionResponseStatus.Invalid;
    }
    switch (idTokenInfoStatus) {
      case 'Accepted':
      case 'Blocked':
      case 'Expired':
      case 'ConcurrentTx':
      case 'Invalid':
        break;
      default: // Other OCPP 2.0.1 statuses default to Invalid for OCPP 1.6
        idTokenInfoStatus = OCPP1_6.StopTransactionResponseStatus.Invalid;
    }

    const stopTransactionResponse: OCPP1_6.StopTransactionResponse = {
      ...(request.idTag
        ? {
            idTagInfo: {
              expiryDate: authorization?.idTokenInfo?.cacheExpiryDateTime,
              parentIdTag: authorization?.idTokenInfo?.groupIdToken?.idToken,
              status: idTokenInfoStatus as OCPP1_6.StopTransactionResponseStatus, // Ensure this is cast to the correct type
            },
          }
        : {}),
    };

    await this.sendCallResultWithMessage(message, stopTransactionResponse);

    const transaction = await Transaction.findOne({
      where: {
        stationId,
        transactionId: request.transactionId.toString(),
      },
      include: [StartTransaction],
    });

    if (!transaction) {
      this._logger.error(`Transaction ${request.transactionId} not found.`);
      return;
    }

    const stopTransaction = await this._transactionEventRepository.createStopTransaction(
      tenantId,
      transaction.id,
      stationId,
      request.meterStop,
      new Date(request.timestamp),
      request.transactionData?.map((data) => MeterValue.build({ tenantId, ...data })) || [],
      request.reason || (request.idTag ? 'Remote' : 'Local'),
      authorization?.idTokenId,
    );

    if (!stopTransaction) {
      this._logger.error(
        `Failed to create StopTransaction record for transaction ${request.transactionId}`,
      );
    }

    if (transaction.startTransaction) {
      transaction.totalKwh = (request.meterStop - transaction.startTransaction.meterStart) / 1000; // Convert from Wh to kWh
      // Calculate timeSpentCharging in seconds
      const startTime = new Date(transaction.startTransaction.timestamp);
      const stopTime = new Date(request.timestamp);
      transaction.timeSpentCharging = Math.floor((stopTime.getTime() - startTime.getTime()) / 1000);
    } else {
      this._logger.warn(
        `StartTransaction record not found at station ${stationId} for transactionId ${request.transactionId}.
        Cannot calculate totalKwh and timeSpentCharging.`,
      );
    }
    transaction.isActive = false;
    transaction.stoppedReason = request.reason;
    transaction.finishedAt = new Date(request.timestamp);
    await transaction.save();

    // Update UserChargingSession
    const session = await this._userChargingSessionsRepository.findChargingSessionByTransactionId(
      request.transactionId,
    );
    if (session) {
      // Determine session status based on stop reason
      const failedReasons = [
        OCPP1_6.StopTransactionRequestReason.EmergencyStop,
        OCPP1_6.StopTransactionRequestReason.PowerLoss,
        OCPP1_6.StopTransactionRequestReason.HardReset,
        OCPP1_6.StopTransactionRequestReason.Reboot,
        OCPP1_6.StopTransactionRequestReason.DeAuthorized,
      ];
      const sessionStatus =
        request.reason && failedReasons.includes(request.reason)
          ? SessionStatus.FAILED
          : SessionStatus.STOPPED;

      const updateData: Record<string, unknown> = {
        status: sessionStatus,
        finishedAt: new Date(request.timestamp),
        latestMeterValue: request.meterStop,
        isActive: false,
        stopReason: request.reason || null,
      };

      // Calculate final actualKWh
      if (session.initialMeterValue !== null && session.initialMeterValue !== undefined) {
        updateData.actualKWh = (request.meterStop - session.initialMeterValue) / 1000;
      }

      // Calculate final avgKW
      if (
        updateData.actualKWh !== undefined &&
        session.startedAt !== null &&
        session.startedAt !== undefined
      ) {
        const finishedAt = new Date(request.timestamp);
        const hoursElapsed =
          (finishedAt.getTime() - new Date(session.startedAt).getTime()) / (1000 * 60 * 60);
        if (hoursElapsed > 0) {
          updateData.avgKW = (updateData.actualKWh as number) / hoursElapsed;
        }
      }

      // Calculate final actualCost based on costPerKwh from Connector
      if (updateData.actualKWh !== undefined) {
        const connector = await Connector.findOne({
          where: {
            stationId,
            connectorId: session.connectorId,
          },
        });
        if (connector && connector.costPerKwh) {
          updateData.actualCost = (updateData.actualKWh as number) * connector.costPerKwh;
        }
      }

      await session.update(updateData);

      // Update wallet transaction and payment status if walletTransactionId exists
      if (session.walletTransactionId && updateData.actualCost !== undefined) {
        await this._updateWalletBalance(
          session.walletTransactionId,
          updateData.actualCost as number,
          session,
        );
      }

      this._logger.debug(
        'Updated UserChargingSession status to STOPPED for transactionId:',
        request.transactionId,
      );
    }
  }

  /**
   * Update wallet transaction and session payment status based on actual charging cost
   */
  private async _updateWalletBalance(
    walletTransactionId: string,
    actualCost: number,
    session: UserChargingSessions,
  ): Promise<void> {
    try {
      // Find the wallet transaction
      const walletTransaction = await UserWalletTransactions.findByPk(walletTransactionId);
      if (!walletTransaction) {
        this._logger.warn(`Wallet transaction ${walletTransactionId} not found`);
        return;
      }

      // Calculate balanceAfter (minimum 0)
      const balanceAfter = Math.max(0, Number(walletTransaction.balanceBefore) - actualCost);

      // Update the wallet transaction with amount, balanceAfter, and status
      await walletTransaction.update({
        amount: actualCost,
        balanceAfter,
        status: 'COMPLETED',
      });

      // Update UserWallets balance
      const wallet = await UserWallets.findByPk(walletTransaction.walletId);
      if (wallet) {
        await wallet.update({
          balance: balanceAfter,
        });
      }

      // Update session payment status to PAID
      await session.update({
        paymentStatus: 'PAID',
      });

      this._logger.debug(
        `Updated wallet ${walletTransaction.walletId} balance to ${balanceAfter}, transaction ${walletTransactionId} with cost ${actualCost}`,
      );
    } catch (error) {
      this._logger.error(
        `Failed to update wallet balance for transaction ${walletTransactionId}`,
        error,
      );
    }
  }

  /**
   * Check if session target has been exceeded and send RemoteStopTransaction
   */
  private async _checkSessionTargetAndStop(
    session: UserChargingSessions,
    updateData: Record<string, number | null>,
    stationId: string,
    tenantId: number,
  ): Promise<void> {
    if (!session.mode || !session.target || !session.transactionId) {
      return;
    }

    let shouldStop = false;
    let stopReason = '';

    switch (session.mode) {
      case ChargingMode.BUDGET: {
        const actualCost =
          updateData.actualCost !== undefined ? updateData.actualCost : session.actualCost;
        if (actualCost !== null && actualCost !== undefined && actualCost >= session.target) {
          shouldStop = true;
          stopReason = `Budget target exceeded: ${actualCost} >= ${session.target}`;
        }
        break;
      }

      case ChargingMode.ENERGY: {
        const actualKWh =
          updateData.actualKWh !== undefined ? updateData.actualKWh : session.actualKWh;
        if (actualKWh !== null && actualKWh !== undefined && actualKWh >= session.target) {
          shouldStop = true;
          stopReason = `Energy target exceeded: ${actualKWh} kWh >= ${session.target} kWh`;
        }
        break;
      }

      case ChargingMode.TIME: {
        if (session.startedAt) {
          const now = new Date();
          const elapsedMinutes =
            (now.getTime() - new Date(session.startedAt).getTime()) / (1000 * 60);
          if (elapsedMinutes >= session.target) {
            shouldStop = true;
            stopReason = `Time target exceeded: ${elapsedMinutes.toFixed(1)} min >= ${session.target} min`;
          }
        }
        break;
      }
    }

    if (shouldStop) {
      this._logger.info(
        `Session target exceeded for transactionId ${session.transactionId}. ${stopReason}. Sending RemoteStopTransaction.`,
      );

      try {
        const correlationId = uuidv4();
        const request: OCPP1_6.RemoteStopTransactionRequest = {
          transactionId: session.transactionId,
        };

        await this.sendCall(
          stationId,
          tenantId,
          OCPPVersion.OCPP1_6,
          OCPP1_6_CallAction.RemoteStopTransaction,
          request,
          undefined,
          correlationId,
        );

        // Update session status and remoteStopRequestId
        await session.update({
          status: SessionStatus.REMOTE_STOP_REQUESTED,
          remoteStopRequestId: correlationId,
        });

        this._logger.debug(`RemoteStopTransaction sent for transactionId ${session.transactionId}`);
      } catch (error) {
        this._logger.error(
          `Failed to send RemoteStopTransaction for transactionId ${session.transactionId}`,
          error,
        );
      }
    }
  }
}
