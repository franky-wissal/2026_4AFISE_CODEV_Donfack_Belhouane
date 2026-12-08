import { Module } from '@nestjs/common';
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

@Module({
  imports: [PrismaModule],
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
  ],
})
export class InfrastructureModule {}