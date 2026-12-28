import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { InfrastructureModule } from '@infrastructure/infrastructure.module';
import { AuthController } from './controllers/auth.controller';
import { ConstructionController } from './controllers/construction.controller';
import { GameSaveController } from './controllers/game-save.controller';
import { AuthGuard } from './middleware/auth.middleware';
import { ManagedHotelGuard } from './guards/managed-hotel.guard';
import { ApplicationModule } from '@application/application.module';
import { HotelController } from './controllers/hotel.controller';
import { RoomController } from './controllers/room.controller';
import { ReservationController } from './controllers/reservation.controller';
import { CheckInController, CheckOutController } from './controllers/check-in-out.controller';
import { GuestController } from './controllers/guest.controller';
import { EmployeeController } from './controllers/employee.controller';
import { EmployeeTaskController, TaskController } from './controllers/employee-task.controller';
import { ServiceController } from './controllers/service.controller';
import { ComplaintController } from './controllers/complaint.controller';
import { FinanceController } from './controllers/finance.controller';
import { DailyCloseController } from './controllers/daily-close.controller';
import { GameSessionController } from './controllers/game-session.controller';
import { RandomEventController } from './controllers/random-event.controller';
import { ScoringController } from './controllers/scoring.controller';
import { HotelDayController } from './controllers/hotel-day.controller';

@Module({
  imports: [ApplicationModule, InfrastructureModule],
  providers: [
    // Order matters: who is it, then may they write to this hotel.
    { provide: APP_GUARD, useClass: AuthGuard },
    { provide: APP_GUARD, useClass: ManagedHotelGuard },
  ],
  controllers: [
    HotelController,
    RoomController,
    ReservationController,
    CheckInController,
    CheckOutController,
    GuestController,
    EmployeeController,
    EmployeeTaskController,
    TaskController,
    ServiceController,
    ComplaintController,
    FinanceController,
    DailyCloseController,
    HotelDayController,
    GameSessionController,
    RandomEventController,
    ScoringController,
    AuthController,
    GameSaveController,
    ConstructionController,
  ],
})
export class PresentationModule {}
