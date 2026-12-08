import { Module } from '@nestjs/common';
import { HotelController } from './controllers/hotel.controller';
import { RoomController } from './controllers/room.controller';
import { ReservationController } from './controllers/reservation.controller';
import { CheckInOutController } from './controllers/check-in-out.controller';
import { GuestController } from './controllers/guest.controller';
import { EmployeeController } from './controllers/employee.controller';
import { EmployeeTaskController } from './controllers/employee-task.controller';
import { ServiceController } from './controllers/service.controller';
import { ComplaintController } from './controllers/complaint.controller';
import { FinanceController } from './controllers/finance.controller';
import { DailyCloseController } from './controllers/daily-close.controller';
import { GameSessionController } from './controllers/game-session.controller';
import { RandomEventController } from './controllers/random-event.controller';
import { ScoringController } from './controllers/scoring.controller';

@Module({
  controllers: [
    HotelController,
    RoomController,
    ReservationController,
    CheckInOutController,
    GuestController,
    EmployeeController,
    EmployeeTaskController,
    ServiceController,
    ComplaintController,
    FinanceController,
    DailyCloseController,
    GameSessionController,
    RandomEventController,
    ScoringController,
  ],
})
export class PresentationModule {}