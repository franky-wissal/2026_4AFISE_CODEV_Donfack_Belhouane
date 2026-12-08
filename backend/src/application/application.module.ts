import { Module } from '@nestjs/common';
import { CreateHotelUseCase } from './use-cases/hotel/create-hotel.use-case';
import { UpdateHotelUseCase } from './use-cases/hotel/update-hotel.use-case';
import { CreateRoomUseCase } from './use-cases/room/create-room.use-case';
import { CreateReservationUseCase } from './use-cases/reservation/create-reservation.use-case';
import { CancelReservationUseCase } from './use-cases/reservation/cancel-reservation.use-case';
import { CheckInUseCase } from './use-cases/reservation/check-in.use-case';
import { CheckOutUseCase } from './use-cases/reservation/check-out.use-case';
import { CreateEmployeeUseCase } from './use-cases/employee/create-employee.use-case';
import { AssignTaskUseCase } from './use-cases/employee/assign-task.use-case';
import { CompleteTaskUseCase } from './use-cases/employee/complete-task.use-case';
import { CreateServiceUseCase } from './use-cases/service/create-service.use-case';
import { CreateComplaintUseCase } from './use-cases/complaint/create-complaint.use-case';
import { ResolveComplaintUseCase } from './use-cases/complaint/resolve-complaint.use-case';
import { CreateFinancialTransactionUseCase } from './use-cases/finance/create-transaction.use-case';
import { DailyCloseUseCase } from './use-cases/finance/daily-close.use-case';
import { CreateGameSessionUseCase } from './use-cases/game/create-game-session.use-case';
import { UpdateGameSessionUseCase } from './use-cases/game/update-game-session.use-case';
import { TriggerRandomEventUseCase } from './use-cases/game/trigger-random-event.use-case';
import { ScoringUseCase } from './use-cases/game/scoring.use-case';
import { PrismaModule } from '@infrastructure/persistence/prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  providers: [
    CreateHotelUseCase,
    UpdateHotelUseCase,
    CreateRoomUseCase,
    CreateReservationUseCase,
    CancelReservationUseCase,
    CheckInUseCase,
    CheckOutUseCase,
    CreateEmployeeUseCase,
    AssignTaskUseCase,
    CompleteTaskUseCase,
    CreateServiceUseCase,
    CreateComplaintUseCase,
    ResolveComplaintUseCase,
    CreateFinancialTransactionUseCase,
    DailyCloseUseCase,
    CreateGameSessionUseCase,
    UpdateGameSessionUseCase,
    TriggerRandomEventUseCase,
    ScoringUseCase,
  ],
  exports: [
    CreateHotelUseCase,
    UpdateHotelUseCase,
    CreateRoomUseCase,
    CreateReservationUseCase,
    CancelReservationUseCase,
    CheckInUseCase,
    CheckOutUseCase,
    CreateEmployeeUseCase,
    AssignTaskUseCase,
    CompleteTaskUseCase,
    CreateServiceUseCase,
    CreateComplaintUseCase,
    ResolveComplaintUseCase,
    CreateFinancialTransactionUseCase,
    DailyCloseUseCase,
    CreateGameSessionUseCase,
    UpdateGameSessionUseCase,
    TriggerRandomEventUseCase,
    ScoringUseCase,
  ],
})
export class ApplicationModule {}