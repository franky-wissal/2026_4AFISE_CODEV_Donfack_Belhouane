import { randomBytes } from 'node:crypto';
import { Logger, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { IGameEventPublisher } from '@application/ports/game-events.port';
import { IPasswordHasher, ITokenService } from '@application/ports/security.port';
import { IConstructionRepository } from '@domain/repositories/i-construction.repository';
import { IGameSaveRepository } from '@domain/repositories/i-game-save.repository';
import { IPlayerRepository } from '@domain/repositories/i-player.repository';
import { ConstructionRepositoryImpl } from './persistence/repositories/construction.repository.impl';
import { GameSaveRepositoryImpl } from './persistence/repositories/game-save.repository.impl';
import { PlayerRepositoryImpl } from './persistence/repositories/player.repository.impl';
import { GameGateway } from './realtime/game.gateway';
import { BcryptPasswordHasher, JwtTokenService } from './security/security.adapters';
import { PrismaModule } from './persistence/prisma/prisma.module';
import { HotelRepositoryImpl } from './persistence/repositories/hotel.repository.impl';
import { RoomRepositoryImpl } from './persistence/repositories/room.repository.impl';
import { ReservationRepositoryImpl } from './persistence/repositories/reservation.repository.impl';
import { GuestRepositoryImpl } from './persistence/repositories/guest.repository.impl';
import { EmployeeRepositoryImpl } from './persistence/repositories/employee.repository.impl';
import { EmployeeTaskRepositoryImpl } from './persistence/repositories/employee-task.repository.impl';
import { ServiceRepositoryImpl } from './persistence/repositories/service.repository.impl';
import { ComplaintRepositoryImpl } from './persistence/repositories/complaint.repository.impl';
import { FinancialTransactionRepositoryImpl } from './persistence/repositories/financial-transaction.repository.impl';
import { HotelDayRepositoryImpl } from './persistence/repositories/hotel-day.repository.impl';
import { GameSessionRepositoryImpl } from './persistence/repositories/game-session.repository.impl';
import { GameStateRepositoryImpl } from './persistence/repositories/game-state.repository.impl';
import { IHotelRepository } from '@domain/repositories/i-hotel.repository';
import { IRoomRepository } from '@domain/repositories/i-room.repository';
import { IReservationRepository } from '@domain/repositories/i-reservation.repository';
import { IGuestRepository } from '@domain/repositories/i-guest.repository';
import { IEmployeeRepository } from '@domain/repositories/i-employee.repository';
import { IEmployeeTaskRepository } from '@domain/repositories/i-employee-task.repository';
import { IServiceRepository } from '@domain/repositories/i-service.repository';
import { IComplaintRepository } from '@domain/repositories/i-complaint.repository';
import { IFinancialTransactionRepository } from '@domain/repositories/i-financial-transaction.repository';
import { IHotelDayRepository } from '@domain/repositories/i-hotel-day.repository';
import { IGameSessionRepository } from '@domain/repositories/i-game-session.repository';
import { IGameStateRepository } from '@domain/repositories/i-game-state.repository';
import { HotelMapper } from './mappers/hotel.mapper';
import { RoomMapper } from './mappers/room.mapper';
import { ReservationMapper } from './mappers/reservation.mapper';
import { GuestMapper } from './mappers/guest.mapper';
import { EmployeeMapper } from './mappers/employee.mapper';
import { EmployeeTaskMapper } from './mappers/employee-task.mapper';
import { ServiceMapper } from './mappers/service.mapper';
import { ComplaintMapper } from './mappers/complaint.mapper';
import { FinancialTransactionMapper } from './mappers/financial-transaction.mapper';
import { HotelDayMapper } from './mappers/hotel-day.mapper';
import { GameSessionMapper } from './mappers/game-session.mapper';
import { GameStateMapper } from './mappers/game-state.mapper';

/** Example value of .env.example: anyone could sign tokens with it. */
const EXAMPLE_SECRET = 'change-me-in-production';

function jwtSecret(config: ConfigService): string {
  const secret = config.get<string>('JWT_SECRET');
  if (secret && secret !== EXAMPLE_SECRET) return secret;
  new Logger('Security').warn(
    'JWT_SECRET is missing or is the example value: a random secret is used, players must log in again after each restart',
  );
  return randomBytes(32).toString('hex');
}

@Module({
  imports: [
    PrismaModule,
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: jwtSecret(config),
        signOptions: { expiresIn: '7d' },
      }),
    }),
  ],
  providers: [
    { provide: IHotelRepository, useClass: HotelRepositoryImpl },
    { provide: IRoomRepository, useClass: RoomRepositoryImpl },
    { provide: IReservationRepository, useClass: ReservationRepositoryImpl },
    { provide: IGuestRepository, useClass: GuestRepositoryImpl },
    { provide: IEmployeeRepository, useClass: EmployeeRepositoryImpl },
    { provide: IEmployeeTaskRepository, useClass: EmployeeTaskRepositoryImpl },
    { provide: IServiceRepository, useClass: ServiceRepositoryImpl },
    { provide: IComplaintRepository, useClass: ComplaintRepositoryImpl },
    { provide: IFinancialTransactionRepository, useClass: FinancialTransactionRepositoryImpl },
    { provide: IHotelDayRepository, useClass: HotelDayRepositoryImpl },
    { provide: IGameSessionRepository, useClass: GameSessionRepositoryImpl },
    { provide: IGameStateRepository, useClass: GameStateRepositoryImpl },
    { provide: IPlayerRepository, useClass: PlayerRepositoryImpl },
    { provide: IConstructionRepository, useClass: ConstructionRepositoryImpl },
    { provide: IGameSaveRepository, useClass: GameSaveRepositoryImpl },
    { provide: IPasswordHasher, useClass: BcryptPasswordHasher },
    { provide: ITokenService, useClass: JwtTokenService },
    GameGateway,
    { provide: IGameEventPublisher, useExisting: GameGateway },
    HotelMapper,
    RoomMapper,
    ReservationMapper,
    GuestMapper,
    EmployeeMapper,
    EmployeeTaskMapper,
    ServiceMapper,
    ComplaintMapper,
    FinancialTransactionMapper,
    HotelDayMapper,
    GameSessionMapper,
    GameStateMapper,
  ],
  exports: [
    IHotelRepository,
    IRoomRepository,
    IReservationRepository,
    IGuestRepository,
    IEmployeeRepository,
    IEmployeeTaskRepository,
    IServiceRepository,
    IComplaintRepository,
    IFinancialTransactionRepository,
    IHotelDayRepository,
    IGameSessionRepository,
    IGameStateRepository,
    IPlayerRepository,
    IConstructionRepository,
    IGameSaveRepository,
    IPasswordHasher,
    ITokenService,
    IGameEventPublisher,
  ],
})
export class InfrastructureModule {}